import { useEffect, useId, useRef, useState } from 'react';
import { animate } from 'motion';
import { parts, seriesOf, type DemoTracker, type Range } from '../lib/trackers';

const RANGES: Range[] = ['Days', 'Weeks', 'Months'];
const UNIT = { Days: 'day', Weeks: '7 days', Months: '4 weeks' } as const;

/** Smooth curve that never overshoots its points (Fritsch-Carlson tangents). */
export function curve(xs: number[], ys: number[]) {
  const n = xs.length;
  const d = xs.slice(1).map((x, i) => (ys[i + 1] - ys[i]) / (x - xs[i]));
  const m = ys.map((_, i) => (i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i])));
  let path = `M${xs[0]},${ys[0]}`;
  for (let i = 0; i < n - 1; i++) {
    const s = (xs[i + 1] - xs[i]) / 3;
    path += `C${xs[i] + s},${ys[i] + m[i] * s} ${xs[i + 1] - s},${ys[i + 1] - m[i + 1] * s} ${xs[i + 1]},${ys[i + 1]}`;
  }
  return path;
}

function useMorph(target: number[]) {
  const [shown, setShown] = useState(() => target.map(() => 0));
  const now = useRef(shown);
  const key = target.join();
  useEffect(() => {
    const from = now.current;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { now.current = target; setShown(target); return; }
    const run = animate(0, 1, {
      type: 'spring', duration: 1, bounce: 0.25,
      onUpdate: (p) => { now.current = target.map((v, i) => from[i] + (v - from[i]) * p); setShown(now.current); },
    });
    return () => run.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return shown;
}

function when(i: number, range: Range) {
  const back = 6 - i;
  if (range === 'Days') return back === 0 ? 'today' : back === 1 ? 'yesterday' : `${back} days ago`;
  if (range === 'Weeks') return back === 0 ? 'last 7 days' : back === 1 ? 'the week before' : `${back} weeks ago`;
  return back === 0 ? 'last 4 weeks' : `${back * 4} to ${back * 4 + 4} weeks ago`;
}

export default function GlowChart({ tracker, className = '' }: { tracker: DemoTracker; className?: string }) {
  const [range, setRange] = useState<Range>('Weeks');
  const [active, setActive] = useState(6);
  const [box, setBox] = useState({ w: 440, h: 230 });
  const plot = useRef<HTMLDivElement>(null);
  const id = useId();

  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setBox({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(plot.current!);
    return () => ro.disconnect();
  }, []);
  useEffect(() => setActive(6), [tracker.id, range]);

  const series = seriesOf(tracker, range);
  const max = Math.max(...series, 1);
  const min = Math.min(...series);
  const shown = useMorph(series.map((v) => (v - min * 0.7) / (max - min * 0.7 || 1)));

  const x = (i: number) => box.w * (0.09 + (0.82 * i) / 6);
  const ys = shown.map((v) => box.h * 0.84 - v * box.h * 0.6);
  const xs = shown.map((_, i) => x(i));
  const d = curve([-20, ...xs, box.w + 20], [ys[0] + 12, ...ys, ys[6] - 8]);

  const p = parts(tracker, series[active]);
  const prev = active > 0 ? series[active - 1] : 0;
  const change = prev ? Math.round(((series[active] - prev) / prev) * 100) : null;
  const text = `${p.before} ${p.num} ${p.after} ${when(active, range)}`.trim();

  const pick = (clientX: number) => {
    const r = plot.current!.getBoundingClientRect();
    setActive(Math.max(0, Math.min(6, Math.round((((clientX - r.left) / r.width - 0.09) / 0.82) * 6))));
  };

  return (
    <div className={`glass pool flex flex-col overflow-hidden rounded-[2.25rem] p-5 ${className}`} style={{ '--c': tracker.color } as React.CSSProperties}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="flex items-center gap-2 font-semibold"><tracker.icon weight="fill" size={20} color={tracker.color} aria-hidden />{tracker.name}</h3>
        <div role="group" aria-label="Time range" className="flex rounded-full bg-white/8 p-1 text-sm">
          {RANGES.map((r) => (
            <button key={r} aria-pressed={r === range} onClick={() => setRange(r)}
              className={`min-h-8 rounded-full px-3 transition-colors ${r === range ? 'bg-white/18 text-white' : 'text-muted hover:text-white'}`}>{r}</button>
          ))}
        </div>
      </div>

      <div ref={plot} role="slider" tabIndex={0} aria-label={`${tracker.name}, pick a ${UNIT[range]}`} aria-valuemin={0} aria-valuemax={6} aria-valuenow={active} aria-valuetext={text}
        className="relative -mx-5 min-h-44 flex-1 cursor-crosshair touch-pan-y rounded-xl focus-visible:outline-offset-[-6px]"
        onPointerMove={(e) => pick(e.clientX)} onPointerDown={(e) => pick(e.clientX)}
        onKeyDown={(e) => {
          const next = { ArrowLeft: active - 1, ArrowRight: active + 1, Home: 0, End: 6 }[e.key];
          if (next === undefined) return;
          e.preventDefault(); setActive(Math.max(0, Math.min(6, next)));
        }}>
        <svg width={box.w} height={box.h} className="absolute inset-0 overflow-visible" aria-hidden>
          <defs>
            <linearGradient id={`${id}f`}><stop offset="0" stopColor="#fff" stopOpacity="0.1" /><stop offset=".14" stopColor="#fff" /><stop offset=".86" stopColor="#fff" /><stop offset="1" stopColor="#fff" stopOpacity="0.1" /></linearGradient>
            <mask id={`${id}m`} maskUnits="userSpaceOnUse" x="-20" y="-60" width={box.w + 40} height={box.h + 120}><rect x="-20" y="-60" width={box.w + 40} height={box.h + 120} fill={`url(#${id}f)`} /></mask>
            <filter id={`${id}b`} x="-20%" y="-60%" width="140%" height="220%"><feGaussianBlur stdDeviation="9" /></filter>
            <linearGradient id={`${id}d`} x1="0" x2="0" y1="0" y2="1"><stop stopColor="#fff" /><stop offset="1" stopColor={tracker.color} /></linearGradient>
          </defs>
          {xs.map((px, i) => <line key={i} x1={px} x2={px} y1={ys[i]} y2={box.h + 60} stroke={tracker.color} strokeOpacity={i === active ? 0.6 : 0.2} />)}
          <g mask={`url(#${id}m)`} fill="none" stroke={tracker.color} strokeLinecap="round">
            <path d={d} strokeWidth="10" opacity=".55" filter={`url(#${id}b)`} />
            <path d={d} strokeWidth="3.5" />
            <path d={d} strokeWidth="1.2" stroke="#fff" opacity=".6" />
          </g>
          {xs.map((px, i) => <circle key={i} cx={px} cy={ys[i]} r="5" fill={tracker.color} />)}
          <g style={{ transform: `translate(${xs[active]}px, ${ys[active]}px)`, transition: 'transform .35s cubic-bezier(.2,1.3,.4,1)' }}>
            <circle r="26" fill={tracker.color} opacity=".55" filter={`url(#${id}b)`} />
            <circle r="13" fill={`url(#${id}d)`} />
          </g>
        </svg>
      </div>

      <div className="relative pt-3 pb-7 text-center" aria-live="off">
        <p className="text-sm text-white/85 first-letter:uppercase">{when(active, range)}</p>
        <p className="figure mt-1 flex items-baseline justify-center gap-2 text-5xl sm:text-6xl">
          {p.before && <span className="text-xl font-medium tracking-normal">{p.before}</span>}{p.num}{p.after && <span className="text-xl font-medium tracking-normal">{p.after}</span>}
        </p>
        <p className="mt-2 text-sm text-white/85">
          {active === 0 ? 'Start of this view' : change === null ? `Nothing logged in the ${UNIT[range]} before` : change === 0 ? `Level with the ${UNIT[range]} before` : `${Math.abs(change)}% ${change > 0 ? 'more' : 'less'} than the ${UNIT[range]} before`}
        </p>
      </div>
    </div>
  );
}

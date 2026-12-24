import { useEffect, useId, useRef, useState } from 'react';
import { motion } from 'motion/react';
import type { Recap } from '../api/recap';
import { curve } from '../components/GlowChart';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
/** Running total, starting from zero before Monday. */
const climb = (v: number[]) => v.reduce((all, n) => [...all, all[all.length - 1] + n], [0]);

/** This week's squares adding up, racing the week before. */
export default function RaceChart({ recap, color }: { recap: Recap; color: string }) {
  const now = climb(recap.squares.filter((v): v is number => v !== null)), before = climb(recap.squaresBefore);
  const last = now.length - 1;
  const [day, setDay] = useState(last);
  const [box, setBox] = useState({ w: 440, h: 230 });
  const plot = useRef<HTMLDivElement>(null);
  const id = useId();
  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setBox({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(plot.current!);
    return () => ro.disconnect();
  }, []);

  const max = Math.max(...now, ...before, 1);
  const x = (i: number) => box.w * (0.04 + (0.9 * i) / 7), y = (v: number) => box.h * (0.88 - (0.74 * v) / max);
  const path = (v: number[]) => curve(v.map((_, i) => x(i)), v.map(y));
  const first = before[7] === 0;
  const gap = now[day] - before[day];
  const verdict = first ? 'Now next week has something to beat' : gap === 0 ? 'Neck and neck with the week before' : `${Math.abs(gap)} ${gap > 0 ? 'ahead of' : 'behind'} the week before`;
  const pick = (clientX: number) => {
    const r = plot.current!.getBoundingClientRect();
    setDay(Math.max(1, Math.min(last, Math.round((((clientX - r.left) / r.width - 0.04) / 0.9) * 7))));
  };

  return (
    <section aria-labelledby="race" className="glass pool flex flex-col overflow-hidden rounded-[2.5rem] p-6 sm:p-8" style={{ '--c': color } as React.CSSProperties}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="race" className="text-xl font-bold">You against last you</h2>
        <p className="flex gap-4 text-sm text-white/85" aria-hidden>
          <span className="flex items-center gap-2"><span className="h-1 w-5 rounded-full" style={{ background: color }} />{recap.isOver ? 'That week' : 'This week'}</span>
          {!first && <span className="flex items-center gap-2"><span className="w-5 border-t-2 border-dashed border-white/70" />Week before</span>}
        </p>
      </div>
      <div ref={plot} role="slider" tabIndex={0} aria-label="Squares lit so far, pick a day" aria-valuemin={1} aria-valuemax={last} aria-valuenow={day} aria-valuetext={`By ${DAYS[day - 1]}, ${now[day]} squares. ${verdict}`}
        className="relative -mx-6 mt-3 min-h-52 flex-1 cursor-crosshair touch-pan-y rounded-xl focus-visible:outline-offset-[-6px] sm:-mx-8"
        onPointerMove={(e) => pick(e.clientX)} onPointerDown={(e) => pick(e.clientX)}
        onKeyDown={(e) => {
          const next = { ArrowLeft: day - 1, ArrowRight: day + 1, Home: 1, End: last }[e.key];
          if (next === undefined) return;
          e.preventDefault(); setDay(Math.max(1, Math.min(last, next)));
        }}>
        <svg width={box.w} height={box.h} className="absolute inset-0 overflow-visible" aria-hidden>
          <defs><filter id={`${id}b`} x="-20%" y="-60%" width="140%" height="220%"><feGaussianBlur stdDeviation="9" /></filter></defs>
          {DAYS.map((d, i) => <text key={d} x={x(i + 1)} y={box.h - 2} textAnchor="middle" fontSize="13" fill="#fff" fillOpacity={i + 1 === day ? 1 : 0.75} fontWeight={i + 1 === day ? 700 : 400}>{d[0]}</text>)}
          <line x1={x(day)} x2={x(day)} y1={y(max) - 10} y2={box.h - 20} stroke="#fff" strokeOpacity=".3" />
          {!first && <path d={path(before)} fill="none" stroke="#fff" strokeOpacity=".65" strokeWidth="2" strokeDasharray="3 7" strokeLinecap="round" />}
          <g fill="none" stroke={color} strokeLinecap="round">
            {[{ w: 11, o: 0.6, blur: true }, { w: 3.5, o: 1, blur: false }].map((l) => (
              <motion.path key={l.w} d={path(now)} strokeWidth={l.w} filter={l.blur ? `url(#${id}b)` : undefined} initial={{ pathLength: 0, opacity: 0 }} whileInView={{ pathLength: 1, opacity: l.o }} viewport={{ once: true, amount: 0.4 }} transition={{ duration: 1.5, ease: [0.3, 0, 0.2, 1] }} />
            ))}
          </g>
          {!first && <circle cx={x(day)} cy={y(before[day])} r="4.5" fill="#d8d9de" />}
          <g style={{ transform: `translate(${x(day)}px, ${y(now[day])}px)`, transition: 'transform .35s cubic-bezier(.2,1.3,.4,1)' }}>
            <circle r="22" fill={color} opacity=".55" filter={`url(#${id}b)`} /><circle r="10" fill="#fff" />
          </g>
        </svg>
      </div>
      <p className="relative pt-5 pb-7 text-center"><span className="text-sm text-white/90">By {DAYS[day - 1]}: {now[day]} {now[day] === 1 ? 'square' : 'squares'}</span><span className="mt-1 block text-xl font-bold">{verdict}</span></p>
    </section>
  );
}

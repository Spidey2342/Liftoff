import { useEffect, useRef, useState } from 'react';
import { motion, useMotionValue, useReducedMotion, useSpring } from 'motion/react';
import RocketMark from '../components/RocketMark';

const STARS = Array.from({ length: 46 }, (_, i) => ({ x: (Math.abs(Math.sin(i * 91.3) * 4375.85) % 1) * 100, y: (Math.abs(Math.sin(i * 47.7) * 2843.21) % 1) * 78, r: 0.5 + (i % 3) * 0.4 }));

/** The one rocket. It flies along a glowing path as every goal moves forward. */
export default function Flight({ altitude, hint }: { altitude: number; hint: string }) {
  const box = useRef<HTMLDivElement>(null);
  const path = useRef<SVGPathElement>(null);
  const [{ w, h }, setSize] = useState({ w: 1000, h: 210 });
  const calm = useReducedMotion();
  const spring = useSpring(0, { stiffness: 45, damping: 13 });
  const x = useMotionValue(0), y = useMotionValue(0), rotate = useMotionValue(0);
  const pct = Math.round(altitude * 100);
  const end = { x: w - Math.min(90, w * 0.13), y: h * 0.32 };
  const d = `M28,${h - 30} C${w * 0.5},${h - 26} ${w * 0.76},${h * 0.78} ${end.x},${end.y}`;

  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setSize({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(box.current!);
    return () => ro.disconnect();
  }, []);
  useEffect(() => { if (calm) spring.jump(altitude); else spring.set(altitude); }, [altitude, calm, spring]);
  useEffect(() => {
    const place = (p: number) => {
      const el = path.current;
      if (!el) return;
      const total = el.getTotalLength(), at = Math.max(0.02, Math.min(1, p)) * total;
      const a = el.getPointAtLength(at - 2), b = el.getPointAtLength(at);
      x.set(b.x); y.set(b.y); rotate.set((Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI);
    };
    place(spring.get());
    return spring.on('change', place);
  }, [d, spring, x, y, rotate]);

  return (
    <section aria-label="Your rocket" className="glass relative overflow-hidden rounded-[2rem] sm:rounded-[2.5rem]"
      style={{ background: 'linear-gradient(180deg, #111216, #08090b)' }}>
      <div aria-hidden className="absolute inset-0 opacity-24" style={{ background: 'radial-gradient(90% 130% at 88% 10%, var(--accent), transparent 60%)' }} />
      <div ref={box} className="relative h-56 sm:h-52">
        <svg width={w} height={h} className="absolute inset-0" aria-hidden>
          <defs>
            <filter id="flight-blur" x="-20%" y="-60%" width="140%" height="220%"><feGaussianBlur stdDeviation="7" /></filter>
            <radialGradient id="flight-planet" cx="0.3" cy="0.25"><stop stopColor="#fff" /><stop offset=".35" stopColor="var(--accent)" /><stop offset="1" stopColor="#08090b" /></radialGradient>
          </defs>
          {STARS.map((s, i) => <circle key={i} cx={`${s.x}%`} cy={`${s.y}%`} r={s.r} fill="#fff" opacity={0.2 + (i % 4) * 0.13} />)}
          <path ref={path} d={d} fill="none" stroke="#fff" strokeOpacity=".28" strokeWidth="1.5" strokeDasharray="3 8" strokeLinecap="round" />
          <circle cx={end.x} cy={end.y} r="44" fill="var(--accent)" opacity=".28" filter="url(#flight-blur)" />
          <circle cx={end.x} cy={end.y} r="21" fill="url(#flight-planet)" />
          <ellipse cx={end.x} cy={end.y} rx="37" ry="9" fill="none" stroke="#fff" strokeOpacity=".65" strokeWidth="1.5" transform={`rotate(-18 ${end.x} ${end.y})`} />
          <motion.path d={d} fill="none" stroke="var(--accent)" strokeWidth="9" opacity=".5" filter="url(#flight-blur)" style={{ pathLength: spring }} />
          <motion.path d={d} fill="none" stroke="var(--accent)" strokeWidth="3.5" style={{ pathLength: spring }} />
        </svg>
        <motion.div aria-hidden className="absolute top-0 left-0" style={{ x, y, rotate }}><RocketMark className="w-24 [transform:translate(-50%,-50%)] sm:w-28" /></motion.div>
        <div className="relative max-w-[70%] p-5 sm:p-7" role="progressbar" aria-label="Rocket progress across all goals" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}>
          <p className="flex flex-wrap items-baseline gap-x-3"><span className="figure text-5xl sm:text-6xl">{pct}%</span><span className="text-lg text-white/85">{pct >= 100 ? 'In orbit' : 'of the way to orbit'}</span></p>
          <p className="mt-2 text-white/75">{hint}</p>
        </div>
      </div>
    </section>
  );
}

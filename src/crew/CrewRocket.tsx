import { useId } from 'react';
import { motion } from 'motion/react';
import { mix } from '../lib/color';
import { shapeOf, type Cell } from './flight';

/** The crew's rocket: a glass hull with one square for every promised day. */
export default function CrewRocket({ cells, colors, only, burning = false, className = '' }: {
  cells: (Cell | null)[]; /** For the flame. */ colors: string[]; /** Light up one person's squares. */ only?: string | null; burning?: boolean; className?: string;
}) {
  const id = useId().replace(/\W/g, '');
  const s = shapeOf(cells.length);
  return (
    <svg viewBox={`-36 -6 ${s.w + 72} ${s.base + (burning ? 88 : 34)}`} className={className} aria-hidden>
      <defs>
        <linearGradient id={`${id}h`} x1="0" x2="1"><stop stopColor="#fff" stopOpacity=".34" /><stop offset=".3" stopColor="#fff" stopOpacity=".07" /><stop offset=".75" stopColor="#fff" stopOpacity=".04" /><stop offset="1" stopColor="#fff" stopOpacity=".2" /></linearGradient>
        <linearGradient id={`${id}r`} x1="0" x2="1" y2="1"><stop stopColor="#fff" stopOpacity=".95" /><stop offset=".5" stopColor="#fff" stopOpacity=".3" /><stop offset="1" stopColor="#fff" stopOpacity=".7" /></linearGradient>
        <filter id={`${id}b`} x="-80%" y="-80%" width="260%" height="260%"><feGaussianBlur stdDeviation="7" /></filter>
      </defs>
      {burning && [true, false].map((soft) => (
        <g key={String(soft)} className="flame" filter={soft ? `url(#${id}b)` : undefined} opacity={soft ? 0.8 : 1}>
          {s.flames(colors).map((f, i) => <path key={i} d={f.d} fill={f.color} />)}
        </g>
      ))}
      <path d={s.fins} fill="#d9dce3" /><path d={s.nozzle} fill="#6d727d" />
      <path d={s.hull} fill="#0d0e12" /><path d={s.hull} fill={`url(#${id}h)`} stroke={`url(#${id}r)`} strokeWidth="1.6" />
      <circle cx={s.window.x} cy={s.window.y} r={s.window.r} fill="#1c1e25" stroke="#e9ebf0" strokeWidth="3" />
      {cells.map((cell, i) => {
        const { x, y } = s.at(i), quiet = !!only && cell?.memberId !== only && cell?.forId !== only, delay = only ? 0 : Math.min(i * 0.045, 0.9);
        return (
          <g key={i} transform={`translate(${x} ${y})`}>
            <rect width={s.size} height={s.size} rx="5" fill="#fff" fillOpacity=".09" />
            {cell && (
              <motion.g initial={{ opacity: 0, y: -70 }} animate={{ opacity: quiet ? 0.2 : 1, y: 0 }} transition={{ y: { type: 'spring', bounce: 0.35, duration: 0.8, delay }, opacity: { duration: 0.25, delay } }}>
                <rect width={s.size} height={s.size} rx="5" fill={cell.color} filter={`url(#${id}b)`} opacity=".55" />
                <rect width={s.size} height={s.size} rx="5" fill={cell.color} />
                <rect x="1.5" y="1.5" width={s.size - 3} height="7" rx="3.5" fill={mix(cell.color, 55, '#ffffff')} opacity=".6" />
                {cell.ring && <><rect x="2" y="2" width={s.size - 4} height={s.size - 4} rx="3.5" fill="none" stroke="#0d0e12" strokeWidth="5.5" /><rect x="1.5" y="1.5" width={s.size - 3} height={s.size - 3} rx="4" fill="none" stroke={cell.ring} strokeWidth="3" /></>}
              </motion.g>
            )}
          </g>
        );
      })}
    </svg>
  );
}

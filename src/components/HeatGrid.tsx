import { memo } from 'react';
import { TODAY } from '../lib/trackers';

const LEVELS = [
  'rgb(255 255 255 / 0.075)',
  'color-mix(in oklab, var(--c) 34%, #131417)',
  'color-mix(in oklab, var(--c) 64%, #131417)',
  'var(--c)',
  'color-mix(in oklab, var(--c) 58%, white)',
];

/** Contribution grid: one column a week, Monday at the top, newest week on the right. */
function HeatGrid({ heat, label, tick = 0, size = 15, gap = 4 }: { heat: (number | null)[]; label: string; tick?: number; size?: number; gap?: number }) {
  return (
    <div role="img" aria-label={label} className="flex justify-end overflow-hidden"
      style={{ maskImage: 'linear-gradient(90deg, transparent, #000 14%)' }}>
      <div className="grid shrink-0 grid-flow-col p-[3px]" style={{ gridTemplateRows: `repeat(7, ${size}px)`, gridAutoColumns: size, gap }}>
        {heat.map((level, i) => (
          <span key={i === TODAY ? `today-${tick}` : i} className={`cell ${i === TODAY && tick ? 'cell-pop' : ''}`}
            style={{
              borderRadius: size * 0.27,
              backgroundColor: level === null ? 'rgb(255 255 255 / 0.025)' : LEVELS[level],
              boxShadow: i === TODAY ? `0 0 0 1.5px color-mix(in oklab, var(--c) 70%, white)${level ? ', 0 0 14px var(--c)' : ''}`
                : level && level > 2 ? '0 0 9px -1px color-mix(in oklab, var(--c) 60%, transparent)' : undefined,
            }} />
        ))}
      </div>
    </div>
  );
}
export default memo(HeatGrid);

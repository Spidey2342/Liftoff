import { memo } from 'react';
import { fade, mix } from '../lib/color';
import { TODAY } from '../lib/trackers';

const levels = (c: string) => ['rgb(255 255 255 / 0.075)', mix(c, 34, '#131417'), mix(c, 64, '#131417'), c, mix(c, 58, '#ffffff')];

const FADE = 'linear-gradient(90deg, transparent, #000 14%)';

/** Contribution grid: one column a week, Monday at the top, newest week on the right. */
function HeatGrid({ heat, color, label, tick = 0, size = 15, gap = 4 }: { heat: (number | null)[]; color: string; label: string; tick?: number; size?: number; gap?: number }) {
  const shades = levels(color);
  return (
    <div role="img" aria-label={label} className="flex justify-end overflow-hidden"
      style={{ maskImage: FADE, WebkitMaskImage: FADE }}>
      <div className="grid shrink-0 grid-flow-col p-[3px]" style={{ gridTemplateRows: `repeat(7, ${size}px)`, gridAutoColumns: size, gap }}>
        {heat.map((level, i) => (
          <span key={i === TODAY ? `today-${tick}` : i} className={`cell ${i === TODAY && tick ? 'cell-pop' : ''}`}
            style={{
              borderRadius: size * 0.27,
              backgroundColor: level === null ? 'rgb(255 255 255 / 0.025)' : shades[level],
              boxShadow: i === TODAY ? `0 0 0 1.5px ${mix(color, 70, '#ffffff')}${level ? `, 0 0 14px ${color}` : ''}`
                : level && level > 2 ? `0 0 9px -1px ${fade(color, 60)}` : undefined,
            }} />
        ))}
      </div>
    </div>
  );
}
export default memo(HeatGrid);

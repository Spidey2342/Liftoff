import { motion } from 'motion/react';

/** Seven by seven, like a week of weeks. */
const ART: Record<string, { color: string; rows: string }> = {
  'first-spark': { color: '#ffd338', rows: '0001000 0001000 0011100 1111111 0011100 0001000 0001000' },
  'warming-up': { color: '#ff8a3d', rows: '0001000 0011000 0011010 0111110 1111111 1100011 0111110' },
  centurion: { color: '#4dff6a', rows: '1111111 1100011 1101011 1100011 0110110 0011100 0001000' },
  'hat-trick': { color: '#a99bff', rows: '0000000 0011100 0011100 0011100 0011100 0111110 1111111' },
  'full-week': { color: '#4dff6a', rows: '0000001 0000011 0000110 1001100 1111000 0110000 0000000' },
  unbreakable: { color: '#38cdf0', rows: '0111110 1101011 1111111 0111110 0111110 0011100 0001000' },
  bullseye: { color: '#ff5470', rows: '0011100 0100010 1001001 1011101 1001001 0100010 0011100' },
  'clean-sweep': { color: '#38cdf0', rows: '1111111 1000001 1011101 1011101 1011101 1000001 1111111' },
  'high-flyer': { color: '#ff8a3d', rows: '0001000 0011100 0010100 0011100 0111110 1101011 1001001' },
  collector: { color: '#a99bff', rows: '1110111 1110111 1110111 0000000 1110111 1110111 1110111' },
  'early-bird': { color: '#ffd338', rows: '0001000 0100010 0011100 0111110 1111111 0000000 1111111' },
  'night-owl': { color: '#a99bff', rows: '0011100 0110000 1100000 1100000 1100001 0110011 0011110' },
};
export const badgeColor = (id: string) => ART[id]?.color ?? '#ffd338';

/** `progress` lights the picture from the bottom up, so a locked badge shows how close it is. */
export default function PixelBadge({ id, progress, className = '' }: { id: string; progress: number; className?: string }) {
  const { rows, color } = ART[id] ?? ART['first-spark'];
  const cells = rows.split(' ').flatMap((row, r) => [...row].map((on, c) => ({ r, c, on: on === '1' })));
  const picture = cells.filter((x) => x.on).reverse();
  const lit = new Set(picture.slice(0, Math.floor(picture.length * Math.min(1, progress))));
  const done = progress >= 1;
  return (
    <motion.svg viewBox="0 0 70 70" aria-hidden className={`overflow-visible ${className}`} initial="off" whileInView="on" viewport={{ once: true, amount: 0.4 }}
      style={done ? { filter: `drop-shadow(0 0 9px ${color}aa)` } : undefined}>
      {cells.map((x) => (
        <motion.rect key={`${x.r}${x.c}`} x={x.c * 10 + 0.9} y={x.r * 10 + 0.9} width={8.2} height={8.2} rx={2.2}
          fill={lit.has(x) ? color : '#fff'} fillOpacity={lit.has(x) ? (done ? 1 : 0.6) : x.on ? 0.17 : 0.05}
          variants={lit.has(x) ? { off: { scale: 0 }, on: { scale: 1, transition: { delay: (6 - x.r) * 0.05 + x.c * 0.02, type: 'spring', bounce: 0.5 } } } : undefined} />
      ))}
    </motion.svg>
  );
}

import { motion } from 'motion/react';
import { toGrid } from '../lib/glyphs';

/** Big figures drawn from the same squares as the grids. */
export default function PixelText({ text, className = '' }: { text: string; className?: string }) {
  const grid = toGrid(text);
  const cols = grid[0].length;
  return (
    <motion.svg viewBox={`0 0 ${cols * 10} 70`} role="img" aria-label={text} className={className} fill="currentColor"
      initial="off" whileInView="on" viewport={{ once: true, amount: 0.6 }}>
      {grid.flatMap((row, r) => row.map((on, c) => on && (
        <motion.rect key={`${r}-${c}`} x={c * 10 + 0.8} y={r * 10 + 0.8} width={8.4} height={8.4} rx={2}
          variants={{ off: { opacity: 0, scale: 0 }, on: { opacity: 1, scale: 1, transition: { delay: c * 0.035 + r * 0.02, type: 'spring', bounce: 0.5 } } }} />
      )))}
    </motion.svg>
  );
}

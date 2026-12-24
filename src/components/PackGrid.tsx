import { ArrowRightIcon, ArrowUpIcon } from '@phosphor-icons/react';
import { motion } from 'motion/react';
import { PACKS, type PackId } from '../lib/trackers';

const TILES = [
  { id: 'money', color: '#4dff6a' }, { id: 'goals', color: '#ffd338' }, { id: 'health', color: '#ff5470' }, { id: 'crazy', color: '#ff8a3d' },
] as const;

export default function PackGrid({ onPick, arrow, disabled }: { onPick: (id: PackId) => void; arrow: 'up' | 'right'; disabled?: boolean }) {
  const Arrow = arrow === 'up' ? ArrowUpIcon : ArrowRightIcon;
  return (
    <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {TILES.map(({ id, color }, i) => (
        <motion.button key={id} disabled={disabled} onClick={() => onPick(id)}
          initial={{ opacity: 0, y: 60 }} whileInView={{ opacity: 1, y: 0, transition: { delay: i * 0.08, type: 'spring', bounce: 0.25, duration: 0.9 } }} viewport={{ once: true, amount: 0.2 }}
          whileHover={{ y: -10, transition: { type: 'spring', bounce: 0.5 } }} whileTap={{ scale: 0.97 }}
          className="glass pool group flex min-h-80 flex-col rounded-[2.25rem] p-6 text-left" style={{ '--c': color } as React.CSSProperties}>
          <span className="flex w-full items-center justify-between">
            <span className="figure text-3xl">{PACKS[id].label}</span>
            <span className="grid size-10 place-items-center rounded-full bg-white/12 transition-colors group-hover:bg-white group-hover:text-[#0b0c0e]"><Arrow weight="bold" size={18} aria-hidden /></span>
          </span>
          <span className="mt-6 grid gap-3">
            {PACKS[id].trackers.map((t) => <span key={t.id} className="flex items-center gap-2.5 font-medium"><t.icon weight="fill" size={20} color={t.color} aria-hidden />{t.name}</span>)}
          </span>
        </motion.button>
      ))}
    </div>
  );
}

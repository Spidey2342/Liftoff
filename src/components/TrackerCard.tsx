import { CheckCircleIcon, LockSimpleIcon } from '@phosphor-icons/react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { TODAY, actionOf, heatOf, oncePerDay, statusOf, type DemoTracker } from '../lib/trackers';
import { fade } from '../lib/color';
import HeatGrid from './HeatGrid';

interface Props { tracker: DemoTracker; status?: string; isOpen: boolean; onSelect: () => void; onLog: (value: number, from: DOMRect) => void }

export default function TrackerCard({ tracker: t, status = statusOf(t), isOpen, onSelect, onLog }: Props) {
  const heat = useMemo(() => heatOf(t), [t]);
  // Float a "+10" only when a log is added, not on page load or undo.
  const lastTaps = useRef(t.tapsToday);
  const [gain, setGain] = useState(0);
  useEffect(() => {
    if (t.tapsToday > lastTaps.current) setGain((n) => n + 1);
    lastTaps.current = t.tapsToday;
  }, [t.tapsToday]);
  const done = oncePerDay(t) && t.tapsToday > 0;

  return (
    <article className={`glass tint flex min-w-0 flex-col rounded-[1.75rem] p-2.5 transition-shadow duration-500 sm:p-3 ${isOpen ? 'ring-2 ring-white/45' : ''}`}
      style={{ '--c': t.color } as React.CSSProperties}>
      <button onClick={onSelect} aria-pressed={isOpen} aria-label={`Show ${t.name} on the graph`}
        className="w-full rounded-2xl text-left after:absolute after:inset-0 after:rounded-[1.75rem]">
        <span className="flex items-center gap-1.5 px-0.5 pt-1 text-[0.8rem] sm:gap-2 sm:px-1.5 sm:text-[0.95rem] font-semibold">
          <t.icon weight="fill" size={19} color={t.color} className="shrink-0" aria-hidden />
          <span className="truncate">{t.name}</span>
        </span>
        <span className="mt-0.5 flex items-center gap-1 px-0.5 text-[0.7rem] sm:px-1.5 sm:text-[0.8rem] text-white/70"><span className="truncate">{status}</span>{t.isPrivate && <LockSimpleIcon weight="fill" size={13} className="ml-auto shrink-0 text-white/55" aria-label="Private" />}</span>
      </button>
      <div className="my-2.5"><HeatGrid heat={heat} color={t.color} tick={t.tapsToday} label={`${t.name}: daily activity for recent weeks`} /></div>
      <div className="relative z-10 mt-auto">
        {t.type === 'rating' && !done ? (
          <div role="group" aria-label={`Rate ${t.name}`} className="flex min-h-11 overflow-hidden rounded-full bg-white/80 text-sm font-semibold text-[#0b0c0e] shadow-[inset_0_1px_0_#fff]">
            {[1, 2, 3, 4, 5].map((n) => (
              <button key={n} aria-label={`${n} of 5`} onClick={(e) => onLog(n, e.currentTarget.getBoundingClientRect())} className="flex-1 transition-colors first:pl-1 last:pr-1 hover:bg-[var(--c)]">{n}</button>
            ))}
          </div>
        ) : (
        <motion.button whileTap={{ scale: 0.95 }} disabled={done} style={t.tapsToday ? { backgroundColor: fade(t.color, 24) } : undefined} onClick={(e) => onLog(t.step, e.currentTarget.getBoundingClientRect())}
          aria-label={done ? `${t.name}: done today` : `${actionOf(t)}: ${t.name}`}
          className={`flex min-h-11 w-full items-center justify-center gap-2 rounded-full px-2 text-sm font-semibold transition-colors ${t.tapsToday
            ? 'text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.18)]'
            : 'bg-white/80 text-[#0b0c0e] shadow-[inset_0_1px_0_#fff] hover:bg-white'}`}>
          {t.tapsToday ? <><CheckCircleIcon weight="fill" size={20} aria-hidden />{done ? (t.type === 'rating' ? `Rated ${t.days[TODAY]} of 5` : 'Done today') : `× ${t.tapsToday}`}</> : actionOf(t)}
        </motion.button>
        )}
        <AnimatePresence>
          {gain > 0 && (
            <motion.span key={gain} aria-hidden initial={{ opacity: 1, y: 0 }} animate={{ opacity: 0, y: -64 }} transition={{ duration: 1.1, ease: 'easeOut' }}
              className="figure pointer-events-none absolute inset-x-0 -top-4 text-center text-xl" style={{ color: t.color }}>+10</motion.span>
          )}
        </AnimatePresence>
      </div>
    </article>
  );
}

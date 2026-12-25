import { ArrowCounterClockwiseIcon, FlagCheckeredIcon, TrophyIcon } from '@phosphor-icons/react';
import { AnimatePresence, motion } from 'motion/react';
import { useDemo } from '../lib/demo';
import { PACKS, type PackId } from '../lib/trackers';
import GlowChart from './GlowChart';
import RocketMark from './RocketMark';
import TrackerCard from './TrackerCard';

export default function AppPreview() {
  const { pack, loadPack, trackers, selected, select, checkIn, points, level, altitude, notice, undo } = useDemo();
  const pct = Math.round(altitude * 100);

  // No backdrop blur here: the light behind is already soft, and blurring an area this big makes scrolling stutter.
  return (
    <div className="glass rounded-[2rem] p-3 sm:rounded-[2.75rem] sm:p-5">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3 px-1 pb-4 sm:px-2">
        <div role="group" aria-label="Starter pack" className="-mx-1 flex max-w-full gap-1 overflow-x-auto px-1 [scrollbar-width:none]">
          {(Object.keys(PACKS) as PackId[]).map((id) => (
            <button key={id} aria-pressed={pack === id} onClick={() => loadPack(id)}
              className={`relative min-h-10 rounded-full px-4 text-sm font-semibold whitespace-nowrap transition-colors ${pack === id ? 'text-[#0b0c0e]' : 'text-white/80 hover:text-white'}`}>
              {pack === id && <motion.span layoutId="pack-pill" className="absolute inset-0 rounded-full bg-white" transition={{ type: 'spring', bounce: 0.25, duration: 0.5 }} />}
              <span className="relative">{PACKS[id].label}</span>
            </button>
          ))}
        </div>
        <div className="ml-auto flex items-center gap-3 text-sm">
          <TrophyIcon weight="fill" size={20} className="text-accent" aria-hidden />
          <span className="font-semibold">Level {level}</span>
          <span className="h-2 w-24 overflow-hidden rounded-full bg-white/12 sm:w-36">
            <motion.span className="block h-full rounded-full bg-accent" animate={{ width: `${points % 100}%` }} transition={{ type: 'spring', bounce: 0.3 }} />
          </span>
          <span className="text-white/75">{points} pts</span>
        </div>
      </div>

      <div className="grid gap-3 lg:grid-cols-[1.12fr_1fr] lg:gap-4">
          <motion.div key={pack} className="grid grid-cols-2 gap-2.5 sm:gap-3" initial={{ opacity: 0, y: 24, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ type: 'spring', bounce: 0.2, duration: 0.6 }}>
            {trackers.map((t) => <TrackerCard key={t.id} tracker={t} isOpen={selected.id === t.id} onSelect={() => select(t.id)} onLog={(value, from) => checkIn(t.id, value, from)} />)}
          </motion.div>
        <GlowChart tracker={selected} />
      </div>

      <div className="mt-3 flex items-center gap-4 rounded-full bg-black/45 px-4 py-2.5 shadow-[inset_0_2px_10px_#000,inset_0_-1px_0_rgb(255_255_255/0.12)] sm:mt-4 sm:px-6">
        <span className="shrink-0 text-sm font-semibold">Orbit: {pct}% there</span>
        <div className="relative h-9 min-w-0 flex-1" role="progressbar" aria-label="Rocket progress across all goals" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}>
          <div className="absolute inset-x-0 top-1/2 h-px bg-[repeating-linear-gradient(90deg,rgb(255_255_255/0.35)_0_6px,transparent_6px_14px)]" />
          <motion.div className="absolute inset-y-0 left-0 w-[calc(100%-1.5rem)] origin-left" initial={false}>
            <motion.div className="absolute inset-y-0 left-0" initial={{ width: '0%' }} whileInView={{ width: `${pct}%` }} viewport={{ once: false }} transition={{ type: 'spring', bounce: 0.35, duration: 1.4 }}>
              <span className="absolute inset-y-0 left-0 my-auto h-1.5 w-full rounded-full bg-gradient-to-r from-transparent to-accent" />
              <RocketMark className="absolute top-1/2 right-0 h-7 w-auto [transform:translate(33.33%,-50%)]" />
            </motion.div>
          </motion.div>
        </div>
        <FlagCheckeredIcon weight="fill" size={22} className="shrink-0" aria-hidden />
      </div>

      <div className="flex min-h-12 items-center justify-center pt-3 text-sm" role="status">
        <AnimatePresence mode="wait">
          <motion.div key={notice?.id ?? 'idle'} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.18 }} className="flex items-center gap-3 text-center">
            {notice ? (
              <>
                <span className="font-semibold">{notice.text}</span>
                {notice.undo && <button onClick={undo} className="flex min-h-9 items-center gap-1.5 rounded-full bg-white/12 px-3.5 font-semibold hover:bg-white/20"><ArrowCounterClockwiseIcon size={16} weight="bold" aria-hidden />Undo</button>}
              </>
            ) : <span className="text-white/70">This is a working preview with sample data. Tap a button and watch what moves.</span>}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}

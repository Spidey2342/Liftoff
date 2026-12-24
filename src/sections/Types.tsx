import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { CheckIcon, CurrencyCircleDollarIcon, FlameIcon, HandTapIcon, HashIcon, HourglassMediumIcon, MinusIcon, PlusIcon, SmileyIcon, type Icon } from '@phosphor-icons/react';
import { AnimatePresence, animate, motion, useMotionValue, useTransform } from 'motion/react';

function Tile({ color, icon: I, title, text, className = '', children }: { color: string; icon: Icon; title: string; text: string; className?: string; children: ReactNode }) {
  return (
    <motion.article initial={{ opacity: 0, y: 50, scale: 0.96 }} whileInView={{ opacity: 1, y: 0, scale: 1 }} viewport={{ once: true, amount: 0.2 }} transition={{ type: 'spring', bounce: 0.22, duration: 0.9 }}
      className={`glass tint flex min-h-72 flex-col overflow-hidden rounded-[2.25rem] p-6 sm:p-7 ${className}`} style={{ '--c': color } as CSSProperties}>
      <h3 className="flex items-center gap-2.5 text-xl font-bold"><I weight="fill" size={24} color={color} aria-hidden />{title}</h3>
      <p className="mt-1.5 max-w-sm text-white/75">{text}</p>
      <div className="mt-auto pt-6">{children}</div>
    </motion.article>
  );
}

function Money() {
  const [cedis, setCedis] = useState(6200);
  const value = useMotionValue(6200);
  const label = useTransform(value, (v) => Math.round(v).toLocaleString('en-GB'));
  useEffect(() => { const run = animate(value, cedis, { duration: 0.7, ease: [0.2, 0.8, 0.2, 1] }); return () => run.stop(); }, [cedis, value]);
  return (
    <>
      <p className="figure text-5xl sm:text-6xl"><span className="mr-2 text-xl font-medium tracking-normal">GHS</span><motion.span>{label}</motion.span></p>
      <div className="mt-5 h-3 overflow-hidden rounded-full bg-black/45">
        <motion.div className="h-full rounded-full bg-[var(--c)] shadow-[0_0_24px_var(--c)]" initial={false} animate={{ width: `${Math.min(100, cedis / 100)}%` }} transition={{ type: 'spring', bounce: 0.35 }} />
      </div>
      <div className="mt-5 flex flex-wrap items-center gap-2">
        {[50, 200, 1000].map((n) => <button key={n} disabled={cedis >= 10000} onClick={() => setCedis((c) => Math.min(10000, c + n))} className="min-h-11 rounded-full bg-white/12 px-4 font-semibold transition-colors hover:bg-white/22 disabled:opacity-40">+{n.toLocaleString('en-GB')}</button>)}
        {cedis >= 10000 ? <button onClick={() => setCedis(6200)} className="min-h-11 px-3 font-semibold underline underline-offset-4">Target hit. Reset</button> : <span className="px-1 text-sm text-white/75">of 10,000 this month</span>}
      </div>
    </>
  );
}

function NumberTracker() {
  const [n, setN] = useState(14);
  const total = 24;
  const btn = 'grid size-11 place-items-center rounded-full bg-white/12 transition-colors hover:bg-white/22 disabled:opacity-40';
  return (
    <>
      <div className="flex items-end justify-between">
        <p className="figure text-5xl sm:text-6xl">{n}<span className="ml-2 text-lg font-medium tracking-normal text-white/75">of {total} calls</span></p>
        <div className="flex gap-2">
          <button className={btn} aria-label="One less" disabled={n === 0} onClick={() => setN(n - 1)}><MinusIcon weight="bold" /></button>
          <button className={btn} aria-label="One more" disabled={n === total} onClick={() => setN(n + 1)}><PlusIcon weight="bold" /></button>
        </div>
      </div>
      <div className="mt-5 flex h-14 gap-1" aria-hidden>
        {Array.from({ length: total }, (_, i) => (
          <motion.span key={i} className="flex-1 rounded-full" animate={{ scaleY: i < n ? 1 : 0.72, backgroundColor: i < n ? '#ff8a3d' : 'rgba(255,255,255,0.12)' }} transition={{ type: 'spring', bounce: 0.5, duration: 0.5 }} />
        ))}
      </div>
    </>
  );
}

function YesNo() {
  const [yes, setYes] = useState(false);
  return (
    <div className="flex flex-col items-center gap-4">
      <button role="switch" aria-checked={yes} aria-label="Stayed off Instagram today" onClick={() => setYes(!yes)}
        className={`flex h-20 w-40 items-center rounded-full p-2 shadow-[inset_0_3px_14px_rgb(0_0_0/0.6),inset_0_-1px_0_rgb(255_255_255/0.25)] transition-colors duration-500 ${yes ? 'justify-end bg-[var(--c)]' : 'justify-start bg-black/40'}`}>
        <motion.span layout transition={{ type: 'spring', bounce: 0.35, duration: 0.55 }} className="grid size-16 place-items-center rounded-full bg-gradient-to-b from-white to-[#cfd5de] text-[#0b0c0e] shadow-[0_8px_20px_rgb(0_0_0/0.45)]">
          <AnimatePresence>{yes && <motion.span initial={{ scale: 0, rotate: -40 }} animate={{ scale: 1, rotate: 0 }} exit={{ scale: 0 }}><CheckIcon weight="bold" size={28} /></motion.span>}</AnimatePresence>
        </motion.span>
      </button>
      <p className="font-semibold">{yes ? 'Stayed off Instagram' : 'Stayed off Instagram today?'}</p>
    </div>
  );
}

function Streak() {
  const [today, setToday] = useState(false);
  const n = today ? 8 : 7;
  return (
    <>
      <div className="flex items-center gap-3">
        <motion.span animate={{ scale: today ? [1, 1.4, 1.12] : 1 }} transition={{ duration: 0.5 }}><FlameIcon weight="fill" size={58} color="#ff5470" aria-hidden /></motion.span>
        <p className="figure text-5xl sm:text-6xl">{n}<span className="ml-2 text-lg font-medium tracking-normal text-white/75">days</span></p>
      </div>
      <div className="mt-5 flex gap-1.5">
        {Array.from({ length: 6 }, (_, i) => <motion.span key={i} aria-hidden initial={{ opacity: 0.15 }} whileInView={{ opacity: 0.45 + i * 0.11 }} viewport={{ once: true }} transition={{ delay: 0.3 + i * 0.09 }} className="h-12 flex-1 rounded-xl bg-[var(--c)]" />)}
        <motion.button whileTap={{ scale: 0.9 }} aria-pressed={today} onClick={() => setToday(!today)} className={`h-12 flex-[2.2] rounded-xl text-sm font-bold transition-colors ${today ? 'bg-[color-mix(in_oklab,var(--c)_45%,white)] text-[#0b0c0e] shadow-[0_0_26px_var(--c)]' : 'border border-dashed border-white/60'}`}>{today ? 'Kept' : 'Today'}</motion.button>
      </div>
    </>
  );
}

function Rating() {
  const [score, setScore] = useState(3);
  const words = ['Running on fumes', 'Bit flat', 'Steady', 'Switched on', 'Unstoppable'];
  return (
    <>
      <p className="figure text-3xl" aria-live="polite">{words[score - 1]}</p>
      <div className="mt-5 flex h-28 items-end gap-2" role="group" aria-label="Energy today, 1 to 5">
        {words.map((w, i) => (
          <button key={w} aria-label={`${i + 1}, ${w}`} aria-pressed={score === i + 1} onClick={() => setScore(i + 1)} className="flex h-full flex-1 items-end rounded-2xl">
            <motion.span className="block w-full rounded-2xl" animate={{ height: `${44 + i * 14}%`, backgroundColor: i < score ? '#ffd338' : 'rgba(255,255,255,0.12)', boxShadow: i === score - 1 ? '0 0 30px #ffd33888' : '0 0 0px #ffd33800' }} transition={{ type: 'spring', bounce: 0.4, delay: i * 0.03 }} />
          </button>
        ))}
      </div>
    </>
  );
}

function Countdown() {
  const [end] = useState(() => { const d = new Date(); d.setDate(d.getDate() + 21); d.setHours(9, 0, 0, 0); return d.getTime(); });
  const [now, setNow] = useState(Date.now);
  useEffect(() => { const timer = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(timer); }, []);
  const s = Math.max(0, Math.floor((end - now) / 1000));
  const units: [string, number][] = [['days', Math.floor(s / 86400)], ['hours', Math.floor(s / 3600) % 24], ['min', Math.floor(s / 60) % 60], ['sec', s % 60]];
  return (
    <div className="grid grid-cols-4 gap-2 sm:gap-3" role="timer" aria-label={`${units[0][1]} days until launch`}>
      {units.map(([label, v]) => (
        <div key={label} aria-hidden className="rounded-3xl bg-black/35 py-5 text-center shadow-[inset_0_1px_0_rgb(255_255_255/0.2)]">
          <div className="figure relative h-[1.1em] overflow-hidden text-3xl sm:text-5xl">
            <AnimatePresence initial={false}>
              <motion.span key={v} className="absolute inset-x-0" initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '-100%' }} transition={{ type: 'spring', bounce: 0.15, duration: 0.5 }}>{String(v).padStart(2, '0')}</motion.span>
            </AnimatePresence>
          </div>
          <div className="mt-1 text-sm text-white/75">{label}</div>
        </div>
      ))}
    </div>
  );
}

export default function Types() {
  return (
    <section id="trackers" className="shell scroll-mt-24 py-24 sm:py-36">
      <h2 className="display max-w-4xl text-[clamp(2.2rem,5.2vw,4.5rem)]">If it matters to you, it counts.</h2>
      <p className="mt-5 flex max-w-xl items-start gap-2 text-lg text-white/80"><HandTapIcon size={26} weight="fill" className="shrink-0 text-accent" aria-hidden />Six kinds of tracker cover everything from revenue to bad ideas. They all work, so have a play.</p>
      <div className="mt-12 grid gap-4 md:grid-cols-2 lg:grid-cols-12">
        <Tile className="lg:col-span-7" color="#4dff6a" icon={CurrencyCircleDollarIcon} title="Money" text="Sales, savings, or what you spent on lunch."><Money /></Tile>
        <Tile className="lg:col-span-5" color="#38cdf0" icon={CheckIcon} title="Yes or no" text="Did you do it? That’s the whole form."><YesNo /></Tile>
        <Tile className="lg:col-span-5" color="#ff5470" icon={FlameIcon} title="Streak" text="Don’t break the chain."><Streak /></Tile>
        <Tile className="lg:col-span-7" color="#ff8a3d" icon={HashIcon} title="Number" text="Calls, pages, push-ups, cups of coffee."><NumberTracker /></Tile>
        <Tile className="lg:col-span-5" color="#a99bff" icon={HourglassMediumIcon} title="Countdown" text="Launch day is coming, ready or not."><Countdown /></Tile>
        <Tile className="lg:col-span-7" color="#ffd338" icon={SmileyIcon} title="Rating" text="Score your energy, your sleep or your co-founder."><Rating /></Tile>
      </div>
    </section>
  );
}

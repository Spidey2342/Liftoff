import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { CaretLeftIcon, CaretRightIcon, LockSimpleIcon } from '@phosphor-icons/react';
import { motion } from 'motion/react';
import { Link, useSearchParams } from 'react-router';
import { recapQuery, type Recap as RecapData } from '../api/recap';
import { ICONS } from '../api/trackers';
import { mix } from '../lib/color';
import { textLink } from '../auth/AuthLayout';
import { useSession } from '../auth/useAuth';
import PixelText from '../components/PixelText';
import RaceChart from '../home/RaceChart';
import ShareCard from '../home/ShareCard';
import { markRecapSeen, weekLabel } from '../home/week';

const COLOR = '#a99bff';
const drop = (i: number) => ({ initial: { opacity: 0, y: 40 }, whileInView: { opacity: 1, y: 0 }, viewport: { once: true, amount: 0.15 }, transition: { delay: i * 0.07, type: 'spring' as const, bounce: 0.25, duration: 0.8 } });

function WeekGrid({ r }: { r: RecapData }) {
  const cols = 'grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-2 sm:grid-cols-[11.5rem_1fr_6.5rem]';
  return (
    <div className="min-w-0">
      <div className={cols} aria-hidden>
        <span className="hidden sm:block" />
        <span className="col-span-2 grid grid-cols-7 gap-1.5 text-center text-sm text-white/80 sm:col-span-1">{[...'MTWTFSS'].map((d, i) => <span key={i}>{d}</span>)}</span>
      </div>
      <ul className="mt-2 grid gap-4 sm:gap-2.5">
        {r.trackers.map((t, row) => {
          const I = ICONS[t.icon];
          return (
            <li key={t.trackerId} className={cols}>
              <span className="flex min-w-0 items-center gap-2 font-semibold"><I weight="fill" size={18} color={t.color} className="shrink-0" aria-hidden /><span className="truncate" title={t.name}>{t.name}</span>{t.isPrivate && <LockSimpleIcon weight="fill" size={13} className="shrink-0 text-white/70" aria-label="Private" />}</span>
              <span className="order-last col-span-2 grid grid-cols-7 gap-1.5 sm:order-none sm:col-span-1" role="img" aria-label={`Logged on ${t.days.filter(Boolean).length} days`}>
                {t.days.map((v, d) => (
                  <span key={d} className={`h-8 rounded-[9px] sm:h-9 ${v === null ? 'border border-dashed border-white/20' : 'bg-white/8'}`}>
                    {!!v && <motion.span className="block size-full rounded-[inherit]" style={{ background: mix(t.color, 40 + v * 60, '#131417'), boxShadow: v > 0.8 ? `0 0 16px ${t.color}77` : undefined }} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.25 + d * 0.13 + row * 0.03, type: 'spring', bounce: 0.5 }} />}
                  </span>
                ))}
              </span>
              <span className="truncate text-right text-sm text-white/85">{t.summary}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function Week({ r }: { r: RecapData }) {
  const total = r.squares.reduce<number>((n, v) => n + (v ?? 0), 0);
  if (!r.trackers.length) return <p className="mt-10 text-lg text-white/85">Your recap starts with a tracker. <Link to="/app" className={textLink}>Pick a pack</Link></p>;
  if (!total) {
    return (
      <div className="glass mt-7 rounded-[2.5rem] p-8 sm:p-12">
        <h2 className="text-2xl font-bold">{r.isOver ? 'A quiet week' : 'Nothing lit yet'}</h2>
        <p className="mt-3 max-w-md text-lg text-white/85">{r.isOver ? 'No squares, no judgement. The rocket kept your seat.' : 'Log something and your recap starts writing itself.'}</p>
        {!r.isOver && <Link to="/app" className="btn btn-accent mt-6">Log something</Link>}
      </div>
    );
  }
  // The graph takes two of three columns. The last card stretches so the final row is always full.
  const spare = (3 - ((r.cards.length + 2) % 3)) % 3;
  const stretch = ['', 'lg:col-span-2', 'lg:col-span-3'][spare];
  return (
    <>
      <motion.section {...drop(0)} aria-labelledby="lit" className="glass mt-7 grid items-center gap-9 rounded-[2.5rem] p-6 sm:p-10 lg:grid-cols-[auto_1fr] lg:gap-14">
        <div>
          <PixelText text={String(total)} className="h-32 max-w-full sm:h-48" />
          <h2 id="lit" className="display mt-6 text-3xl">{total === 1 ? 'square' : 'squares'} lit</h2>
          <p className="mt-2 text-white/85">Out of {r.trackers.length * r.squares.filter((v) => v !== null).length} you could have</p>
          {r.promise && <p className="mt-1 font-semibold">{r.promise.done >= r.promise.days ? `Promise kept: ${r.promise.done} days, you said ${r.promise.days}` : `${r.promise.done} of the ${r.promise.days} days you promised`}</p>}
        </div>
        <WeekGrid r={r} />
      </motion.section>
      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <motion.div {...drop(0)} className="grid lg:col-span-2"><RaceChart recap={r} color={COLOR} /></motion.div>
        {r.cards.map((c, i) => (
          <motion.article key={c.id} {...drop((i + 1) % 3)} whileHover={{ y: -8, rotate: i % 2 ? 0.8 : -0.8 }} className={`glass pool flex min-h-80 min-w-0 flex-col rounded-[2.5rem] p-7 sm:p-8 ${i === r.cards.length - 1 ? stretch : ''}`} style={{ '--c': c.color } as React.CSSProperties}>
            <PixelText text={c.big} className="h-24 max-w-full self-start sm:h-28" />
            <h3 className="mt-auto pt-8 text-2xl leading-tight font-bold break-words">{c.title}</h3>
            <p className="mt-2 pb-9 text-white/90">{c.text}</p>
          </motion.article>
        ))}
      </div>
      <ShareCard recap={r} label={weekLabel(r.start, r.end)} color={COLOR} />
    </>
  );
}

export default function Recap() {
  const [params] = useSearchParams();
  const week = params.get('week');
  const { user } = useSession();
  const { data, isPending, isError, refetch, isPlaceholderData } = useQuery(recapQuery(week));
  useEffect(() => { document.documentElement.style.setProperty('--accent', COLOR); }, []);
  const start = data?.start, over = data?.isOver;
  useEffect(() => { if (user && start && over) markRecapSeen(user.id, start); }, [user, start, over]);

  if (isPending) return <div role="status" className="animate-pulse pt-6"><span className="sr-only">Loading your recap</span><div className="h-14 w-1/2 rounded-2xl bg-white/7" /><div className="mt-7 h-96 rounded-[2.5rem] bg-white/7" /></div>;
  if (isError) {
    return (
      <div className="grid min-h-[60vh] place-content-center justify-items-center gap-4 text-center">
        <h1 className="text-2xl font-bold">This recap didn’t load.</h1>
        <button onClick={() => refetch()} className="btn btn-accent">Try again</button>
        {week && <Link to="/app/recap" className={textLink}>See your latest recap</Link>}
      </div>
    );
  }
  const arrow = 'grid size-11 place-items-center rounded-full';
  const turn = (to: string | null, label: string, I: typeof CaretLeftIcon) => to
    ? <Link to={`?week=${to}`} preventScrollReset aria-label={label} className={`${arrow} bg-white/12 hover:bg-white/22`}><I weight="bold" size={18} aria-hidden /></Link>
    : <span className={`${arrow} text-white/25`} aria-hidden><I weight="bold" size={18} /></span>;
  return (
    <div className={`transition-opacity ${isPlaceholderData ? 'opacity-50' : ''}`}>
      <title>Weekly recap</title>
      <div className="mt-5 flex flex-wrap items-center justify-between gap-x-8 gap-y-5">
        <h1 className="display text-[clamp(2rem,4.4vw,3.6rem)]">{data.isOver ? 'What a week that was' : 'Your week so far'}</h1>
        <nav aria-label="Weeks" className="flex items-center gap-2">
          {turn(data.previous, 'Earlier week', CaretLeftIcon)}
          <span className="min-w-36 text-center font-semibold" aria-live="polite">{weekLabel(data.start, data.end)}</span>
          {turn(data.next, 'Later week', CaretRightIcon)}
        </nav>
      </div>
      <Week key={data.start} r={data} />
    </div>
  );
}

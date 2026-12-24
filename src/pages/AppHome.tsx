import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { ArrowCounterClockwiseIcon, ArrowRightIcon, CalendarDotsIcon, PlusIcon, TrophyIcon, WarningCircleIcon } from '@phosphor-icons/react';
import { motion } from 'motion/react';
import { Link, useLocation, useNavigate } from 'react-router';
import { toView, type ApiTracker } from '../api/trackers';
import { useSession } from '../auth/useAuth';
import { textLink } from '../auth/AuthLayout';
import { FormError } from '../auth/fields';
import GlowChart from '../components/GlowChart';
import PackGrid from '../components/PackGrid';
import TrackerCard from '../components/TrackerCard';
import Launch from '../crew/Launch';
import { markLaunchSeen } from '../crew/flight';
import Flight from '../home/Flight';
import LogPanel from '../home/LogPanel';
import PromiseCard from '../home/PromiseCard';
import { useHome } from '../home/useHome';
import { freshRecap } from '../home/week';
import { localDay, statusOf, toLabel } from '../lib/trackers';

function greeting() {
  const h = new Date().getHours();
  return h < 5 ? 'Still up' : h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
}

/** Names the goal that is nearest to done, so there is always an obvious next step. */
function nextUp(trackers: ApiTracker[]) {
  const [best] = trackers.filter((t) => t.direction === 'up' && t.progress < 1 && (t.type === 'money' || t.type === 'number' || t.type === 'streak')).sort((a, b) => b.progress - a.progress);
  if (!best || !('target' in best)) return 'Every goal is on track.';
  const left = best.target - best.current;
  return `Closest goal: ${best.name}, ${best.type === 'streak' ? `${left} ${left === 1 ? 'day' : 'days'}` : toLabel(toView(best), left)} to go.`;
}

/** The app works in whole local days, so a tab left open overnight starts fresh. */
function useNewDay() {
  useEffect(() => {
    const opened = localDay();
    const check = () => { if (document.visibilityState === 'visible' && localDay() !== opened) location.reload(); };
    document.addEventListener('visibilitychange', check);
    return () => document.removeEventListener('visibilitychange', check);
  }, []);
}

function Skeleton() {
  return (
    <div role="status" className="animate-pulse">
      <span className="sr-only">Loading your trackers</span>
      <div className="mt-6 h-14 w-2/3 rounded-2xl bg-white/7" /><div className="mt-7 h-52 rounded-[2.5rem] bg-white/7" />
      <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">{[1, 2, 3, 4].map((n) => <div key={n} className="h-60 rounded-[1.75rem] bg-white/7" />)}</div>
    </div>
  );
}

export default function AppHome() {
  const { user } = useSession();
  const home = useHome();
  const { trackers, rewards, notice, startPack } = home;
  // The tracker form hands back a message and which tracker to show.
  const arrived = useLocation().state as { text?: string; open?: string } | null;
  const navigate = useNavigate();
  const { say } = home;
  const [selectedId, setSelectedId] = useState<string | null>(arrived?.open ?? null);
  useEffect(() => {
    if (!arrived?.text) return;
    say({ text: arrived.text });
    navigate('.', { replace: true, state: null });
  }, [arrived, say, navigate]);
  const { launch } = home;
  useEffect(() => { if (launch && user) markLaunchSeen(user.id, launch.start); }, [launch, user]);
  const detail = useRef<HTMLDivElement>(null);
  useNewDay();

  const views = useMemo(() => trackers?.map(toView) ?? [], [trackers]);
  const at = Math.max(0, trackers?.findIndex((t) => t.id === selectedId) ?? 0);
  const selected = trackers?.[at], view = views[at];
  const color = selected?.color;
  useEffect(() => { if (color) document.documentElement.style.setProperty('--accent', color); }, [color]);

  const first = user?.name.split(' ')[0];
  const recap = user && trackers ? freshRecap(user.id, trackers) : null;
  const done = trackers?.filter((t) => t.todayLogs.length).length ?? 0;

  function open(id: string) {
    setSelectedId(id);
    // On small screens the graph sits below the cards, so bring it into view.
    if (innerWidth < 1024) requestAnimationFrame(() => detail.current?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' }));
  }

  let body: ReactNode;
  if (home.isLoading) body = <Skeleton />;
  else if (home.failed || !trackers || !rewards) {
    body = <div className="grid min-h-[60vh] place-content-center justify-items-center gap-4 text-center"><h1 className="text-2xl font-bold">Your trackers didn’t load.</h1><button onClick={home.retry} className="btn btn-accent">Try again</button></div>;
  } else if (!trackers.length) {
    body = (
      <div className="pt-8 sm:pt-14">
        <h1 className="display max-w-4xl text-[clamp(2.2rem,5.6vw,4.8rem)] break-words">What are we tracking, {first}?</h1>
        <p className="mt-4 max-w-lg text-lg text-white/80">Pick a pack and you’ll get four trackers, ready for your first tap.</p>
        {startPack.error && <div className="mt-6"><FormError>{startPack.error.message}</FormError></div>}
        <PackGrid arrow="right" disabled={startPack.isPending} onPick={(id) => startPack.mutate(id)} />
        <p className="mt-10 text-center text-lg text-white/80">None of these? <Link to="/app/trackers/new" className={textLink}>Build your own tracker</Link></p>
      </div>
    );
  } else {
    body = (
      <>
        <div className="mt-5 mb-6 flex flex-wrap items-end justify-between gap-x-8 gap-y-5">
          <div className="min-w-0">
            <h1 className="display text-[clamp(2rem,4.4vw,3.6rem)] break-words">{greeting()}, {first}</h1>
            <p className="mt-3 flex flex-wrap items-center gap-3 text-lg text-white/80">
              <span className="flex gap-1.5" aria-hidden>{trackers.map((t) => <span key={t.id} className="size-5 rounded-[6px] transition-all duration-500" style={t.todayLogs.length ? { background: t.color, boxShadow: `0 0 14px ${t.color}99` } : { background: 'rgb(255 255 255 / 0.12)' }} />)}</span>
              {done === trackers.length ? 'Everything logged today' : `${done} of ${trackers.length} logged today`}
            </p>
          </div>
          <Link to="/app/rewards" aria-label={`Level ${rewards.level}, ${rewards.points} points. See rewards`} className="-mx-3 flex min-h-11 items-center gap-3 rounded-full px-3 hover:bg-white/8">
            <TrophyIcon weight="fill" size={24} className="text-accent" aria-hidden />
            <span className="font-semibold">Level {rewards.level}</span>
            <span className="h-2.5 w-28 overflow-hidden rounded-full bg-white/12 sm:w-40"><motion.span className="block h-full rounded-full bg-accent" initial={false} animate={{ width: `${((rewards.points % rewards.pointsPerLevel) / rewards.pointsPerLevel) * 100}%` }} transition={{ type: 'spring', bounce: 0.3 }} /></span>
            <span className="text-white/80">{rewards.points.toLocaleString('en-GB')} pts</span>
          </Link>
        </div>

        {recap && (
          <Link to="/app/recap" className="glass tint group mb-4 flex min-h-16 items-center gap-3 rounded-[1.75rem] px-6 py-3 font-semibold" style={{ '--c': '#a99bff' } as React.CSSProperties}>
            <CalendarDotsIcon weight="fill" size={24} color="#a99bff" className="shrink-0" aria-hidden />Your recap for {recap} is in
            <ArrowRightIcon weight="bold" size={18} className="ml-auto shrink-0 transition-transform group-hover:translate-x-1" aria-hidden />
          </Link>
        )}
        <Flight altitude={rewards.altitude} hint={nextUp(trackers)} />
        <PromiseCard promise={rewards.promise} covered={rewards.streaks.filter((s) => s.current > 1 && s.covered.includes(1)).flatMap((s) => trackers.find((t) => t.id === s.trackerId && !t.todayLogs.length)?.name ?? [])} />

        <div className="mt-4 grid items-start gap-4 lg:grid-cols-[1.35fr_1fr]">
          <div className={`grid grid-cols-2 gap-2.5 sm:gap-3 ${trackers.length > 3 ? 'sm:grid-cols-3' : ''}`}>
            {trackers.map((t, i) => (
              <motion.div key={t.id} className="grid" initial={{ opacity: 0, y: 26 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05, type: 'spring', bounce: 0.2, duration: 0.7 }}>
                <TrackerCard tracker={views[i]} status={statusOf(views[i], t.current)} isOpen={selected?.id === t.id} onSelect={() => open(t.id)}
                  onLog={(value, from) => { setSelectedId(t.id); home.log(t, value, from); }} />
              </motion.div>
            ))}
            <Link to="/app/trackers/new" className="group grid min-h-44 place-content-center justify-items-center gap-3 rounded-[1.75rem] border border-dashed border-white/30 font-semibold transition-colors hover:border-white/60 hover:bg-white/5">
              <span className="grid size-13 place-items-center rounded-full bg-white/12 transition-colors group-hover:bg-white group-hover:text-[#0b0c0e]"><PlusIcon weight="bold" size={22} aria-hidden /></span>New tracker
            </Link>
          </div>
          {selected && view && (
            <div ref={detail} className="grid scroll-mt-4 gap-3 lg:sticky lg:top-4">
              <GlowChart tracker={view} className="min-h-[27rem]" />
              <LogPanel tracker={selected} view={view} onLog={(value) => home.log(selected, value)} onRemove={(l) => home.remove({ trackerId: selected.id, ...l })} />
            </div>
          )}
        </div>
      </>
    );
  }

  return (
    <>
      <title>Home</title>
      {body}
      {launch && <Launch flight={launch} onClose={home.closeLaunch} />}
      <div role="status" className="pointer-events-none fixed inset-x-0 bottom-24 z-40 sm:bottom-5 flex justify-center px-4">
          {notice && (
            <motion.div key={notice.key} initial={{ opacity: 0, y: 30, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ type: 'spring', bounce: 0.25, duration: 0.4 }}
              className="glass glass-blur pointer-events-auto flex min-h-14 items-center gap-3 rounded-full bg-[#15161a]/85 py-2 pr-2.5 pl-6 font-semibold">
              {notice.bad && <WarningCircleIcon weight="fill" size={20} color="#ff8297" aria-hidden />}
              <span className="pr-3">{notice.text}</span>
              {notice.undo && <button onClick={() => home.remove(notice.undo!)} className="flex min-h-11 items-center gap-1.5 rounded-full bg-white/14 px-4 hover:bg-white/22"><ArrowCounterClockwiseIcon size={17} weight="bold" aria-hidden />Undo</button>}
            </motion.div>
          )}
      </div>
    </>
  );
}

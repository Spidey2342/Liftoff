import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { FlameIcon, ShieldCheckIcon } from '@phosphor-icons/react';
import { motion } from 'motion/react';
import { Link } from 'react-router';
import { ICONS, type Rewards as RewardsData } from '../api/trackers';
import { textLink } from '../auth/AuthLayout';
import PixelBadge, { badgeColor } from '../components/PixelBadge';
import PixelText from '../components/PixelText';
import { mix } from '../lib/color';
import { rewardsQuery, trackersQuery } from '../home/useHome';

/** Every level is a bit further from the ground. */
const RANKS = ['Launch pad', 'Treetops', 'Cloud nine', 'Jet stream', 'Stratosphere', 'Edge of space', 'Low orbit', 'Moon bound', 'On the Moon', 'Mars', 'Asteroid belt', 'Jupiter', 'Saturn’s rings', 'Neptune'];
const rank = (level: number) => RANKS[level - 1] ?? 'Deep space';
const days = (n: number) => `${n} ${n === 1 ? 'day' : 'days'}`;
const drop = (i: number) => ({ initial: { opacity: 0, y: 34 }, whileInView: { opacity: 1, y: 0 }, viewport: { once: true, amount: 0.15 }, transition: { delay: i * 0.05, type: 'spring' as const, bounce: 0.2, duration: 0.8 } });

function Level({ r }: { r: RewardsData }) {
  const into = r.points % r.pointsPerLevel, left = r.pointsPerLevel - into;
  return (
    <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
      <motion.section {...drop(0)} aria-labelledby="level" className="glass pool flex flex-col gap-8 rounded-[2.5rem] p-7 pb-14 sm:flex-row sm:items-center sm:gap-12 sm:p-10 sm:pb-16" style={{ '--c': '#ffd338' } as React.CSSProperties}>
        <PixelText key={r.level} text={String(r.level)} className="h-36 shrink-0 self-start sm:h-52 sm:self-center" />
        <div className="min-w-0 flex-1">
          <h2 id="level" className="text-lg text-white/85">Level {r.level}</h2>
          <p className="display mt-1 text-[clamp(2rem,4vw,3.3rem)]">{rank(r.level)}</p>
          <div className="mt-6 h-3.5 overflow-hidden rounded-full bg-black/50" role="progressbar" aria-label="Progress to the next level" aria-valuemin={0} aria-valuemax={r.pointsPerLevel} aria-valuenow={into}>
            <motion.div className="h-full rounded-full bg-[#ffd338] shadow-[0_0_22px_#ffd338]" initial={{ width: 0 }} animate={{ width: `${(into / r.pointsPerLevel) * 100}%` }} transition={{ delay: 0.3, type: 'spring', bounce: 0.25, duration: 1.2 }} />
          </div>
          <p className="mt-3 text-white/90"><strong>{r.points.toLocaleString('en-GB')} points.</strong> {left} more to reach level {r.level + 1}.</p>
        </div>
      </motion.section>
      <motion.section {...drop(1)} aria-labelledby="ahead" className="glass rounded-[2.5rem] p-7 sm:p-8">
        <h2 id="ahead" className="text-xl font-bold">What’s ahead</h2>
        <ol className="mt-3 divide-y divide-white/10">
          {[1, 2, 3, 4].map((n) => (
            <li key={n} className="flex items-center gap-4 py-3" style={{ opacity: 1.06 - n * 0.09 }}>
              <span className="figure grid size-11 shrink-0 place-items-center rounded-2xl bg-white/10">{r.level + n}</span>
              <span className="font-semibold">{rank(r.level + n)}</span>
              <span className="ml-auto text-sm text-white/80">{((r.level + n - 1) * r.pointsPerLevel).toLocaleString('en-GB')} pts</span>
            </li>
          ))}
        </ol>
      </motion.section>
    </div>
  );
}

function Streaks({ r }: { r: RewardsData }) {
  const { data: trackers = [] } = useQuery(trackersQuery);
  const rows = r.streaks.flatMap((s) => { const tracker = trackers.find((t) => t.id === s.trackerId); return tracker ? [{ ...s, tracker }] : []; }).sort((a, b) => b.current - a.current || b.best - a.best);
  return (
    <section aria-labelledby="streaks" className="mt-16">
      <h2 id="streaks" className="display text-[clamp(1.8rem,3.4vw,2.8rem)]">Streaks</h2>
      <p className="mt-3 flex items-start gap-2.5 text-lg text-white/85"><ShieldCheckIcon weight="fill" size={24} className="mt-0.5 shrink-0 text-accent" aria-hidden />Miss one day a week and your streak survives. It picks up where you left it.</p>
      {rows.length === 0 ? <p className="mt-4 text-lg text-white/80">Streaks start with a tracker. <Link to="/app/trackers/new" className={textLink}>Build one</Link></p> : (
        <ul className="mt-6 grid gap-3 md:grid-cols-2">
          {rows.map(({ tracker: t, current, best, began, covered, passLeft }, i) => {
            const I = ICONS[t.icon], last = t.history.slice(-14);
            return (
              <motion.li key={t.id} {...drop(i % 4)} className="glass tint rounded-[1.75rem] p-5" style={{ '--c': t.color } as React.CSSProperties}>
                <div className="flex items-center gap-3">
                  <I weight="fill" size={22} color={t.color} className="shrink-0" aria-hidden />
                  <h3 className="min-w-0 truncate text-lg font-semibold">{t.name}</h3>
                  <span className="figure ml-auto flex shrink-0 items-center gap-1.5 text-2xl">{current > 0 && <FlameIcon weight="fill" size={24} color={t.color} aria-hidden />}{current}<span className="text-base font-medium tracking-normal text-white/80">{current === 1 ? 'day' : 'days'}</span></span>
                </div>
                <div className="mt-4 flex gap-1.5" role="img" aria-label={`Logged on ${last.filter(Boolean).length} of the last 14 days${covered.length ? `, with ${days(covered.length)} covered` : ''}`}>
                  {last.map((v, n) => {
                    const ago = 13 - n, saved = covered.includes(ago), live = began !== null && ago <= began;
                    return (
                      <span key={n} className="grid h-7 flex-1 place-items-center rounded-[7px]" style={{ background: v ? (live ? t.color : mix(t.color, 48, '#131417')) : 'rgb(255 255 255 / 0.08)', boxShadow: ago === 0 ? `0 0 0 1.5px ${mix(t.color, 70, '#ffffff')}` : saved ? `inset 0 0 0 1.5px ${mix(t.color, 60, '#131417')}` : undefined }}>
                        {saved && <ShieldCheckIcon weight="fill" size={14} color={t.color} />}
                      </span>
                    );
                  })}
                </div>
                <p className="mt-3 text-sm text-white/80">{current > 0 && !last.at(-1) ? `Log today to make it ${days(current + 1)}. ` : ''}{best > current ? `Best: ${days(best)}.` : best > 0 ? 'This is your best yet.' : 'Log today to start one.'}{current > 1 && !passLeft ? ' This week’s missed day is used up.' : ''}</p>
              </motion.li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

function Badges({ r }: { r: RewardsData }) {
  const badges = [...r.badges].sort((a, b) => +!!b.earnedAt - +!!a.earnedAt || (a.earnedAt ? b.earnedAt!.localeCompare(a.earnedAt) : b.now / b.target - a.now / a.target));
  return (
    <section aria-labelledby="badges" className="mt-16">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h2 id="badges" className="display text-[clamp(1.8rem,3.4vw,2.8rem)]">Badges</h2>
        <p className="text-lg text-white/80">{badges.filter((b) => b.earnedAt).length} of {badges.length} earned</p>
      </div>
      <ul className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
        {badges.map((b, i) => (
          <motion.li key={b.id} {...drop(i % 4)}>
            <motion.div whileHover={{ y: -6 }} transition={{ type: 'spring', bounce: 0.5 }} className={`glass flex h-full flex-col rounded-[2rem] p-5 sm:p-6 ${b.earnedAt ? 'tint' : ''}`} style={{ '--c': badgeColor(b.id) } as React.CSSProperties}>
              <PixelBadge id={b.id} progress={b.earnedAt ? 1 : Math.min(0.95, b.now / b.target)} className="w-20 sm:w-28" />
              <h3 className="mt-6 text-lg leading-tight font-bold">{b.name}</h3>
              <p className="mt-1 mb-4 text-sm text-white/80">{b.text}</p>
              <p className="mt-auto text-sm font-semibold">
                {b.earnedAt ? <>Earned {new Date(b.earnedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</> : b.target > 1 ? `${b.now} of ${b.target}` : 'Not yet'}
              </p>
            </motion.div>
          </motion.li>
        ))}
      </ul>
    </section>
  );
}

export default function Rewards() {
  const { data, isPending, isError, refetch } = useQuery(rewardsQuery);
  useEffect(() => { document.documentElement.style.setProperty('--accent', '#ffd338'); }, []);
  if (isPending) return <div role="status" className="animate-pulse pt-6"><span className="sr-only">Loading your rewards</span><div className="h-14 w-1/2 rounded-2xl bg-white/7" /><div className="mt-7 h-80 rounded-[2.5rem] bg-white/7" /></div>;
  if (isError) return <div className="grid min-h-[60vh] place-content-center justify-items-center gap-4 text-center"><h1 className="text-2xl font-bold">Your rewards didn’t load.</h1><button onClick={() => refetch()} className="btn btn-accent">Try again</button></div>;
  return (
    <>
      <title>Rewards</title>
      <h1 className="display mt-5 mb-7 text-[clamp(2rem,4.4vw,3.6rem)]">Look how high you’ve got</h1>
      <Level r={data} /><Streaks r={data} /><Badges r={data} />
    </>
  );
}

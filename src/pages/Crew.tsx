import { useEffect, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { HandHeartIcon, HandWavingIcon, LockSimpleIcon, PlayIcon, PlusIcon, RocketLaunchIcon } from '@phosphor-icons/react';
import { motion } from 'motion/react';
import { Link } from 'react-router';
import { ApiError } from '../api/client';
import { crewApi, crewQuery, type Crew as CrewData, type Flight } from '../api/crew';
import { useSession } from '../auth/useAuth';
import { textLink } from '../auth/AuthLayout';
import CrewRocket from '../crew/CrewRocket';
import Launch from '../crew/Launch';
import { canLaunch, cellsOf, countFor, doneBy, firstName, giftFrom, giftTo, glow, isFuel, launchSeen, leftFor, loggedToday, markLaunchSeen, spareDay, stuck } from '../crew/flight';
import { weekLabel } from '../home/week';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const s = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;
const list = (v: string[]) => (v.length > 1 ? `${v.slice(0, -1).join(', ')} and ${v[v.length - 1]}` : v[0]);

function headline(f: Flight) {
  const left = f.needed - f.fuel;
  if (f.launchedOn !== null) return { title: 'You have liftoff', text: `Launched on ${DAYS[f.launchedOn]}. The next flight starts on Monday.` };
  if (!canLaunch(f)) return { title: 'This one stays on the pad', text: 'It happens to every crew. Monday is a new flight.' };
  const behind = stuck(f);
  if (behind.length) return { title: `${list(behind.map(firstName))} can’t get there alone`, text: 'An extra day from a crewmate can still save this flight.' };
  const who = f.rows.filter((r) => leftFor(f, r)).sort((a, b) => Number(b.isYou) - Number(a.isYou)).map((r) => `${leftFor(f, r)} from ${r.isYou ? 'you' : firstName(r)}`);
  return { title: `${s(left, 'square')} to liftoff`, text: `Still needs ${list(who)}.` };
}

/** Says who just lit a square while you're looking. */
function useNews(f: Flight | undefined) {
  const before = useRef<Flight | undefined>(undefined);
  const [news, setNews] = useState<string | null>(null);
  useEffect(() => {
    const old = before.current;
    before.current = f;
    if (!f || !old || old.start !== f.start) return;
    const lit = f.rows.filter((r) => !r.isYou && doneBy(r) > doneBy(old.rows.find((o) => o.memberId === r.memberId) ?? r));
    const given = f.gifts.filter((g) => !f.rows.some((r) => r.isYou && r.memberId === g.from) && !old.gifts.some((o) => o.from === g.from));
    const name = (id: string) => { const r = f.rows.find((x) => x.memberId === id)!; return r.isYou ? 'you' : firstName(r); };
    if (given.length) setNews(`${name(given[0].from)} gave ${name(given[0].to)} an extra day`);
    else if (lit.length) setNews(`${list(lit.map(firstName))} just lit a square`);
  }, [f]);
  useEffect(() => { if (!news) return; const t = setTimeout(() => setNews(null), 6000); return () => clearTimeout(t); }, [news]);
  return news;
}

/** Helping someone who's behind: give them your extra day, or a nudge. */
function Hands({ crew }: { crew: CrewData }) {
  const cache = useQueryClient(), f = crew.flight, you = f.rows.find((r) => r.isYou);
  const act = useMutation({
    mutationFn: async (go: () => Promise<{ crew: CrewData }>) => { await cache.cancelQueries(crewQuery); return go(); },
    onSuccess: ({ crew: next }) => cache.setQueryData(crewQuery.queryKey, next),
    onError: (e) => { if (e instanceof ApiError && e.code === 'signed_out') cache.setQueryData(['session'], null); else cache.invalidateQueries({ queryKey: crewQuery.queryKey }); },
  });
  const name = (id: string) => { const r = f.rows.find((x) => x.memberId === id)!; return r.isYou ? 'you' : firstName(r); };
  const flying = f.launchedOn !== null, mine = you && giftFrom(f, you);
  const behind = flying ? [] : f.rows.filter((r) => !r.isYou && leftFor(f, r) > 0);
  const canGive = !!you && !mine && spareDay(f, you) >= 0, takers = behind.filter((r) => !giftTo(f, r));
  const toNudge = behind.filter((r) => !loggedToday(r));
  const pill = 'inline-flex min-h-11 items-center gap-2 rounded-full px-5 font-semibold disabled:opacity-60';
  return (
    <div className="mt-6 grid gap-4 px-2.5">
      {f.gifts.map((g) => (
        <div key={g.from} className="flex items-start gap-3 text-lg">
          <HandHeartIcon weight="fill" size={24} color={f.rows.find((r) => r.memberId === g.from)!.color} className="mt-0.5 shrink-0" aria-hidden />
          <div className="min-w-0"><p>{mine === g ? <><span className="font-semibold">You’ve got {name(g.to)}.</span> Your extra day is in the rocket for them.</> : <><span className="font-semibold">{name(g.from)} has got {name(g.to)}</span>, with an extra day.</>}</p>
          {mine === g && !flying && <button disabled={act.isPending} onClick={() => act.mutate(crewApi.takeBack)} className="min-h-11 text-base text-white/85 underline underline-offset-4 hover:text-white disabled:opacity-60">Take it back</button>}</div>
        </div>
      ))}
      {canGive && takers.length > 0 && (
        <div role="group" aria-labelledby="spare">
          <h3 id="spare" className="text-xl font-bold">You have a day to spare</h3>
          <p className="mt-1 text-white/85">You’re past your own promise. Give the extra day to someone who’s behind, once a week.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {takers.map((r) => <button key={r.memberId} disabled={act.isPending} onClick={() => act.mutate(() => crewApi.give(r.memberId))} className={`${pill} text-[#07090a] hover:brightness-110`} style={{ background: r.color }}><HandHeartIcon weight="fill" size={20} aria-hidden />I’ve got {firstName(r)}</button>)}
          </div>
        </div>
      )}
      {toNudge.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {toNudge.map((r) => {
            const sent = crew.nudged.includes(r.memberId);
            return <button key={r.memberId} disabled={act.isPending || sent} onClick={() => act.mutate(() => crewApi.nudge(r.memberId))} className={`${pill} bg-white/12 ${sent ? '' : 'hover:bg-white/20'}`}><HandWavingIcon weight="fill" size={20} color={r.color} aria-hidden />{sent ? `${firstName(r)} is nudged` : `Nudge ${firstName(r)}`}</button>;
          })}
        </div>
      )}
      {!canGive && !mine && !!you?.promise && takers.length > 0 && <p className="text-white/80">Log a day past your own promise and you can give it to someone who’s behind.</p>}
      {act.error && <p role="alert" className="text-[#ff9aab]">{act.error.message}</p>}
    </div>
  );
}

function Pad({ crew, onWatch }: { crew: CrewData; onWatch: (f: Flight) => void }) {
  const [only, setOnly] = useState<string | null>(null);
  const f = crew.flight, { title, text } = headline(f), news = useNews(f), you = f.rows.find((r) => r.isYou);
  const today = f.rows[0].days.filter((d) => d !== null).length - 1;
  return (
    <>
      <div className="mt-5 mb-6 flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
        <h1 className="display min-w-0 text-[clamp(2rem,4.4vw,3.6rem)] break-words">{crew.name}</h1>
        <p className="text-lg text-white/80">Flight {f.number}, {weekLabel(f.start, f.end)}{crew.launches > 1 && <>. <span className="font-semibold text-white">{crew.launches} launches in a row</span></>}</p>
      </div>

      <section aria-labelledby="pad" className="glass relative grid overflow-hidden rounded-[2rem] sm:rounded-[2.5rem] md:grid-cols-[1.35fr_1fr]" style={{ background: 'linear-gradient(180deg, #14151a, #08090b)' }}>
        <div aria-hidden className="absolute inset-x-0 bottom-0 h-4/5 md:left-auto md:w-3/4 md:[mask-image:linear-gradient(90deg,transparent,#000_45%)]" style={{ background: glow(f.rows.map((r) => ({ color: r.color, strength: r.promise ? 8 + 30 * (countFor(f, r) / r.promise) : 0 }))) }} />

        <div className="relative grid justify-items-center px-6 pt-7 md:order-2 md:content-end md:py-6">
          <div role="progressbar" aria-label="Rocket fuel" aria-valuemin={0} aria-valuemax={f.needed} aria-valuenow={f.fuel} aria-valuetext={`${f.fuel} of ${f.needed} days`}>
            <CrewRocket cells={cellsOf(f)} colors={f.rows.map((r) => r.color)} only={only} burning={f.launchedOn !== null} className="h-80 max-w-full md:h-[33rem]" />
          </div>
        </div>

        <div className="relative min-w-0 p-5 pb-7 sm:p-9">
          <div aria-live="polite">
            <h2 id="pad" className="display text-[clamp(2rem,4.6vw,3.7rem)]">{title}</h2>
            <p className="mt-3 text-lg text-white/85">{text}</p>
          </div>
          {f.launchedOn !== null && <button onClick={() => onWatch(f)} className="btn mt-5 bg-white text-[#07090a]"><PlayIcon weight="fill" size={18} aria-hidden />Watch it again</button>}

          <div className="mt-8">
            <div aria-hidden className="flex items-center px-2.5 text-sm text-white/75 sm:gap-4">
              <span className="sm:w-20" /><span className="grid grid-cols-7 gap-1.5 sm:grid-cols-[repeat(7,2.5rem)] sm:gap-2 lg:grid-cols-[repeat(7,2.9rem)] flex-1 text-center sm:flex-none">{DAYS.map((d, i) => <span key={d} className={i === today ? 'font-bold text-white' : ''}>{d[0]}</span>)}</span>
            </div>
            <ul className="mt-1.5 grid gap-1">
              {f.rows.map((r) => {
                const gift = giftFrom(f, r), given = gift && spareDay(f, r), got = giftTo(f, r);
                return <li key={r.memberId}>
                  <button aria-pressed={only === r.memberId} onClick={() => setOnly(only === r.memberId ? null : r.memberId)}
                    aria-label={`${r.isYou ? 'You' : r.name}: ${doneBy(r)} days logged${r.promise ? `, ${r.promise} promised` : ', no promise yet'}${got ? ', plus a day from a crewmate' : ''}${gift ? ', one given to a crewmate' : ''}. Show in the rocket`}
                    className={`flex w-full flex-wrap items-center gap-y-2 rounded-2xl px-2.5 py-2 text-left transition-colors sm:flex-nowrap sm:gap-4 ${only === r.memberId ? 'bg-white/14' : 'hover:bg-white/7'}`}>
                    <span className="flex-1 truncate text-lg font-semibold sm:w-20 sm:flex-none">{firstName(r)}</span>
                    <span className="order-last w-full sm:order-none sm:w-auto grid grid-cols-7 gap-1.5 sm:grid-cols-[repeat(7,2.5rem)] sm:gap-2 lg:grid-cols-[repeat(7,2.9rem)]">
                      {r.days.map((on, i) => (
                        <span key={i} className={`grid h-9 place-items-center rounded-[9px] sm:h-10 lg:h-[2.9rem] lg:rounded-[11px] ${on === null ? 'border border-dashed border-white/22' : 'bg-white/9'}`} style={i === today && !on ? { boxShadow: `inset 0 0 0 1.5px ${r.color}` } : undefined}>
                          {on && (isFuel(f, r, i)
                            ? <motion.span className="size-full rounded-[inherit]" style={{ background: r.color, boxShadow: `0 0 16px -2px ${r.color}` }} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', bounce: 0.5, delay: i * 0.04 }} />
                            : i === given ? <span className="grid size-full place-items-center rounded-[inherit]" style={{ background: r.color, boxShadow: `inset 0 0 0 3px ${f.rows.find((x) => x.memberId === gift!.to)!.color}, inset 0 0 0 5px #0d0e12` }}><HandHeartIcon weight="fill" size={17} color="#07090a" /></span>
                            : <PlusIcon weight="bold" size={15} color={r.color} />)}
                        </span>
                      ))}
                    </span>
                    <span className="figure text-lg sm:text-xl">{r.promise ? `${countFor(f, r)}/${r.promise}` : '–'}</span>
                  </button>
                </li>;
              })}
            </ul>
            {f.rows.some((r) => r.days.some((on, i) => on && !isFuel(f, r, i) && !(giftFrom(f, r) && i === spareDay(f, r)))) && <p className="mt-3 flex items-center gap-2 px-2.5 text-white/80"><PlusIcon weight="bold" size={14} aria-hidden />An extra day, on top of the promise</p>}
          </div>
          <Hands crew={crew} />
          {you && !you.promise && <p className="mt-6 px-2.5 text-lg">You have no promise yet, so your days aren’t in the rocket. <Link to="/app" className={textLink}>Make one on Home</Link></p>}
        </div>
      </section>

      <div className="mt-4 grid gap-4 md:grid-cols-2">
        {crew.previous && (
          <section aria-labelledby="last" className="glass flex items-center gap-5 rounded-[2rem] p-5 sm:p-7">
            <CrewRocket cells={cellsOf(crew.previous)} colors={crew.previous.rows.map((r) => r.color)} burning={crew.previous.launchedOn !== null} className="h-32 shrink-0" />
            <div>
              <h2 id="last" className="text-xl font-bold">{crew.previous.launchedOn !== null ? `Flight ${crew.previous.number} launched on ${DAYS[crew.previous.launchedOn]}` : `Flight ${crew.previous.number} stayed on the pad`}</h2>
              <p className="mt-1.5 text-white/80">{crew.previous.fuel} of {crew.previous.needed} days, {weekLabel(crew.previous.start, crew.previous.end)}</p>
              {crew.previous.launchedOn !== null && <button onClick={() => onWatch(crew.previous!)} className="btn mt-4 min-h-11 bg-white/12 px-5 hover:bg-white/20"><PlayIcon weight="fill" size={17} aria-hidden />Watch the launch</button>}
            </div>
          </section>
        )}
        <section aria-labelledby="sees" className="glass flex items-start gap-4 rounded-[2rem] p-5 sm:p-7">
          <LockSimpleIcon weight="fill" size={26} className="mt-0.5 shrink-0" aria-hidden />
          <div><h2 id="sees" className="text-xl font-bold">Your crew sees days, not details</h2><p className="mt-1.5 max-w-md text-white/80">They see your promise, which days you logged something, and any day you give away. They never see your trackers, your amounts or what you logged.</p></div>
        </section>
      </div>

      <div role="status" className="pointer-events-none fixed inset-x-0 bottom-24 z-40 flex justify-center px-4 sm:bottom-5">
        {news && <motion.p key={news} initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} className="glass glass-blur flex min-h-13 items-center rounded-full bg-[#15161a]/85 px-6 font-semibold">{news}</motion.p>}
      </div>
    </>
  );
}

export default function Crew() {
  const { user } = useSession(), cache = useQueryClient();
  const { data: crew, isPending, isError, error, refetch } = useQuery(crewQuery);
  const [watching, setWatching] = useState<Flight | null>(null);
  useEffect(() => { document.documentElement.style.setProperty('--accent', '#4dff6a'); }, []);
  useEffect(() => { if (error instanceof ApiError && error.code === 'signed_out') cache.setQueryData(['session'], null); }, [error, cache]);
  // A launch you were part of plays by itself the first time you see it.
  useEffect(() => {
    if (!crew || !user || watching) return;
    const fresh = [crew.flight, crew.previous].find((f) => f && f.launchedOn !== null && f.rows.some((r) => r.isYou && r.promise));
    if (!fresh || launchSeen(user.id, fresh.start)) return;
    markLaunchSeen(user.id, fresh.start);
    setWatching(fresh);
  }, [crew, user, watching]);

  return (
    <>
      <title>Crew</title>
      {isPending ? <div role="status" className="animate-pulse"><span className="sr-only">Loading your crew</span><div className="mt-6 h-14 w-1/2 rounded-2xl bg-white/7" /><div className="mt-7 h-[34rem] rounded-[2.5rem] bg-white/7" /></div>
        : isError && crew === undefined ? <div className="grid min-h-[60vh] place-content-center justify-items-center gap-4 text-center"><h1 className="text-2xl font-bold">Your crew didn’t load.</h1><button onClick={() => refetch()} className="btn btn-accent">Try again</button></div>
          : !crew ? <div className="grid min-h-[60vh] place-content-center justify-items-center gap-4 text-center"><RocketLaunchIcon weight="fill" size={52} className="text-accent" aria-hidden /><h1 className="display text-4xl">You’re not in a crew yet</h1><p className="max-w-sm text-lg text-white/80">Up to six founders share one rocket. It launches when everyone keeps their promise.</p></div>
            : <Pad crew={crew} onWatch={setWatching} />}
      {watching && <Launch flight={watching} onClose={() => setWatching(null)} />}
    </>
  );
}

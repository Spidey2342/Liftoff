import { delay, http, HttpResponse } from 'msw';
import { COLORS, ICONS, type ApiTracker, type IconName, type Log, type Rewards, type TrackerInput } from '../api/trackers';
import {
  CATALOG, PACKS, TODAY, averageOf, localDay, oncePerDay, progressOf, streakOf, streaksOf,
  type CatalogId, type DemoTracker, type PackId,
} from '../lib/trackers';
import { BADGES, type Stats } from './badges';
import { monday, pickWeek, recapOf } from './recap';
import { crewOf } from './crew';
import { countFor, giftFrom, leftFor, loggedToday, spareDay } from '../crew/flight';
import { DEMO_LOGIN, currentAccount, fail } from './auth';

/** Demo trackers, kept in this browser per account. The real backend replaces this whole file. */
interface Saved { id: string; /** Which ready-made tracker it came from, if any. */ template?: CatalogId; /** What the person set in the form. */ custom?: TrackerInput; /** Comes with invented history. */ seeded: boolean; date?: string; logs: (Log & { day: string })[] }
interface Book { startPoints: number; trackers: Saved[]; /** Each change of promise and the Monday it counts from, oldest first. */ promises?: { from: string; days: number | null }[]; /** First look at the crew today, in ms. */ crewSeen?: { day: string; at: number }; /** The extra day given to a crewmate, and the Monday of that week. */ gift?: { week: string; to: string; day: number }; /** Givers whose day helped launch that week's rocket. */ landed?: { week: string; from: string[] }; nudges?: { day: string; to: string; at: number }[]; /** logId is the log that earned it, so undoing that log takes the badge back. */ badges?: Record<string, { at: string; logId?: string }> }

const ICON: Record<CatalogId, IconName> = {
  revenue: 'money', calls: 'phone', run: 'run', insta: 'hand', savings: 'savings', food: 'food', invoices: 'receipt', pages: 'book',
  launch: 'rocket', ship: 'tool', water: 'water', sleep: 'moon', gym: 'gym', coffee: 'coffee', quick: 'phone', plants: 'plant', ideas: 'idea',
};
const POINTS = 10, PER_LEVEL = 100;
const key = (userId: string) => `demo-trackers:${userId}`;

function make(template: CatalogId, seeded: boolean): Saved {
  return { id: crypto.randomUUID(), template, seeded, logs: [], ...(CATALOG[template].type === 'countdown' && !seeded ? { date: localDay(21) } : {}) };
}
function load(user: { id: string; email: string }): Book {
  try {
    const saved = JSON.parse(localStorage.getItem(key(user.id)) ?? '');
    if (Array.isArray(saved.trackers)) {
      if (!saved.promises) { saved.promises = firstPromise(user.email); save(user.id, saved); }
      if (!saved.badges) { award(saved, undefined, user.email === DEMO_LOGIN.email); save(user.id, saved); }
      return saved;
    }
  } catch { /* nothing saved yet */ }
  const isDemo = user.email === DEMO_LOGIN.email;
  const book: Book = {
    startPoints: isDemo ? 650 : 0,
    trackers: isDemo ? (['revenue', 'calls', 'run', 'coffee', 'sleep', 'launch'] as const).map((t) => make(t, true)) : [],
  };
  book.promises = firstPromise(user.email);
  award(book, undefined, isDemo);
  save(user.id, book);
  return book;
}
/** The demo account has kept a promise for a while. Everyone else starts without one. */
const firstPromise = (email: string) => (email === DEMO_LOGIN.email ? [{ from: monday(6), days: 5 }] : []);
const save = (userId: string, book: Book) => localStorage.setItem(key(userId), JSON.stringify(book));

/** Whole days between two calendar dates. Noon UTC keeps clock changes out of it. */
const daysAgo = (day: string) => Math.round((Date.parse(`${localDay()}T12:00Z`) - Date.parse(`${day}T12:00Z`)) / 86_400_000);

function build(saved: Saved): ApiTracker {
  const c = saved.custom;
  const t = {
    ...(saved.template ? CATALOG[saved.template] : { step: 1, days: [], tapsToday: 0, currency: 'GHS', scale: 5, unit: '' }),
    ...c,
  } as unknown as DemoTracker;
  const { days: seed, tapsToday: _taps, icon: _icon, ...rest } = t;
  const history = Array.from({ length: TODAY + 1 }, (_, i) => (saved.seeded ? seed[i] ?? 0 : 0));
  for (const log of saved.logs) {
    const i = TODAY - daysAgo(log.day);
    if (i >= 0 && i <= TODAY) history[i] = oncePerDay(t) ? log.value : history[i] + log.value;
  }
  const streak = streakOf(history);
  const thisMonth = history.slice(-new Date().getDate());
  const date = c?.date ?? saved.date ?? localDay(21);
  const daysLeft = Math.max(0, -daysAgo(date));
  const current = t.type === 'streak' || t.type === 'yesno' ? streak : t.type === 'countdown' ? daysLeft
    : t.type === 'rating' ? averageOf(thisMonth) : thisMonth.reduce((a, b) => a + b, 0);
  const today = localDay();
  return {
    ...rest,
    ...(t.type === 'countdown' ? { date, daysLeft } : {}),
    id: saved.id, icon: c?.icon ?? ICON[saved.template!], current, streak, history,
    progress: progressOf({ ...t, days: history }, current),
    todayLogs: saved.logs.filter((l) => l.day === today).map(({ id, value, at }) => ({ id, value, at })),
  } as ApiTracker;
}
const pointsOf = (book: Book) => book.startPoints + book.trackers.reduce((n, t) => n + t.logs.length, 0) * POINTS;
const levelOf = (points: number) => Math.floor(points / PER_LEVEL) + 1;
const promisedIn = (book: Book, w: number) => (book.promises ?? []).filter((p) => p.from <= monday(w)).pop()?.days ?? null;
function promiseOf(book: Book, built: ApiTracker[]): Rewards['promise'] {
  const weekday = TODAY % 7;
  const daysIn = (w: number) => Array.from({ length: w ? 7 : weekday + 1 }, (_, d) => built.some((t) => t.history[TODAY - weekday - w * 7 + d]));
  const kept = (w: number) => { const days = promisedIn(book, w); return !!days && daysIn(w).filter(Boolean).length >= days; };
  const week = daysIn(0);
  let weeks = +kept(0);
  for (let w = 1; w < 27 && kept(w); w++) weeks++;
  const days = promisedIn(book, 0), done = week.filter(Boolean).length;
  const nudgedBy = book.crewSeen && days && done < days && !week[weekday] ? ['Kojo'] : []; // invented, once you've met the crew
  return { nudgedBy, days, week: Array.from({ length: 7 }, (_, d) => week[d] ?? null), done, weeks: days ? weeks : 0 };
}
function stats(book: Book, built = book.trackers.map(build)): Stats {
  const points = pointsOf(book), up = built.filter((t) => t.direction === 'up');
  const hours = book.trackers.flatMap((t) => t.logs.map((l) => new Date(l.at).getHours()));
  return {
    logs: points / POINTS, level: levelOf(points), trackers: built.length,
    bestStreak: Math.max(0, ...up.map((t) => streaksOf(t.history).best)),
    goalsHit: up.filter((t) => 'target' in t && t.progress >= 1).length,
    loggedToday: built.filter((t) => t.todayLogs.length).length,
    early: hours.some((h) => h >= 4 && h < 7), late: hours.some((h) => h >= 23),
  };
}
/** Hands out any badge whose rule is now met, and returns the new ones. A badge stays once earned. */
function award(book: Book, logId?: string, backdate = false) {
  const now = stats(book), have = (book.badges ??= {});
  const fresh = BADGES.filter((b) => !have[b.id] && b.now(now) >= b.target);
  fresh.forEach((b, i) => { have[b.id] = { at: new Date(Date.now() - (backdate ? (fresh.length - i) * 17 : 0) * 86_400_000).toISOString(), logId }; });
  return fresh.map((b) => b.name);
}
function rewards(book: Book): Rewards {
  const built = book.trackers.map(build), now = stats(book, built), points = pointsOf(book);
  return {
    points, level: levelOf(points), pointsPerLevel: PER_LEVEL,
    altitude: built.length ? built.reduce((n, t) => n + t.progress, 0) / built.length : 0,
    streaks: built.filter((t) => t.direction === 'up').map((t) => {
      const s = streaksOf(t.history);
      return { trackerId: t.id, current: s.current, best: s.best, began: s.current ? TODAY - s.startedAt : null, covered: s.covered.map((d) => TODAY - d).filter((ago) => ago < 14), passLeft: s.passLeft };
    }),
    promise: promiseOf(book, built),
    badges: BADGES.map((b) => ({ id: b.id, name: b.name, text: b.text, target: b.target, now: Math.min(b.target, b.now(now)), earnedAt: book.badges?.[b.id]?.at ?? null })),
  };
}

/** Same checks as the form. Never trust the browser alone. */
function problem(b: TrackerInput, kept?: ApiTracker) {
  const whole = (n: unknown) => Number.isInteger(n) && (n as number) >= 1 && (n as number) <= 1_000_000_000;
  const counts = b.type === 'money' || b.type === 'number';
  if (!['number', 'money', 'yesno', 'streak', 'rating', 'countdown'].includes(b.type) || (kept && kept.type !== b.type)) return 'Pick a tracker type.';
  if (typeof b.name !== 'string' || !b.name.trim() || b.name.length > 40) return 'Give it a name of up to 40 characters.';
  if ((counts || b.type === 'streak') && !whole(b.target)) return 'Check the goal.';
  if (counts && !whole(b.step)) return 'Check what one tap adds.';
  if (b.type === 'countdown' && !(b.date && (b.date > localDay() || (kept?.type === 'countdown' && kept.date === b.date)))) return 'Pick a date after today.';
  if (!(b.icon in ICONS) || !COLORS.some((c) => c.hex === b.color)) return 'Pick an icon and a colour.';
  return null;
}

const kept = (book: Book) => { const p = promiseOf(book, book.trackers.map(build)); return !!p.days && p.done >= p.days; };

const DEMO_MATE_ARRIVES = 9000; // ms after today's first look at the crew
const DEMO_NUDGE_ANSWERED = 5000;
function crewFor(user: { id: string; name: string }, book: Book) {
  const built = book.trackers.map(build), weekday = TODAY % 7;
  return crewOf({
    id: user.id, name: user.name,
    week: (w) => ({ promise: promisedIn(book, w), days: Array.from({ length: 7 }, (_, d) => (!w && d > weekday ? null : built.some((t) => t.history[TODAY - weekday - w * 7 + d]))) }),
  }, {
    lastIsIn: book.crewSeen?.day === localDay() && Date.now() - book.crewSeen.at > DEMO_MATE_ARRIVES,
    gift: book.gift?.week === monday(0) ? { to: book.gift.to, day: book.gift.day } : undefined,
    landed: book.landed?.week === monday(0) ? book.landed.from : [],
    nudges: (book.nudges ?? []).filter((n) => n.day >= monday(0)).map((n) => ({ to: n.to, weekday: weekday - daysAgo(n.day), answered: Date.now() - n.at > DEMO_NUDGE_ANSWERED })),
  });
}
/** The crew to send. Also notes which gifts helped launch the rocket, so they stay in it. */
function crewReply(user: { id: string; name: string }, book: Book) {
  const crew = crewFor(user, book), { launchedOn, gifts } = crew.flight, from = launchedOn === null ? [] : gifts.map((g) => g.from);
  if ((book.landed?.from ?? []).join() !== from.join() || (from.length && book.landed?.week !== monday(0))) { book.landed = { week: monday(0), from }; save(user.id, book); }
  return HttpResponse.json({ crew });
}
/** The crew now, you in it, and the crewmate a request is about. */
async function withMate(request: Request) {
  const user = await currentAccount();
  if (!user) return { bad: signedOut() };
  const { to } = (await request.json()) as { to: string };
  await delay(200);
  const book = load(user), flight = crewFor(user, book).flight;
  const you = flight.rows.find((r) => r.isYou)!, mate = flight.rows.find((r) => r.memberId === to && !r.isYou);
  if (!mate) return { bad: missing() };
  if (flight.launchedOn !== null || !leftFor(flight, mate)) return { bad: fail(409, 'not_needed', `${mate.name.split(' ')[0]} doesn’t need it any more.`) };
  return { user, book, flight, you, mate };
}

const signedOut = () => fail(401, 'signed_out', 'You’ve been signed out. Sign in again to carry on.');
const missing = () => fail(404, 'not_found', 'That isn’t here any more.');

export const trackerHandlers = [
  http.get('/api/trackers', async () => {
    const user = await currentAccount();
    if (!user) return signedOut();
    await delay(200);
    return HttpResponse.json({ trackers: load(user).trackers.map(build) });
  }),

  http.post('/api/trackers', async ({ request }) => {
    const user = await currentAccount();
    if (!user) return signedOut();
    const custom = (await request.json()) as TrackerInput;
    await delay(300);
    const bad = problem(custom);
    if (bad) return fail(422, 'invalid_input', bad);
    const book = load(user);
    const saved: Saved = { id: crypto.randomUUID(), custom, seeded: false, logs: [] };
    book.trackers.push(saved);
    save(user.id, book);
    return HttpResponse.json({ tracker: build(saved) }, { status: 201 });
  }),

  http.patch('/api/trackers/:id', async ({ params, request }) => {
    const user = await currentAccount();
    if (!user) return signedOut();
    const custom = (await request.json()) as TrackerInput;
    await delay(300);
    const book = load(user);
    const saved = book.trackers.find((t) => t.id === params.id);
    if (!saved) return missing();
    const bad = problem(custom, build(saved));
    if (bad) return fail(422, 'invalid_input', bad);
    saved.custom = custom;
    save(user.id, book);
    return HttpResponse.json({ tracker: build(saved) });
  }),

  http.delete('/api/trackers/:id', async ({ params }) => {
    const user = await currentAccount();
    if (!user) return signedOut();
    await delay(300);
    const book = load(user);
    const gone = book.trackers.find((t) => t.id === params.id);
    if (!gone) return missing();
    book.startPoints += gone.logs.length * POINTS; // points already earned are kept
    book.trackers = book.trackers.filter((t) => t !== gone);
    save(user.id, book);
    return new HttpResponse(null, { status: 204 });
  }),

  http.get('/api/me/rewards', async () => {
    const user = await currentAccount();
    if (!user) return signedOut();
    const book = load(user);
    if (award(book).length) save(user.id, book); // for example a fifth tracker
    return HttpResponse.json(rewards(book));
  }),

  http.get('/api/me/recap', async ({ request }) => {
    const user = await currentAccount();
    if (!user) return signedOut();
    await delay(250);
    const book = load(user), trackers = book.trackers.map(build);
    const week = pickWeek(trackers, new URL(request.url).searchParams.get('week'));
    return week === null ? missing() : HttpResponse.json(recapOf(trackers, week, promisedIn(book, week)));
  }),

  http.get('/api/crew', async () => {
    const user = await currentAccount();
    if (!user) return signedOut();
    await delay(150);
    const book = load(user);
    if (book.crewSeen?.day !== localDay()) { book.crewSeen = { day: localDay(), at: Date.now() }; save(user.id, book); }
    return crewReply(user, book);
  }),

  http.post('/api/crew/gift', async ({ request }) => {
    const m = await withMate(request);
    if (m.bad) return m.bad;
    if (spareDay(m.flight, m.you) < 0) return fail(409, 'no_spare_day', 'You need a day past your own promise first.');
    if (giftFrom(m.flight, m.you)) return fail(409, 'already_given', 'You’ve already given a day this week.');
    if (countFor(m.flight, m.mate) > m.mate.days.filter(Boolean).length) return fail(409, 'not_needed', 'Someone already gave them a day this week.');
    m.book.gift = { week: monday(0), to: m.mate.memberId, day: TODAY % 7 };
    save(m.user.id, m.book);
    return crewReply(m.user, m.book);
  }),

  http.delete('/api/crew/gift', async () => {
    const user = await currentAccount();
    if (!user) return signedOut();
    await delay(200);
    const book = load(user);
    if (crewFor(user, book).flight.launchedOn !== null) return fail(409, 'already_launched', 'The rocket has launched, so that day is spent.');
    delete book.gift;
    save(user.id, book);
    return crewReply(user, book);
  }),

  http.post('/api/crew/nudges', async ({ request }) => {
    const m = await withMate(request);
    if (m.bad) return m.bad;
    if (loggedToday(m.mate)) return fail(409, 'not_needed', 'They’ve already logged today.');
    // Once a day per person. Nudging again changes nothing.
    const week = (m.book.nudges ?? []).filter((n) => n.day >= monday(0));
    if (!week.some((n) => n.to === m.mate.memberId && n.day === localDay())) week.push({ day: localDay(), to: m.mate.memberId, at: Date.now() });
    m.book.nudges = week;
    save(m.user.id, m.book);
    return crewReply(m.user, m.book);
  }),

  http.put('/api/me/promise', async ({ request }) => {
    const user = await currentAccount();
    if (!user) return signedOut();
    const { days } = (await request.json()) as { days: number | null };
    await delay(200);
    if (days !== null && !(Number.isInteger(days) && days >= 1 && days <= 7)) return fail(422, 'invalid_input', 'Pick between 1 and 7 days.');
    const book = load(user), from = monday(0);
    // It counts from this week. Earlier weeks keep the promise they had.
    book.promises = [...(book.promises ?? []).filter((p) => p.from !== from), { from, days }];
    save(user.id, book);
    return HttpResponse.json(rewards(book));
  }),

  http.post('/api/packs/:pack', async ({ params }) => {
    const user = await currentAccount();
    if (!user) return signedOut();
    const pack = PACKS[params.pack as PackId];
    if (!pack) return missing();
    await delay(300);
    const book = load(user);
    // Skip any the user already has, so choosing twice is harmless.
    for (const t of pack.trackers) if (!book.trackers.some((s) => s.template === t.id)) book.trackers.push(make(t.id as CatalogId, false));
    save(user.id, book);
    return HttpResponse.json({ trackers: book.trackers.map(build) }, { status: 201 });
  }),

  http.post('/api/trackers/:id/logs', async ({ params, request }) => {
    const user = await currentAccount();
    if (!user) return signedOut();
    const { id, value } = (await request.json()) as { id: string; value: number };
    await delay(150);
    const book = load(user);
    const saved = book.trackers.find((t) => t.id === params.id);
    if (!saved) return missing();
    const before = build(saved);
    const levelBefore = levelOf(pointsOf(book));
    const keptAlready = kept(book), upAlready = crewFor(user, book).flight.launchedOn !== null;
    let badges: string[] = [];
    if (!saved.logs.some((l) => l.id === id)) {
      const max = before.type === 'rating' ? 5 : oncePerDay(before) ? 1 : 1_000_000_000;
      if (typeof id !== 'string' || !Number.isInteger(value) || value < 1 || value > max) return fail(422, 'invalid_input', 'That amount doesn’t look right.');
      if (oncePerDay(before) && before.todayLogs.length) return fail(409, 'already_logged', `${before.name} is already done for today.`);
      saved.logs.push({ id, value, at: new Date().toISOString(), day: localDay() });
      badges = award(book, id);
      save(user.id, book);
    }
    const tracker = build(saved), after = rewards(book);
    return HttpResponse.json({
      tracker, rewards: after,
      earned: {
        points: POINTS, badges, promiseKept: !keptAlready && kept(book), crewLaunched: !upAlready && crewFor(user, book).flight.launchedOn !== null, levelUp: after.level > levelBefore,
        goalReached: tracker.direction === 'up' && before.progress < 1 && tracker.progress >= 1,
        overLimit: tracker.direction === 'down' && before.progress >= 1 && tracker.progress < 1,
      },
    }, { status: 201 });
  }),

  http.delete('/api/trackers/:id/logs/:log', async ({ params }) => {
    const user = await currentAccount();
    if (!user) return signedOut();
    await delay(150);
    const book = load(user);
    const saved = book.trackers.find((t) => t.id === params.id);
    if (!saved) return missing();
    saved.logs = saved.logs.filter((l) => l.id !== params.log);
    for (const [id, b] of Object.entries(book.badges ?? {})) if (b.logId === params.log) delete book.badges![id];
    save(user.id, book);
    return HttpResponse.json({ tracker: build(saved), rewards: rewards(book) });
  }),
];

import type { ApiTracker } from '../api/trackers';
import type { Recap, RecapCard, RecapRow } from '../api/recap';
import { TODAY, WEEKS, averageOf, localDay, streaksOf, toLabel, type DemoTracker } from '../lib/trackers';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const weekday = TODAY % 7; // history starts on a Monday
const sum = (v: number[]) => v.reduce((a, b) => a + b, 0);
export const monday = (weeksAgo: number) => localDay(-weekday - weeksAgo * 7);
const compact = (n: number) => new Intl.NumberFormat('en-GB', { notation: 'compact', maximumFractionDigits: 1 }).format(n).toUpperCase();
const s = (n: number, one: string, many = `${one}s`) => `${n.toLocaleString('en-GB')} ${n === 1 ? one : many}`;

/** Which week to show. Returns null when there is no recap for that Monday. */
export function pickWeek(trackers: ApiTracker[], asked: string | null) {
  const lit = (w: number) => trackers.some((t) => t.history.slice(TODAY - weekday - w * 7, TODAY - weekday - w * 7 + 7).some(Boolean));
  if (asked === null) return lit(1) ? 1 : 0;
  // Two weeks are held back: one so there is always a week to compare with, one because weeks count from 0.
  for (let w = 0; w <= WEEKS - 2; w++) if (monday(w) === asked) return w;
  return null;
}

export function recapOf(trackers: ApiTracker[], w: number, promised: number | null): Recap {
  const from = TODAY - weekday - w * 7, isOver = w > 0, elapsed = isOver ? 7 : weekday + 1;
  const data = trackers.map((t) => {
    const days = t.history.slice(from, from + elapsed), before = t.history.slice(from - 7, from);
    const run = streaksOf(t.history, from + elapsed - 1, isOver).current;
    // Compare like with like: a half-finished week against the same days of the week before.
    return { t, days, before, total: sum(days), totalBefore: sum(before.slice(0, elapsed)), run, lit: days.filter(Boolean).length };
  });
  type Item = (typeof data)[number];

  const pad = (values: number[]) => Array.from({ length: 7 }, (_, i) => values[i] ?? null);
  const count = (key: 'days' | 'before', n: number) => Array.from({ length: n }, (_, d) => data.filter((x) => x[key][d]).length);
  const squares = count('days', elapsed), squaresBefore = count('before', 7);

  const rows: RecapRow[] = data.map(({ t, days, total, lit }) => {
    const top = t.type === 'rating' ? 5 : Math.max(...days, 1);
    return {
      trackerId: t.id, name: t.name, color: t.color, icon: t.icon, isPrivate: t.isPrivate, days: pad(days.map((v) => v / top)),
      summary: !lit ? 'Quiet' : t.type === 'money' || t.type === 'number' ? toLabel(t as unknown as DemoTracker, total).trim() : t.type === 'rating' ? `${averageOf(days).toFixed(1)} average` : s(lit, 'day'),
    };
  });

  const cards: RecapCard[] = [], used = new Set<string>();
  const add = (id: string, items: Item[], big: string, title: string, text: string, color = items[0].t.color) => {
    items.forEach((x) => used.add(x.t.id));
    cards.push({ id, big, title, text, color, canShare: items.every((x) => !x.t.isPrivate) });
  };
  const than = (x: Item) => {
    const gap = x.total - x.totalBefore, label = toLabel(x.t as unknown as DemoTracker, Math.abs(gap)).trim();
    return !x.totalBefore ? 'Up from nothing the week before.' : gap === 0 ? 'Exactly the same as the week before. Spooky.' : `${label} ${gap > 0 ? 'more' : 'less'} than the week before.`;
  };
  const active = data.filter((x) => x.lit);
  const free = (test: (x: Item) => boolean) => active.find((x) => !used.has(x.t.id) && test(x));
  const total = sum(squares);

  if (total) {
    const coffee = free((x) => x.t.icon === 'coffee' && x.t.type === 'number'), calls = free((x) => x.t.icon === 'phone' && x.t.type === 'number');
    if (coffee && calls) add('coffee', [coffee, calls], compact(coffee.total), coffee.t.name, `And ${calls.total.toLocaleString('en-GB')} for ${calls.t.name}. We’re not saying they’re linked. We’re just putting them on the same card.`);

    const best = squares.indexOf(Math.max(...squares)), quiet = squares.lastIndexOf(Math.min(...squares));
    if (total > 2 && squares[best] > squares[quiet]) {
      add('best-day', active, String(squares[best]), `${squares[best] === 1 ? 'square' : 'squares'} on ${DAYS[best]}`, `${DAYS[best]} put in the work. ${DAYS[quiet]} ${squares[quiet] ? 'did its best' : isOver || quiet < elapsed - 1 ? 'sent its apologies' : 'isn’t over yet'}.`, '#4dff6a');
      active.forEach((x) => { if (x !== coffee && x !== calls) used.delete(x.t.id); });
    }

    const [streak] = active.filter((x) => x.run >= 2 && x.t.direction === 'up' && !used.has(x.t.id)).sort((a, b) => b.run - a.run);
    if (streak) add('streak', [streak], String(streak.run), `day streak: ${streak.t.name}`, streak.t.icon === 'run' ? 'Your trainers have asked for a word.' : streak.t.icon === 'plant' ? 'The plant would like to thank you personally.' : `Number ${streak.run + 1} is yours to lose.`);

    const earned = free((x) => x.t.type === 'money' && x.t.direction === 'up');
    if (earned) {
      const hourly = Math.round(earned.total / 100 / (elapsed * 24));
      if (hourly >= 1) add('hourly', [earned], compact(hourly), `cedis an hour: ${earned.t.name}`, 'Counting every hour, asleep ones included. Nice work, sleeping you.');
      else add('money', [earned], compact(Math.round(earned.total / 100)), `cedis: ${earned.t.name}`, than(earned));
    }

    const date = data.find((x) => x.t.type === 'countdown');
    if (date?.t.type === 'countdown') {
      const left = date.t.daysLeft + (isOver ? weekday + 1 + (w - 1) * 7 : 0), weekends = Math.floor(left / 7);
      if (date.t.daysLeft > 0 && !used.has(date.t.id)) add('countdown', [date], compact(left), `${left === 1 ? 'day' : 'days'} left: ${date.t.name}`, weekends ? `${isOver ? 'As the week ended. ' : ''}That’s about ${s(weekends, 'weekend')}, if you’re counting. We are.` : 'No more weekends to hide behind.');
    }

    // Whatever is left gets a line of its own until there are six cards.
    for (let x: Item | undefined; cards.length < 6 && (x = free(() => true));) {
      const { t } = x;
      if (t.type === 'rating') add(t.id, [x], averageOf(x.days).toFixed(1), `out of 5: ${t.name}`, x.lit === elapsed ? 'Rated every day. Very thorough.' : `Rated on ${s(x.lit, 'day')}. The ${elapsed - x.lit === 1 ? 'other one' : 'others'} declined to comment.`);
      else if (t.type === 'money' || t.type === 'number') {
        add(t.id, [x], compact(t.type === 'money' ? Math.round(x.total / 100) : x.total), t.type === 'money' ? `cedis: ${t.name}` : t.name,
          t.icon === 'idea' ? 'Statistically, one of them is secretly brilliant.' : t.icon === 'water' && x.total >= 4 ? `Roughly ${s(Math.round(x.total / 4), 'litre')}, if your glass is a normal glass.` : than(x));
      } else add(t.id, [x], String(x.lit), `${x.lit === 1 ? 'day' : 'days'} of ${t.name}`, x.lit === elapsed ? 'Every single day. Show-off.' : `Out of ${elapsed}. ${s(elapsed - x.lit, 'square')} left dark, for contrast.`);
    }
  }

  const earlier = trackers.some((t) => t.history.slice(0, from).some(Boolean));
  return {
    start: monday(w), end: localDay(-weekday - w * 7 + 6), isOver,
    previous: earlier && w < WEEKS - 2 ? monday(w + 1) : null, next: w > 0 ? monday(w - 1) : null,
    squares: pad(squares), squaresBefore, trackers: rows, cards,
    promise: promised ? { days: promised, done: squares.filter(Boolean).length } : null,
  };
}

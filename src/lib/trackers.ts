import type { Icon } from '@phosphor-icons/react';
import {
  BarbellIcon, BookOpenIcon, CoffeeIcon, CurrencyCircleDollarIcon, DropIcon, ForkKnifeIcon,
  HandPalmIcon, LightbulbIcon, MoonIcon, PersonSimpleRunIcon, PhoneCallIcon, PiggyBankIcon,
  PlantIcon, ReceiptIcon, RocketLaunchIcon, WrenchIcon,
} from '@phosphor-icons/react';

/* ---------- The shared data format (agree this with the backend) ---------- */

interface TrackerBase {
  id: string;
  name: string;
  /** Lower-is-better trackers (spending, coffee) use "down": target is then a limit. */
  direction: 'up' | 'down';
  isPrivate: boolean;
}
export type Tracker = TrackerBase &
  (
    | { type: 'number'; unit: string; target: number }
    /** Amounts are whole pesewas, never decimals. */
    | { type: 'money'; currency: 'GHS'; target: number }
    | { type: 'yesno' }
    | { type: 'streak'; target: number }
    | { type: 'rating'; scale: 5 }
    /** `date` is YYYY-MM-DD. */
    | { type: 'countdown'; date: string; daysLeft: number }
  );

/* ---------- Demo data for the landing page ---------- */

export type DemoTracker = Tracker & {
  color: string;
  icon: Icon;
  /** Amount one tap records. */
  step: number;
  /** One value per day, Monday first, 28 whole weeks. null means the day has not happened yet. */
  days: (number | null)[];
  tapsToday: number;
};

export const WEEKS = 28;
const weekday = (new Date().getDay() + 6) % 7;
export const TODAY = (WEEKS - 1) * 7 + weekday;

/** Local calendar date as YYYY-MM-DD, never UTC, so a late-night log counts for the right day. */
export function localDay(offset = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function rng(seed: string) {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => {
    h = (h + 0x6d2b79f5) | 0;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Spreads `start` over the latest 28 days in whole steps, then invents earlier months around it. */
function spread(id: string, start: number, step: number) {
  const rand = rng(id);
  const days: (number | null)[] = Array.from({ length: WEEKS * 7 }, (_, i) => (i > TODAY ? null : 0));
  for (let back = 0; back < WEEKS / 4; back++) {
    const latest = back === 0;
    const to = TODAY - back * 28 + (latest ? 0 : 1); // today stays empty, ready for the first tap
    const from = Math.max(0, TODAY - back * 28 - 27);
    const units = Math.round((start / step) * (latest ? 1 : 0.5 + rand() * 0.45));
    for (let u = 0; u < units; u++) {
      const recent = latest && rand() < 0.3;
      const lo = recent ? TODAY - 6 : from;
      // Mixing two rolls clusters activity on some days, which looks like real life.
      const day = lo + Math.floor(((rand() + rand() * rand()) / 2) * (to - lo));
      days[day] = (days[day] ?? 0) + step;
    }
  }
  return days;
}

function habit(id: string, streak: number, chance: number, value: () => number = () => 1) {
  const rand = rng(id);
  return Array.from({ length: WEEKS * 7 }, (_, i) => {
    if (i > TODAY) return null;
    // Three quiet days end the streak before it, whatever protection says.
    if (i === TODAY || (i < TODAY - streak && i >= TODAY - streak - 3)) return 0;
    if (i >= TODAY - streak) return value();
    return rand() < chance ? value() : 0;
  });
}
const rated = (id: string) => {
  const r = rng(id + 'v');
  return () => 2 + Math.floor(r() * 4);
};

const base = { direction: 'up', isPrivate: false, tapsToday: 0 } as const;

export const CATALOG = {
  revenue: { ...base, id: 'revenue', name: 'Revenue', type: 'money', currency: 'GHS', isPrivate: true, target: 1000000, step: 20000, color: '#4dff6a', icon: CurrencyCircleDollarIcon, days: spread('revenue', 620000, 20000) },
  calls: { ...base, id: 'calls', name: 'Cold calls', type: 'number', unit: 'calls', target: 80, step: 1, color: '#ff8a3d', icon: PhoneCallIcon, days: spread('calls', 76, 1) },
  run: { ...base, id: 'run', name: 'Morning run', type: 'streak', isPrivate: true, target: 30, step: 1, color: '#ff5470', icon: PersonSimpleRunIcon, days: habit('run', 8, 0.62) },
  insta: { ...base, id: 'insta', name: 'No Instagram', type: 'yesno', step: 1, color: '#38cdf0', icon: HandPalmIcon, days: habit('insta', 3, 0.55) },
  savings: { ...base, id: 'savings', name: 'Savings', type: 'money', currency: 'GHS', isPrivate: true, target: 200000, step: 5000, color: '#38cdf0', icon: PiggyBankIcon, days: spread('savings', 135000, 5000) },
  food: { ...base, id: 'food', name: 'Eating out', type: 'money', currency: 'GHS', direction: 'down', isPrivate: true, target: 60000, step: 2000, color: '#ff8a3d', icon: ForkKnifeIcon, days: spread('food', 46000, 2000) },
  invoices: { ...base, id: 'invoices', name: 'Invoices chased', type: 'number', unit: 'chased', target: 40, step: 1, color: '#a99bff', icon: ReceiptIcon, days: spread('invoices', 31, 1) },
  pages: { ...base, id: 'pages', name: 'Pages read', type: 'number', unit: 'pages', target: 300, step: 5, color: '#a99bff', icon: BookOpenIcon, days: spread('pages', 215, 5) },
  launch: { ...base, id: 'launch', name: 'Launch day', type: 'countdown', date: localDay(21), daysLeft: 21, step: 1, color: '#ffd338', icon: RocketLaunchIcon, days: habit('launch', 5, 0.5) },
  ship: { ...base, id: 'ship', name: 'Ship something', type: 'yesno', step: 1, color: '#4dff6a', icon: WrenchIcon, days: habit('ship', 4, 0.6) },
  water: { ...base, id: 'water', name: 'Drink water', type: 'number', unit: 'glasses', isPrivate: true, target: 160, step: 1, color: '#a99bff', icon: DropIcon, days: spread('water', 118, 1) },
  sleep: { ...base, id: 'sleep', name: 'Sleep quality', type: 'rating', scale: 5, isPrivate: true, step: 4, color: '#38cdf0', icon: MoonIcon, days: habit('sleep', 6, 0.75, rated('sleep')) },
  gym: { ...base, id: 'gym', name: 'Gym', type: 'streak', isPrivate: true, target: 14, step: 1, color: '#ffd338', icon: BarbellIcon, days: habit('gym', 5, 0.5) },
  coffee: { ...base, id: 'coffee', name: 'Coffees', type: 'number', unit: 'cups', direction: 'down', target: 60, step: 1, color: '#ff8a3d', icon: CoffeeIcon, days: spread('coffee', 57, 1) },
  quick: { ...base, id: 'quick', name: '“Quick calls”', type: 'number', unit: 'endured', direction: 'down', target: 30, step: 1, color: '#ff5470', icon: PhoneCallIcon, days: spread('quick', 24, 1) },
  plants: { ...base, id: 'plants', name: 'Plant still alive', type: 'streak', target: 30, step: 1, color: '#4dff6a', icon: PlantIcon, days: habit('plants', 19, 0.8) },
  ideas: { ...base, id: 'ideas', name: 'Terrible ideas', type: 'number', unit: 'ideas', target: 50, step: 1, color: '#ffd338', icon: LightbulbIcon, days: spread('ideas', 41, 1) },
} satisfies Record<string, DemoTracker>;

export type CatalogId = keyof typeof CATALOG;
export type PackId = 'mix' | 'money' | 'goals' | 'health' | 'crazy';
export const PACKS: Record<PackId, { label: string; trackers: DemoTracker[] }> = {
  mix: { label: 'My mix', trackers: [CATALOG.revenue, CATALOG.calls, CATALOG.run, CATALOG.insta] },
  money: { label: 'Money', trackers: [CATALOG.revenue, CATALOG.savings, CATALOG.food, CATALOG.invoices] },
  goals: { label: 'Goals', trackers: [CATALOG.launch, CATALOG.calls, CATALOG.pages, CATALOG.ship] },
  health: { label: 'Health', trackers: [CATALOG.run, CATALOG.water, CATALOG.sleep, CATALOG.gym] },
  crazy: { label: 'Crazy', trackers: [CATALOG.quick, CATALOG.coffee, CATALOG.plants, CATALOG.ideas] },
};

/* ---------- Everything shown is worked out from the daily values ---------- */

export const averageOf = (values: (number | null)[]) => {
  const real = values.filter((v): v is number => !!v);
  return real.length ? real.reduce((a, b) => a + b, 0) / real.length : 0;
};

export const oncePerDay = (t: Tracker) => t.type === 'yesno' || t.type === 'streak' || t.type === 'countdown' || t.type === 'rating';

function aggregate(t: DemoTracker, values: (number | null)[]) {
  const real = values.filter((v): v is number => !!v);
  const sum = real.reduce((a, b) => a + b, 0);
  return t.type === 'rating' ? (real.length ? sum / real.length : 0) : sum;
}

/**
 * Streaks with protection: one missed day in each Monday-to-Sunday week doesn't break a streak.
 * Only logged days are counted, so a covered day keeps the streak alive without adding to it.
 * `last` is the final day to look at. Unless it's over, an empty last day isn't a miss yet.
 */
export function streaksOf(days: (number | null)[], last = TODAY, isOver = false) {
  let current = 0, best = 0, startedAt = -1, usedWeek = -1;
  let covered: number[] = [];
  for (let i = 0; i <= last; i++) {
    const week = Math.floor(i / 7); // days always start on a Monday
    if (days[i]) { if (!current++) startedAt = i; best = Math.max(best, current); }
    else if (i === last && !isOver) break;
    else if (current && usedWeek !== week) { usedWeek = week; covered.push(i); }
    else {
      if (current) for (let d = i - 1; covered[covered.length - 1] === d; d--) covered.pop(); // it didn't help after all
      current = 0;
    }
  }
  return { current, best, startedAt: current ? startedAt : -1, covered, passLeft: usedWeek !== Math.floor(last / 7) };
}
export const streakOf = (days: (number | null)[]) => streaksOf(days).current;

export function currentOf(t: DemoTracker) {
  if (t.type === 'streak' || t.type === 'yesno') return streakOf(t.days);
  if (t.type === 'countdown') return t.daysLeft;
  return aggregate(t, t.days.slice(TODAY - 27, TODAY + 1));
}

/** 0 to 1. A "down" tracker is full marks until it passes its limit. */
export function progressOf(t: DemoTracker, c = currentOf(t)) {
  if (t.type === 'rating') return c / t.scale;
  if (t.type === 'yesno') return Math.min(1, c / 7);
  if (t.type === 'countdown') return Math.min(1, streakOf(t.days) / 7);
  if (t.direction === 'down') return c <= t.target ? 1 : Math.max(0, 1 - (c - t.target) / t.target);
  return Math.min(1, c / t.target);
}

/** Heat level 0 to 4 per day, null for days still to come. */
export function heatOf(t: DemoTracker): (number | null)[] {
  if (t.type === 'streak' || t.type === 'yesno' || t.type === 'countdown') {
    let run = 0;
    return t.days.map((v) => (v === null ? null : v ? Math.min(4, 1 + Math.floor(run++ / 1.5)) : (run = 0)));
  }
  const max = Math.max(...t.days.map((v) => v ?? 0));
  return t.days.map((v) => (v === null ? null : v ? Math.max(1, Math.ceil((v / max) * 4)) : 0));
}

export type Range = 'Days' | 'Weeks' | 'Months';
/** Always seven points, so the curve can morph from one range to another. */
export function seriesOf(t: DemoTracker, range: Range) {
  const size = range === 'Days' ? 1 : range === 'Weeks' ? 7 : 28;
  const end = TODAY + 1;
  return Array.from({ length: 7 }, (_, i) => aggregate(t, t.days.slice(Math.max(0, end - (7 - i) * size), end - (6 - i) * size)));
}

const SINGULAR: Record<string, string> = { calls: 'call', glasses: 'glass', cups: 'cup', pages: 'page', ideas: 'idea' };
const unitFor = (unit: string, v: number) => (v === 1 ? SINGULAR[unit] ?? unit : unit);

/** Pesewas as cedis, with decimals only when they matter: 6,200 or 62.50. */
const cedis = (v: number) => (v / 100).toLocaleString('en-GB', { minimumFractionDigits: v % 100 ? 2 : 0, maximumFractionDigits: 2 });

export function parts(t: DemoTracker, v: number) {
  if (t.type === 'money') return { before: 'GHS', num: cedis(v), after: '' };
  if (t.type === 'rating') return { before: '', num: v.toFixed(1), after: 'of 5' };
  if (t.type === 'number') return { before: '', num: v.toLocaleString('en-GB'), after: unitFor(t.unit, v) };
  return { before: '', num: String(v), after: v === 1 ? 'check-in' : 'check-ins' };
}

export function statusOf(t: DemoTracker, c = currentOf(t)) {
  if (t.type === 'money') {
    return t.direction === 'down' ? `GHS ${cedis(c)}, limit ${cedis(t.target)}` : `GHS ${cedis(c)} of ${cedis(t.target)}`;
  }
  if (t.type === 'number') return t.direction === 'down' ? `${c}, limit ${t.target}` : `${c} of ${t.target}`;
  if (t.type === 'streak') return `${c} of ${t.target} days`;
  if (t.type === 'yesno') return `${c} day streak`;
  if (t.type === 'rating') return c ? `${c.toFixed(1)} average` : 'No ratings yet';
  return `${t.daysLeft} days to go`;
}

export function actionOf(t: DemoTracker) {
  if (t.type === 'money') return `Log GHS ${cedis(t.step)}`;
  if (t.type === 'number') return t.step === 1 ? 'Add one' : `Add ${t.step}`;
  if (t.type === 'rating') return `Rate ${t.step} of 5`;
  return 'Check in';
}

/** One log in words: "GHS 62.50", "3 calls", "4 of 5" or "Checked in". */
export function toLabel(t: DemoTracker, v: number) {
  if (t.type === 'money') return `GHS ${cedis(v)}`;
  if (t.type === 'number') return `${v.toLocaleString('en-GB')} ${unitFor(t.unit, v)}`;
  if (t.type === 'rating') return `${v} of 5`;
  return 'Checked in';
}

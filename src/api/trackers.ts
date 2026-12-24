import {
  BarbellIcon, BookOpenIcon, CoffeeIcon, CurrencyCircleDollarIcon, DropIcon, ForkKnifeIcon, HandPalmIcon, LightbulbIcon,
  MoonIcon, PersonSimpleRunIcon, PhoneCallIcon, PiggyBankIcon, PlantIcon, ReceiptIcon, RocketLaunchIcon, WrenchIcon, type Icon,
} from '@phosphor-icons/react';
import { TODAY, WEEKS, type DemoTracker, type PackId, type Tracker } from '../lib/trackers';
import { api } from './client';

/** Icon names the API may send. The app owns the drawings. */
export const ICONS = {
  money: CurrencyCircleDollarIcon, phone: PhoneCallIcon, run: PersonSimpleRunIcon, hand: HandPalmIcon, savings: PiggyBankIcon,
  food: ForkKnifeIcon, receipt: ReceiptIcon, book: BookOpenIcon, rocket: RocketLaunchIcon, tool: WrenchIcon, water: DropIcon,
  moon: MoonIcon, gym: BarbellIcon, coffee: CoffeeIcon, plant: PlantIcon, idea: LightbulbIcon,
} satisfies Record<string, Icon>;
export type IconName = keyof typeof ICONS;

export const COLORS = [
  { name: 'Green', hex: '#4dff6a' }, { name: 'Blue', hex: '#38cdf0' }, { name: 'Violet', hex: '#a99bff' },
  { name: 'Pink', hex: '#ff5470' }, { name: 'Orange', hex: '#ff8a3d' }, { name: 'Yellow', hex: '#ffd338' },
];

/** What the tracker form sends. `type` can't change after creation. */
export interface TrackerInput {
  type: Tracker['type']; name: string; direction: 'up' | 'down'; isPrivate: boolean; color: string; icon: IconName;
  /** money, number and streak */ target?: number;
  /** money and number */ step?: number;
  /** number */ unit?: string;
  /** countdown, YYYY-MM-DD */ date?: string;
}

/** An existing tracker as form input, for changing one thing about it. */
export const toInput = (t: ApiTracker): TrackerInput => ({
  type: t.type, name: t.name, direction: t.direction, isPrivate: t.isPrivate, color: t.color, icon: t.icon,
  ...('target' in t ? { target: t.target } : {}), ...(t.type === 'money' || t.type === 'number' ? { step: t.step } : {}),
  ...(t.type === 'number' ? { unit: t.unit } : {}), ...(t.type === 'countdown' ? { date: t.date } : {}),
});

export interface Log { id: string; value: number; at: string }

/** A tracker as the API sends it. The server works out current, progress and streak; the app only shows them. */
export type ApiTracker = Tracker & {
  color: string;
  icon: IconName;
  /** What one tap records. */
  step: number;
  current: number;
  /** 0 to 1. */
  progress: number;
  streak: number;
  todayLogs: Log[];
  /** One total per day, oldest first, ending today in the user's timezone. */
  history: number[];
};
export interface Badge { id: string; name: string; text: string; /** null until earned. */ earnedAt: string | null; now: number; target: number }
export interface Rewards {
  points: number; level: number; pointsPerLevel: number;
  /** 0 to 1, how high the rocket is. */
  altitude: number;
  /** One missed day a week is covered, so it doesn't break a streak. Trackers with a limit are left out, since logging those isn't the goal. */
  streaks: {
    trackerId: string; current: number; best: number;
    /** Days ago that the current streak began, or null without one. */
    began: number | null;
    /** Days ago, within the last 14, that protection covered. */
    covered: number[];
    /** Whether this week's one miss is still unused. */
    passLeft: boolean;
  }[];
  promise: {
    /** First names of crewmates who nudged you today. Empty once you log something. */
    nudgedBy: string[];
    /** Days a week they promised to log something, 1 to 7, or null without a promise. */
    days: number | null;
    /** Monday first: logged or not, null for days to come. */
    week: (boolean | null)[];
    done: number;
    /** Weeks kept in a row. This week counts once it is kept. */
    weeks: number;
  };
  badges: Badge[];
}
export interface Earned { points: number; levelUp: boolean; goalReached: boolean; overLimit: boolean; /** True on the log that met the weekly promise. */ promiseKept: boolean; /** True on the log that filled the crew's rocket. */ crewLaunched: boolean; /** Names of badges this log unlocked. */ badges: string[] }

export const trackerApi = {
  list: () => api<{ trackers: ApiTracker[] }>('GET', '/trackers'),
  rewards: () => api<Rewards>('GET', '/me/rewards'),
  create: (input: TrackerInput) => api<{ tracker: ApiTracker }>('POST', '/trackers', input),
  update: (id: string, input: TrackerInput) => api<{ tracker: ApiTracker }>('PATCH', `/trackers/${id}`, input),
  remove: (id: string) => api<void>('DELETE', `/trackers/${id}`),
  setPromise: (days: number | null) => api<Rewards>('PUT', '/me/promise', { days }),
  startPack: (pack: PackId) => api<{ trackers: ApiTracker[] }>('POST', `/packs/${pack}`),
  /** The app picks the log id, so a retried request can never count twice. */
  log: (trackerId: string, log: { id: string; value: number }) =>
    api<{ tracker: ApiTracker; rewards: Rewards; earned: Earned }>('POST', `/trackers/${trackerId}/logs`, { ...log, timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone }),
  removeLog: (trackerId: string, logId: string) => api<{ tracker: ApiTracker; rewards: Rewards }>('DELETE', `/trackers/${trackerId}/logs/${logId}`),
};

/** Shapes an API tracker for the cards, grids and graph. */
export function toView(t: ApiTracker): DemoTracker {
  const from = t.history.length - 1 - TODAY;
  const days = Array.from({ length: WEEKS * 7 }, (_, i) => (i > TODAY ? null : t.history[from + i] ?? 0));
  return { ...t, icon: ICONS[t.icon] ?? RocketLaunchIcon, days, tapsToday: t.todayLogs.length };
}

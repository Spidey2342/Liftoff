import { queryOptions, keepPreviousData } from '@tanstack/react-query';
import { api } from './client';
import type { IconName } from './trackers';

export interface RecapRow {
  trackerId: string; name: string; color: string; icon: IconName; isPrivate: boolean;
  /** Monday to Sunday, 0 to 1 for how bright the square is. null means the day hasn't happened yet. */
  days: (number | null)[];
  /** The week in a few words: "19 calls", "GHS 1,200", "4.1 average". */
  summary: string;
}
export interface RecapCard {
  id: string; /** Drawn in pixels: digits, capitals and full stops only. */ big: string; title: string; text: string; color: string;
  /** True only when no private tracker went into it. */
  canShare: boolean;
}
export interface Recap {
  /** Monday and Sunday, YYYY-MM-DD. */
  start: string; end: string; isOver: boolean;
  /** Mondays of the neighbouring recaps, or null if there isn't one. */
  previous: string | null; next: string | null;
  /** Squares lit per day (trackers logged that day), Monday first. null for days to come. */
  squares: (number | null)[];
  squaresBefore: number[];
  /** The weekly promise in force that week, and how many days were logged. */
  promise: { days: number; done: number } | null;
  trackers: RecapRow[];
  cards: RecapCard[];
}

/** Without a week, the server picks: last week if anything was logged, otherwise this week so far. */
export const recapQuery = (week: string | null) => queryOptions({
  queryKey: ['recap', week ?? 'latest'],
  queryFn: () => api<Recap>('GET', `/me/recap${week ? `?week=${encodeURIComponent(week)}` : ''}`),
  placeholderData: keepPreviousData,
});

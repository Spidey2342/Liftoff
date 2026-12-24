import { queryOptions } from '@tanstack/react-query';
import { api } from './client';

export interface FlightRow {
  memberId: string; name: string; color: string; isYou: boolean;
  /** Days they promised that week, or null without a promise. Then they add no fuel and the rocket doesn't wait for them. */
  promise: number | null;
  /** Monday first: logged anything or not, null for days to come. Never says what was logged. */
  days: (boolean | null)[];
}
/** An extra day someone gave to a crewmate who was behind. `day` is when they gave it, 0 for Monday. */
export interface Gift { from: string; to: string; day: number }
/** One week of the shared rocket. */
export interface Flight {
  number: number;
  /** Monday and Sunday, YYYY-MM-DD. */
  start: string; end: string;
  /** Everyone's promises added up. */
  needed: number;
  /** Days logged so far, counting nobody past their own promise, plus the days given to crewmates. */
  fuel: number;
  /** The day it filled up, 0 for Monday to 6 for Sunday, or null. */
  launchedOn: number | null;
  rows: FlightRow[];
  /** Only the ones in use. If the crewmate catches up alone, the day goes back to whoever gave it. */
  gifts: Gift[];
}
export interface Crew {
  id: string; name: string;
  /** Launches in a row. This week counts once it has launched. */
  launches: number;
  flight: Flight;
  previous: Flight | null;
  /** Member ids you already nudged today. */
  nudged: string[];
}
type Reply = Promise<{ crew: Crew }>;
export const crewApi = {
  give: (to: string): Reply => api('POST', '/crew/gift', { to }),
  takeBack: (): Reply => api('DELETE', '/crew/gift'),
  nudge: (to: string): Reply => api('POST', '/crew/nudges', { to }),
};

/** Asks again now and then, so crewmates' squares arrive while you watch. */
export const crewQuery = queryOptions({
  queryKey: ['crew'], queryFn: async () => (await api<{ crew: Crew | null }>('GET', '/crew')).crew,
  refetchInterval: 5000, staleTime: 0,
});

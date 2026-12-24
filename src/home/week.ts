import type { ApiTracker } from '../api/trackers';
import { TODAY, localDay } from '../lib/trackers';

const date = (day: string, o: Intl.DateTimeFormatOptions) => new Date(`${day}T12:00Z`).toLocaleDateString('en-GB', { ...o, timeZone: 'UTC' });
/** "14 to 20 Dec", or "30 Nov to 6 Dec" across months. */
export const weekLabel = (start: string, end: string) =>
  `${date(start, start.slice(0, 7) === end.slice(0, 7) ? { day: 'numeric' } : { day: 'numeric', month: 'short' })} to ${date(end, { day: 'numeric', month: 'short' })}`;

const key = (userId: string) => `recap-seen:${userId}`;
/** Remembers the newest finished week opened on this device, so Home stops announcing it. */
export function markRecapSeen(userId: string, start: string) {
  if (start > (localStorage.getItem(key(userId)) ?? '')) localStorage.setItem(key(userId), start);
}
export const forgetRecap = (userId: string) => localStorage.removeItem(key(userId));
/** Last week's dates if it has something in it and hasn't been opened yet. */
export function freshRecap(userId: string, trackers: ApiTracker[]) {
  const day = TODAY % 7, start = localDay(-day - 7);
  const lit = trackers.some((t) => t.history.slice(-day - 8, -day - 1).some(Boolean));
  return lit && start > (localStorage.getItem(key(userId)) ?? '') ? weekLabel(start, localDay(-day - 1)) : null;
}

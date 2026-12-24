export interface Stats { logs: number; bestStreak: number; goalsHit: number; loggedToday: number; trackers: number; level: number; early: boolean; late: boolean }
interface Rule { id: string; name: string; text: string; target: number; now: (s: Stats) => number }

/** The badge rules. These belong to the backend, so the app only ever receives the results. */
export const BADGES: Rule[] = [
  { id: 'first-spark', name: 'First spark', text: 'Log something for the first time.', target: 1, now: (s) => s.logs },
  { id: 'warming-up', name: 'Warming up', text: 'Log 10 times.', target: 10, now: (s) => s.logs },
  { id: 'centurion', name: 'Centurion', text: 'Log 100 times.', target: 100, now: (s) => s.logs },
  { id: 'hat-trick', name: 'Hat-trick', text: 'Keep any streak for 3 days.', target: 3, now: (s) => s.bestStreak },
  { id: 'full-week', name: 'Full week', text: 'Keep any streak for 7 days.', target: 7, now: (s) => s.bestStreak },
  { id: 'unbreakable', name: 'Unbreakable', text: 'Keep any streak for 30 days.', target: 30, now: (s) => s.bestStreak },
  { id: 'bullseye', name: 'Bullseye', text: 'Hit a goal.', target: 1, now: (s) => s.goalsHit },
  { id: 'clean-sweep', name: 'Clean sweep', text: 'Log every tracker in one day, with at least three.', target: 1, now: (s) => (s.trackers >= 3 && s.loggedToday === s.trackers ? 1 : 0) },
  { id: 'high-flyer', name: 'High flyer', text: 'Reach level 5.', target: 5, now: (s) => s.level },
  { id: 'collector', name: 'Collector', text: 'Have 5 trackers at once.', target: 5, now: (s) => s.trackers },
  { id: 'early-bird', name: 'Early bird', text: 'Log something between 4 and 7 in the morning.', target: 1, now: (s) => +s.early },
  { id: 'night-owl', name: 'Night owl', text: 'Log something after 11 at night.', target: 1, now: (s) => +s.late },
];

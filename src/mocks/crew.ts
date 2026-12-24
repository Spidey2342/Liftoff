import type { Crew, Flight, FlightRow } from '../api/crew';
import { TODAY, localDay } from '../lib/trackers';
import { monday } from './recap';

/** Invented crewmates. The real backend replaces this whole file. */
const MATES = [
  { id: 'kojo', name: 'Kojo Asante', color: '#38cdf0', promise: 4, now: '1101101', before: '1110100' },
  { id: 'esi', name: 'Esi Boateng', color: '#ff8a3d', promise: 3, now: '1010100', before: '1010010' },
  { id: 'yaw', name: 'Yaw Darko', color: '#a99bff', promise: 6, now: '1111110', before: '1101111' },
];
const FIRST_FLIGHT = 6; // weeks ago
const MISSED = 4; // the crew stayed on the pad that week

export interface You { id: string; name: string; /** Your promise and your logged days, by weeks ago. */ week: (w: number) => { promise: number | null; days: (boolean | null)[] } }

/** The rule the backend needs: a flight launches on the first day that everyone has kept their own promise. */
export function toFlight(number: number, start: string, end: string, rows: FlightRow[]): Flight {
  const fuelBy = (day: number) => rows.reduce((n, r) => n + Math.min(r.promise ?? 0, r.days.slice(0, day + 1).filter(Boolean).length), 0);
  const needed = rows.reduce((n, r) => n + (r.promise ?? 0), 0);
  const day = [0, 1, 2, 3, 4, 5, 6].find((d) => needed > 0 && fuelBy(d) >= needed);
  return { number, start, end, needed, fuel: fuelBy(6), launchedOn: day ?? null, rows };
}

/** `lastIsIn`: whether today's last crewmate has logged yet. They arrive a few seconds after you look. */
export function crewOf(you: You, lastIsIn: boolean): Crew {
  const weekday = TODAY % 7;
  const flight = (w: number) => {
    const mine = you.week(w);
    const late = w ? undefined : MATES.filter((m) => m.now[weekday] === '1').pop();
    const mates = MATES.map((m): FlightRow => ({
      memberId: m.id, name: m.name, color: m.color, isYou: false, promise: m.promise,
      days: [...(w ? m.before : m.now)].map((c, d) => (!w && d > weekday ? null : c === '1' && !(d === weekday && m === late && !lastIsIn))),
    }));
    // You're in this week's crew either way, and in earlier flights only if you had promised something.
    const me: FlightRow[] = !w || mine.promise ? [{ memberId: you.id, name: you.name, color: '#4dff6a', isYou: true, ...mine }] : [];
    return toFlight(FIRST_FLIGHT - w + 1, monday(w), localDay(-weekday - w * 7 + 6), [...me, ...mates]);
  };
  const now = flight(0);
  let launches = now.launchedOn === null ? 0 : 1;
  for (let w = 1; w <= FIRST_FLIGHT && w !== MISSED && flight(w).launchedOn !== null; w++) launches++;
  return { id: 'demo-crew', name: 'Night Shift', launches, flight: now, previous: flight(1) };
}

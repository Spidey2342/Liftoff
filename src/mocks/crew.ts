import type { Crew, Flight, FlightRow, Gift } from '../api/crew';
import { TODAY, localDay } from '../lib/trackers';
import { monday } from './recap';

/** Invented crewmates. The one that `answers` logs a few seconds after a nudge. The real backend replaces this whole file. */
const MATES = [
  { id: 'kojo', name: 'Kojo Asante', color: '#38cdf0', promise: 4, now: '1101101', before: '1110100' },
  { id: 'esi', name: 'Esi Boateng', color: '#ff8a3d', promise: 3, now: '1010100', before: '1010010', answers: true },
  { id: 'yaw', name: 'Yaw Darko', color: '#a99bff', promise: 6, now: '1111110', before: '1101111' },
];
const FIRST_FLIGHT = 6; // weeks ago
const HELPER = 'kojo'; // has an extra day on Sunday, and gives it to you if you're behind
const MISSED = 4; // the crew stayed on the pad that week

export interface You { id: string; name: string; /** Your promise and your logged days, by weeks ago. */ week: (w: number) => { promise: number | null; days: (boolean | null)[] } }

/**
 * The rule the backend needs: a flight launches on the first day that every promise is filled, by people's own days plus given ones.
 * A gift counts while the giver is past their own promise and the receiver is still short. Otherwise it goes back.
 * Once the rocket is up, a gift that helped it launch has `landed` and stays, even if the receiver logs later.
 */
export function toFlight(number: number, start: string, end: string, rows: FlightRow[], given: (Gift & { landed?: boolean })[] = []): Flight {
  const doneBy = (r: FlightRow, day: number) => r.days.slice(0, day + 1).filter(Boolean).length;
  const inUse = (day: number) => given.filter((g) => {
    const from = rows.find((r) => r.memberId === g.from), to = rows.find((r) => r.memberId === g.to);
    return g.day <= day && !!from?.promise && !!to?.promise && doneBy(from, day) > from.promise && (!!g.landed || doneBy(to, day) < to.promise);
  });
  const fuelBy = (day: number) => { const gifts = inUse(day); return rows.reduce((n, r) => n + Math.min(r.promise ?? 0, doneBy(r, day) + (gifts.some((g) => g.to === r.memberId) ? 1 : 0)), 0); };
  const needed = rows.reduce((n, r) => n + (r.promise ?? 0), 0);
  const day = [0, 1, 2, 3, 4, 5, 6].find((d) => needed > 0 && fuelBy(d) >= needed);
  return { number, start, end, needed, fuel: fuelBy(6), launchedOn: day ?? null, rows, gifts: inUse(6).map(({ from, to, day }) => ({ from, to, day })) };
}

export interface Extras {
  /** Whether today's last crewmate has logged yet. They arrive a few seconds after you look. */
  lastIsIn: boolean;
  /** The extra day you gave this week. */
  gift?: { to: string; day: number };
  /** Who gave a day that helped this week's rocket launch. */
  landed: string[];
  /** Your nudges this week. */
  nudges: { to: string; weekday: number; answered: boolean }[];
}
export function crewOf(you: You, { lastIsIn, gift, landed, nudges }: Extras): Crew {
  const weekday = TODAY % 7;
  const flight = (w: number) => {
    const mine = you.week(w);
    const late = w ? undefined : MATES.filter((m) => m.now[weekday] === '1').pop();
    const mates = MATES.map((m): FlightRow => ({
      memberId: m.id, name: m.name, color: m.color, isYou: false, promise: m.promise,
      days: [...(w ? m.before : m.now)].map((c, d) => (!w && d > weekday ? null : (c === '1' && !(d === weekday && m === late && !lastIsIn)) || (!w && !!m.answers && nudges.some((n) => n.to === m.id && n.weekday === d && n.answered)))),
    }));
    // You're in this week's crew either way, and in earlier flights only if you had promised something.
    const me: FlightRow[] = !w || mine.promise ? [{ memberId: you.id, name: you.name, color: '#4dff6a', isYou: true, ...mine }] : [];
    const given = w ? [] : [...(gift ? [{ from: you.id, ...gift }] : []), ...(weekday === 6 && lastIsIn ? [{ from: HELPER, to: you.id, day: 6 }] : [])].map((g) => ({ ...g, landed: landed.includes(g.from) }));
    return toFlight(FIRST_FLIGHT - w + 1, monday(w), localDay(-weekday - w * 7 + 6), [...me, ...mates], given);
  };
  const now = flight(0);
  let launches = now.launchedOn === null ? 0 : 1;
  for (let w = 1; w <= FIRST_FLIGHT && w !== MISSED && flight(w).launchedOn !== null; w++) launches++;
  return { id: 'demo-crew', name: 'Night Shift', launches, flight: now, previous: flight(1), nudged: nudges.filter((n) => n.weekday === weekday).map((n) => n.to) };
}

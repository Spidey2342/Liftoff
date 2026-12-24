import type { Flight, FlightRow } from '../api/crew';
import { fade } from '../lib/color';

export const firstName = (r: FlightRow) => (r.isYou ? 'You' : r.name.split(' ')[0]);
export const doneBy = (r: FlightRow) => r.days.filter(Boolean).length;
export const leftFor = (r: FlightRow) => Math.max(0, (r.promise ?? 0) - doneBy(r));
/** Which of someone's logged days went into the rocket. The rest are extra. */
export const isFuel = (r: FlightRow, day: number) => !!r.days[day] && r.days.slice(0, day + 1).filter(Boolean).length <= (r.promise ?? 0);
/** Everyone whose promise is in the rocket. */
export const aboard = (f: Flight) => f.rows.filter((r) => r.promise);

export interface Cell { memberId: string; color: string }
/** The rocket's squares from the bottom up, in the order the days were logged. null is still empty. */
export function cellsOf(f: Flight): (Cell | null)[] {
  const filled: Cell[] = [0, 1, 2, 3, 4, 5, 6].flatMap((d) => f.rows.filter((r) => isFuel(r, d)).map((r) => ({ memberId: r.memberId, color: r.color })));
  return Array.from({ length: f.needed }, (_, i) => filled[i] ?? null);
}
/** False once someone has fewer days left than they still need. */
export function canLaunch(f: Flight) {
  return f.rows.every((r) => {
    const today = r.days.filter((d) => d !== null).length - 1;
    return leftFor(r) <= 6 - today + (r.days[today] ? 0 : 1);
  });
}

/** The rocket's outline for any number of squares, shared by the page and the picture. */
export function shapeOf(count: number) {
  const cols = count <= 6 ? 2 : count <= 21 ? 3 : 4, rows = Math.max(2, Math.ceil(count / cols));
  const step = 23, pad = 8, size = 20, w = cols * step - 3 + pad * 2, nose = w * 0.95, body = rows * step - 3 + pad * 2, base = nose + body;
  return {
    w, base, size, window: { x: w / 2, y: nose * 0.66, r: w * 0.15 },
    at: (i: number) => {
      const row = Math.floor(i / cols), inRow = Math.min(cols, count - row * cols);
      return { x: (w - (inRow * step - 3)) / 2 + (i % cols) * step, y: base - pad - size - row * step };
    },
    /** One tongue of flame per colour, longest in the middle. */
    flames: (colors: string[]) => {
      const wide = (w * 0.62) / colors.length;
      return colors.map((color, i) => {
        const tall = 66 - Math.abs(i - (colors.length - 1) / 2) * 15;
        return { color, d: `M${w * 0.19 + i * wide},${base + 15} h${wide} q0,${tall * 0.55} ${-wide / 2},${tall} q${-wide / 2},${-tall * 0.45} ${-wide / 2},${-tall} Z` };
      });
    },
    hull: `M0,${nose} C0,${nose * 0.5} ${w * 0.3},${nose * 0.16} ${w / 2},0 C${w * 0.7},${nose * 0.16} ${w},${nose * 0.5} ${w},${nose} V${base - 8} Q${w},${base} ${w - 8},${base} H8 Q0,${base} 0,${base - 8} Z`,
    fins: `M-3,${base - 62} C-26,${base - 42} -32,${base - 14} -30,${base + 16} L-3,${base - 6} Z M${w + 3},${base - 62} C${w + 26},${base - 42} ${w + 32},${base - 14} ${w + 30},${base + 16} L${w + 3},${base - 6} Z`,
    nozzle: `M${w * 0.24},${base + 3} H${w * 0.76} L${w * 0.84},${base + 15} H${w * 0.16} Z`,
  };
}

/** The crew's colours as one soft glow rising from below. `strength` is 0 to 100 per person. */
export const glow = (people: { color: string; strength: number }[]) =>
  people.map((p, i) => `radial-gradient(${Math.max(34, 90 / people.length)}% 85% at ${((i + 0.5) / people.length) * 100}% 100%, ${fade(p.color, p.strength)}, transparent)`).join(', ') || 'none';

const key = (userId: string) => `launch-seen:${userId}`;
/** Remembers the newest launch watched on this device, so each one plays by itself only once. */
export const launchSeen = (userId: string, start: string) => start <= (localStorage.getItem(key(userId)) ?? '');
export function markLaunchSeen(userId: string, start: string) { if (!launchSeen(userId, start)) localStorage.setItem(key(userId), start); }
export const forgetLaunches = (userId: string) => localStorage.removeItem(key(userId));

import type { ApiTracker } from '../api/trackers';
import { localDay } from './trackers';

/** Quotes a cell, and stops spreadsheet apps from running a name like "=1+1" as a formula. */
const cell = (v: string | number) => {
  const text = typeof v === 'string' && /^[=+\-@\t\r]/.test(v) ? `'${v}` : String(v);
  return `"${text.replace(/"/g, '""')}"`;
};
const unitOf = (t: ApiTracker) => (t.type === 'money' ? 'GHS' : t.type === 'number' ? t.unit : t.type === 'rating' ? 'out of 5' : 'check-in');

/** One line per tracker per day with something logged. */
export function toCsv(trackers: ApiTracker[]) {
  const rows = trackers.flatMap((t) => t.history.flatMap((v, i) => (v ? [[localDay(i - t.history.length + 1), t.name, t.type === 'money' ? v / 100 : v, unitOf(t), t.isPrivate ? 'yes' : 'no']] : [])));
  rows.sort((a, b) => String(a[0]).localeCompare(String(b[0])));
  return `\uFEFF${[['Date', 'Tracker', 'Amount', 'Unit', 'Private'], ...rows].map((r) => r.map(cell).join(',')).join('\r\n')}`;
}

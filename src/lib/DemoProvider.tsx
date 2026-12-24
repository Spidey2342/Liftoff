import { useEffect, useRef, useState, type ReactNode } from 'react';
import confetti from 'canvas-confetti';
import { DemoContext } from './demo';
import { PACKS, TODAY, currentOf, oncePerDay, progressOf, type DemoTracker, type PackId } from './trackers';

const POINTS = 10;
interface Snapshot { trackers: DemoTracker[]; points: number }
interface Notice { id: number; text: string; undo: Snapshot | null }

export type DemoState = ReturnType<typeof useDemoState>;

function useDemoState() {
  const [pack, setPack] = useState<PackId>('mix');
  const [trackers, setTrackers] = useState(PACKS.mix.trackers);
  const [selectedId, select] = useState('revenue');
  const [points, setPoints] = useState(650);
  const [notice, setNotice] = useState<Notice | null>(null);
  const noticeId = useRef(0);

  const selected = trackers.find((t) => t.id === selectedId) ?? trackers[0];
  const altitude = trackers.reduce((sum, t) => sum + progressOf(t), 0) / trackers.length;

  useEffect(() => {
    document.documentElement.style.setProperty('--accent', selected.color);
  }, [selected.color]);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 5000);
    return () => clearTimeout(timer);
  }, [notice]);

  const say = (text: string, undo: Snapshot | null) => setNotice({ id: ++noticeId.current, text, undo });

  function loadPack(id: PackId) {
    setPack(id);
    setTrackers(PACKS[id].trackers);
    select(PACKS[id].trackers[0].id);
    setNotice(null);
  }

  function checkIn(id: string, value: number, from?: DOMRect) {
    const before = trackers.find((t) => t.id === id)!;
    select(id);
    if (oncePerDay(before) && before.tapsToday) return;
    const days = before.days.slice();
    days[TODAY] = (days[TODAY] ?? 0) + value;
    const after: DemoTracker = { ...before, days, tapsToday: before.tapsToday + 1 };
    const next = points + POINTS;
    setTrackers(trackers.map((t) => (t.id === id ? after : t)));
    setPoints(next);

    const reached = after.direction === 'up' && progressOf(before) < 1 && progressOf(after) >= 1;
    const levelled = Math.floor(next / 100) > Math.floor(points / 100);
    const wentOver = after.direction === 'down' && 'target' in after && currentOf(before) <= after.target && currentOf(after) > after.target;
    say(
      reached ? `${after.name}: goal hit` : levelled ? `Level ${Math.floor(next / 100) + 1} reached`
        : wentOver ? `${after.name} is over its limit. The rocket noticed.` : `${after.name} logged, +${POINTS} points`,
      { trackers, points },
    );
    if (reached || levelled) {
      confetti({
        particleCount: 130, spread: 85, startVelocity: 42, scalar: 0.9, shapes: ['square'],
        colors: [after.color, '#ffffff', ...trackers.map((t) => t.color)],
        origin: from ? { x: (from.left + from.width / 2) / innerWidth, y: from.top / innerHeight } : undefined,
        disableForReducedMotion: true,
      });
    }
  }

  function undo() {
    if (!notice?.undo) return;
    setTrackers(notice.undo.trackers);
    setPoints(notice.undo.points);
    say('Undone', null);
  }

  return { pack, loadPack, trackers, selected, select, points, level: Math.floor(points / 100) + 1, altitude, checkIn, notice, undo };
}

export function DemoProvider({ children }: { children: ReactNode }) {
  return <DemoContext.Provider value={useDemoState()}>{children}</DemoContext.Provider>;
}

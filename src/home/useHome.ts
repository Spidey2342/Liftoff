import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import confetti from 'canvas-confetti';
import { ApiError } from '../api/client';
import { crewQuery, type Flight } from '../api/crew';
import { trackerApi, type ApiTracker, type Rewards } from '../api/trackers';
import { oncePerDay } from '../lib/trackers';

type Change = { kind: 'add' | 'remove'; trackerId: string; logId: string; value: number; at: string };
export interface Notice { key: number; text: string; bad?: boolean; undo?: { trackerId: string; logId: string; value: number } }
const TRACKERS = ['trackers'], REWARDS = ['rewards'];
export const rewardsQuery = queryOptions({ queryKey: REWARDS, queryFn: trackerApi.rewards });
export const trackersQuery = queryOptions({ queryKey: TRACKERS, queryFn: async () => (await trackerApi.list()).trackers });

/** What the tracker looks like with a not-yet-confirmed change on top. Does nothing once the server has caught up. */
function preview(t: ApiTracker, c: Change): ApiTracker {
  const has = t.todayLogs.some((l) => l.id === c.logId);
  if (t.id !== c.trackerId || has === (c.kind === 'add')) return t;
  const sign = c.kind === 'add' ? 1 : -1;
  const history = t.history.slice();
  history[history.length - 1] = Math.max(0, history[history.length - 1] + sign * c.value);
  const sums = t.type === 'money' || t.type === 'number';
  return {
    ...t, history, current: sums ? t.current + sign * c.value : t.current,
    todayLogs: c.kind === 'add' ? [...t.todayLogs, { id: c.logId, value: c.value, at: c.at }] : t.todayLogs.filter((l) => l.id !== c.logId),
  } as ApiTracker;
}

export function useHome() {
  const cache = useQueryClient();
  const list = useQuery(trackersQuery);
  const rewards = useQuery(rewardsQuery);
  const [changes, setChanges] = useState<Change[]>([]);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [launch, setLaunch] = useState<Flight | null>(null);
  const queue = useRef(Promise.resolve());
  const noticeKey = useRef(0);

  const trackers = useMemo(() => list.data?.map((t) => changes.reduce(preview, t)), [list.data, changes]);
  const say = useCallback((n: Omit<Notice, 'key'>) => setNotice({ ...n, key: ++noticeKey.current }), []);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 6000);
    return () => clearTimeout(timer);
  }, [notice]);

  const expired = list.error instanceof ApiError && list.error.code === 'signed_out';
  useEffect(() => { if (expired) cache.setQueryData(['session'], null); }, [expired, cache]);

  /** Shows the change at once, then sends changes one at a time so replies can't overtake each other. */
  function send(change: Change, go: () => Promise<{ tracker: ApiTracker; rewards: Rewards }>) {
    setChanges((c) => [...c, change]);
    const settle = () => setChanges((c) => c.filter((x) => x !== change));
    queue.current = queue.current.then(async () => {
      try {
        const res = await go();
        cache.setQueryData<ApiTracker[]>(TRACKERS, (all) => all?.map((t) => (t.id === res.tracker.id ? res.tracker : t)));
        cache.setQueryData(REWARDS, res.rewards);
        setTimeout(settle, 100); // by now the confirmed data is on screen
      } catch (e) {
        settle();
        if (e instanceof ApiError && e.code === 'signed_out') cache.setQueryData(['session'], null);
        else say({ text: `Not saved. ${e instanceof Error ? e.message : ''}`, bad: true });
      }
    });
  }

  function log(t: ApiTracker, value: number, from?: DOMRect) {
    if (oncePerDay(t) && t.todayLogs.length) return;
    const logId = crypto.randomUUID();
    send({ kind: 'add', trackerId: t.id, logId, value, at: new Date().toISOString() }, async () => {
      const res = await trackerApi.log(t.id, { id: logId, value });
      const { earned } = res;
      say({
        text: earned.badges.length ? `New ${earned.badges.length > 1 ? 'badges' : 'badge'}: ${earned.badges.join(', ')}` : earned.promiseKept ? 'Weekly promise kept!' : earned.goalReached ? `${t.name}: goal hit!` : earned.levelUp ? `Level ${res.rewards.level} reached`
          : earned.overLimit ? `${t.name} is over its limit` : `${t.name} logged, +${earned.points} points`,
        undo: { trackerId: t.id, logId, value },
      });
      if (earned.crewLaunched) {
        // Yours was the last square. If this fails, the Crew screen plays it instead.
        cache.fetchQuery(crewQuery).then((crew) => crew?.flight.launchedOn != null && setLaunch(crew.flight), () => {});
      } else if (earned.promiseKept || earned.goalReached || earned.levelUp || earned.badges.length) {
        confetti({
          particleCount: 140, spread: 90, startVelocity: 44, scalar: 0.9, shapes: ['square'], colors: [t.color, '#ffffff', '#ffd338', '#38cdf0'],
          origin: from ? { x: (from.left + from.width / 2) / innerWidth, y: from.top / innerHeight } : undefined, disableForReducedMotion: true,
        });
      }
      return res;
    });
  }

  function remove({ trackerId, logId, value }: { trackerId: string; logId: string; value: number }) {
    setNotice(null);
    send({ kind: 'remove', trackerId, logId, value, at: '' }, async () => {
      const res = await trackerApi.removeLog(trackerId, logId);
      say({ text: 'Removed' });
      return res;
    });
  }

  const startPack = useMutation({
    mutationFn: trackerApi.startPack,
    onSuccess: ({ trackers }) => { cache.setQueryData(TRACKERS, trackers); cache.invalidateQueries({ queryKey: REWARDS }); },
  });

  return {
    trackers, rewards: rewards.data, isLoading: list.isPending || rewards.isPending, failed: (list.isError || rewards.isError) && !expired,
    retry: () => { list.refetch(); rewards.refetch(); }, log, remove, say, notice, startPack, launch, closeLaunch: () => setLaunch(null),
  };
}

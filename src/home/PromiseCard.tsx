import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { HandWavingIcon, HandshakeIcon, ShieldCheckIcon } from '@phosphor-icons/react';
import { motion } from 'motion/react';
import { ApiError } from '../api/client';
import { trackerApi, type Rewards } from '../api/trackers';
import { rewardsQuery } from './useHome';

const COLOR = '#4dff6a', DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const s = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

/** What to say about this week. Never scolds: a missed week just points at the next one. */
function words({ days, done, week, weeks }: Rewards['promise']) {
  if (!days) return { title: 'Make yourself a weekly promise', text: 'Pick how many days a week you’ll log something. It doesn’t have to be every day.' };
  const today = week.filter((d) => d !== null).length - 1, left = 6 - today + (week[today] ? 0 : 1), need = days - done;
  const run = weeks > 1 ? `${weeks} weeks kept in a row.` : '';
  if (need <= 0) return { title: 'Promise kept this week', text: run || `You said ${s(days, 'day')} and you did ${done}.` };
  if (need > left) return { title: 'This week got away', text: 'It happens. Monday is a clean start.' };
  return { title: `${s(need, 'more day')} to keep your promise`, text: run ? `${run} Don’t stop now.` : `You promised ${s(days, 'day')} this week.` };
}

export default function PromiseCard({ promise, covered }: { promise: Rewards['promise']; /** Trackers whose streak was saved yesterday. */ covered: string[] }) {
  const [editing, setEditing] = useState(false);
  const cache = useQueryClient();
  const save = useMutation({
    mutationFn: trackerApi.setPromise,
    onSuccess: (rewards) => { cache.setQueryData(rewardsQuery.queryKey, rewards); cache.removeQueries({ queryKey: ['recap'] }); cache.removeQueries({ queryKey: ['crew'] }); setEditing(false); },
    onError: (e) => { if (e instanceof ApiError && e.code === 'signed_out') cache.setQueryData(['session'], null); },
  });
  const { title, text } = words(promise);
  const pill = 'min-h-11 rounded-full bg-white/12 px-5 font-semibold hover:bg-white/20 disabled:opacity-60';

  return (
    <section aria-labelledby="promise" className="glass tint mt-4 rounded-[2rem] p-5 sm:px-7" style={{ '--c': COLOR } as React.CSSProperties}>
      <div className="flex flex-wrap items-center gap-x-8 gap-y-4">
        <div className="flex min-w-60 flex-1 items-start gap-3.5">
          <HandshakeIcon weight="fill" size={28} color={COLOR} className="mt-0.5 shrink-0" aria-hidden />
          <div aria-live="polite"><h2 id="promise" className="text-lg font-bold">{editing ? 'How many days a week?' : title}</h2><p className="text-white/80">{editing ? 'One log on any tracker counts as a day.' : text}</p></div>
        </div>
        {editing ? (
          <div className="flex flex-wrap items-center gap-2">
            <div role="group" aria-label="Days a week" className="grid w-full grid-cols-7 gap-1.5 sm:flex sm:w-auto">
              {[1, 2, 3, 4, 5, 6, 7].map((n) => (
                <button key={n} aria-pressed={promise.days === n} aria-label={s(n, 'day')} disabled={save.isPending} onClick={() => save.mutate(n)}
                  className={`figure h-11 rounded-xl text-lg sm:w-11 ${promise.days === n ? 'bg-[#4dff6a] text-[#07090a]' : 'bg-white/12 hover:bg-white/25'}`}>{n}</button>
              ))}
            </div>
            <button onClick={() => { save.reset(); setEditing(false); }} className={pill}>Cancel</button>
            {promise.days && <button onClick={() => save.mutate(null)} disabled={save.isPending} className="min-h-11 rounded-full px-3 text-white/80 underline underline-offset-4 hover:text-white">Stop promising</button>}
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-4">
            {promise.days && (
              <div className="flex gap-1.5" role="img" aria-label={`${promise.done} of ${promise.days} promised days. Logged: ${DAYS.filter((_, i) => promise.week[i]).join(', ') || 'none yet'}`}>
                {promise.week.map((on, i) => (
                  <span key={i} className="grid justify-items-center gap-1 text-xs text-white/80">
                    <span className={`size-7 rounded-[8px] sm:size-8 ${on === null ? 'border border-dashed border-white/25' : 'bg-white/10'}`}>
                      {on && <motion.span className="block size-full rounded-[inherit] bg-[#4dff6a] shadow-[0_0_14px_#4dff6a88]" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: i * 0.05, type: 'spring', bounce: 0.5 }} />}
                    </span>{DAYS[i][0]}
                  </span>
                ))}
              </div>
            )}
            <button onClick={() => setEditing(true)} className={pill}>{promise.days ? 'Change' : 'Choose days'}</button>
          </div>
        )}
      </div>
      {save.error && <p role="alert" className="mt-3 text-sm text-[#ff9aab]">Not saved. {save.error.message}</p>}
      {promise.nudgedBy.length > 0 && <p className="mt-4 flex items-start gap-2.5 border-t border-white/12 pt-4 text-white/90"><HandWavingIcon weight="fill" size={21} color="#ffd338" className="mt-px shrink-0" aria-hidden />{promise.nudgedBy.join(' and ')} nudged you. Log anything today and your square goes in the rocket.</p>}
      {covered.length > 0 && <p className="mt-4 flex items-start gap-2.5 border-t border-white/12 pt-4 text-white/90"><ShieldCheckIcon weight="fill" size={21} color={COLOR} className="mt-px shrink-0" aria-hidden />You missed yesterday, but streak protection covered {covered.length > 2 ? s(covered.length, 'streak') : covered.join(' and ')}. Log today to keep going.</p>}
    </section>
  );
}

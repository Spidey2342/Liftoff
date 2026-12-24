import { useEffect, useState } from 'react';
import { PencilSimpleIcon, TrashIcon } from '@phosphor-icons/react';
import { Link } from 'react-router';
import type { ApiTracker } from '../api/trackers';
import { parseAmount } from '../lib/amount';
import { oncePerDay, parts, toLabel } from '../lib/trackers';

/** Under the graph: log your own amount, and fix anything logged today. */
export default function LogPanel({ tracker: t, view, onLog, onRemove }: { tracker: ApiTracker; view: Parameters<typeof parts>[0]; onLog: (value: number) => void; onRemove: (log: { logId: string; value: number }) => void }) {
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  useEffect(() => { setText(''); setError(''); }, [t.id]);
  const isMoney = t.type === 'money';

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const value = parseAmount(text, isMoney);
    if (value === null) {
      setError(isMoney ? 'Enter an amount, like 62.50.' : 'Enter a whole number, like 3.');
      return;
    }
    onLog(value); setText(''); setError('');
  }

  return (
    <div className="glass rounded-[2rem] p-5">
      {!oncePerDay(t) && (
        <form noValidate onSubmit={submit} className="mb-5">
          <label htmlFor="amount" className="font-semibold">Log a different amount</label>
          <div className="mt-2 flex gap-2">
            <div className={`flex min-w-0 flex-1 items-center rounded-2xl bg-black/45 px-4 ring-1 focus-within:ring-2 ${error ? 'ring-[#ff8297]' : 'ring-white/20 focus-within:ring-accent'}`}>
              {isMoney && <span className="mr-2 text-white/70">GHS</span>}
              <input id="amount" value={text} onChange={(e) => { setText(e.target.value); setError(''); }} inputMode={isMoney ? 'decimal' : 'numeric'} autoComplete="off"
                aria-invalid={!!error} aria-describedby={error ? 'amount-error' : undefined} className="min-h-12 w-full min-w-0 bg-transparent outline-none" />
              {t.type === 'number' && <span className="ml-2 text-white/70">{t.unit}</span>}
            </div>
            <button className="btn min-h-12 bg-white px-6 text-[#0b0c0e]">Log</button>
          </div>
          {error && <p id="amount-error" className="mt-2 text-sm text-[#ff9aab]">{error}</p>}
        </form>
      )}
      <div className="flex items-center justify-between gap-3">
        <h3 className="font-semibold">Logged today</h3>
        <Link to={`/app/trackers/${t.id}`} className="flex min-h-11 items-center gap-2 rounded-full bg-white/10 px-4 text-[0.95rem] font-semibold hover:bg-white/18"><PencilSimpleIcon weight="fill" size={17} aria-hidden />Edit tracker</Link>
      </div>
      {t.todayLogs.length === 0 ? <p className="mt-1.5 text-white/75">Nothing yet.</p> : (
        <ul className="mt-1 max-h-60 divide-y divide-white/10 overflow-y-auto">
          {[...t.todayLogs].reverse().map((l) => (
            <li key={l.id} className="flex items-center gap-3 py-1">
              <span aria-hidden className="size-3.5 rounded-[4px]" style={{ background: t.color }} />
              <span className="font-medium">{toLabel(view, l.value)}</span>
              <time dateTime={l.at} className="ml-auto text-sm text-white/70">{new Date(l.at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}</time>
              <button onClick={() => onRemove({ logId: l.id, value: l.value })} aria-label={`Remove ${toLabel(view, l.value)}`} className="grid size-11 place-items-center rounded-full text-white/70 hover:bg-white/10 hover:text-white"><TrashIcon size={18} weight="fill" aria-hidden /></button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

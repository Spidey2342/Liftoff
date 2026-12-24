import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeftIcon, CheckCircleIcon, CurrencyCircleDollarIcon, FlameIcon, HashIcon, HourglassMediumIcon, LockSimpleIcon, SmileyIcon, TrashIcon, type Icon,
} from '@phosphor-icons/react';
import { Link, Navigate, useNavigate, useParams } from 'react-router';
import { ApiError } from '../api/client';
import { COLORS, ICONS, toView, trackerApi, type ApiTracker, type IconName, type TrackerInput } from '../api/trackers';
import { Field, FormError, Submit } from '../auth/fields';
import Logo from '../components/Logo';
import Switch from '../components/Switch';
import TrackerCard from '../components/TrackerCard';
import { trackersQuery } from '../home/useHome';
import { amountText, parseAmount } from '../lib/amount';
import { TODAY, localDay, statusOf, type Tracker } from '../lib/trackers';

type Type = Tracker['type'];
const TYPES: { id: Type; label: string; text: string; icon: Icon; look: { icon: IconName; color: string }; example: string }[] = [
  { id: 'number', label: 'Number', text: 'Count anything', icon: HashIcon, look: { icon: 'phone', color: '#ff8a3d' }, example: 'Cold calls' },
  { id: 'money', label: 'Money', text: 'Earn, save or spend', icon: CurrencyCircleDollarIcon, look: { icon: 'money', color: '#4dff6a' }, example: 'Revenue' },
  { id: 'yesno', label: 'Yes or no', text: 'Did you do it?', icon: CheckCircleIcon, look: { icon: 'hand', color: '#38cdf0' }, example: 'No Instagram' },
  { id: 'streak', label: 'Streak', text: 'Days in a row', icon: FlameIcon, look: { icon: 'run', color: '#ff5470' }, example: 'Morning run' },
  { id: 'rating', label: 'Rating', text: 'Score it 1 to 5', icon: SmileyIcon, look: { icon: 'moon', color: '#ffd338' }, example: 'Energy' },
  { id: 'countdown', label: 'Countdown', text: 'Days until a date', icon: HourglassMediumIcon, look: { icon: 'rocket', color: '#a99bff' }, example: 'Launch day' },
];
const HEALTH_ICONS: IconName[] = ['run', 'water', 'moon', 'gym'];

interface Draft { type: Type; name: string; direction: 'up' | 'down'; target: string; step: string; unit: string; date: string; icon: IconName | null; color: string | null; isPrivate: boolean | null }
const blank: Draft = { type: 'number', name: '', direction: 'up', target: '30', step: '1', unit: '', date: localDay(30), icon: null, color: null, isPrivate: null };
const startOf = (type: Type) => (type === 'money' ? { target: '5,000', step: '100' } : { target: '30', step: '1' });

const IDEAS: (Partial<Draft> & { name: string; type: Type; icon: IconName; color: string })[] = [
  { type: 'money', name: 'Savings', target: '2,000', step: '50', icon: 'savings', color: '#38cdf0' },
  { type: 'money', name: 'Eating out', direction: 'down', target: '600', step: '20', icon: 'food', color: '#ff8a3d' },
  { type: 'number', name: 'Pages read', target: '300', step: '5', unit: 'pages', icon: 'book', color: '#a99bff' },
  { type: 'yesno', name: 'Ship something', icon: 'tool', color: '#4dff6a' },
  { type: 'streak', name: 'Gym', target: '14', icon: 'gym', color: '#ffd338' },
  { type: 'number', name: 'Coffees', direction: 'down', target: '60', step: '1', unit: 'cups', icon: 'coffee', color: '#ff8a3d' },
  { type: 'streak', name: 'Plant still alive', target: '30', icon: 'plant', color: '#4dff6a' },
  { type: 'number', name: 'Terrible ideas', target: '50', step: '1', unit: 'ideas', icon: 'idea', color: '#ffd338' },
];

function draftFrom(t: ApiTracker): Draft {
  const money = t.type === 'money';
  return {
    ...blank, type: t.type, name: t.name, direction: t.direction, icon: t.icon, color: t.color, isPrivate: t.isPrivate,
    target: 'target' in t ? amountText(t.target, money) : '', step: amountText(t.step, money),
    unit: t.type === 'number' ? t.unit : '', date: t.type === 'countdown' ? t.date : blank.date,
  };
}

function Group({ legend, hint, children }: { legend: string; hint?: string; children: ReactNode }) {
  return <fieldset className="min-w-0"><legend className="mb-2.5 font-semibold">{legend}{hint && <span className="ml-2 font-normal text-white/70">{hint}</span>}</legend>{children}</fieldset>;
}
/** A real radio button wearing a glass tile, so arrow keys and screen readers work. */
function Pick({ name, checked, onPick, label, className = '', children }: { name: string; checked: boolean; onPick: () => void; label?: string; className?: string; children: ReactNode }) {
  return (
    <label className={`relative cursor-pointer transition-[background-color,box-shadow] has-focus-visible:outline-2 has-focus-visible:outline-offset-3 has-focus-visible:outline-white ${checked ? 'bg-white/16 shadow-[inset_0_0_0_2px_var(--accent)]' : 'bg-white/6 shadow-[inset_0_0_0_1px_rgb(255_255_255/0.12)] hover:bg-white/11'} ${className}`}>
      <input type="radio" name={name} checked={checked} onChange={onPick} aria-label={label} className="absolute inset-0 size-full cursor-pointer opacity-0" />
      {children}
    </label>
  );
}

function Form({ existing, all }: { existing?: ApiTracker; all: ApiTracker[] }) {
  const [draft, setDraft] = useState<Draft>(() => (existing ? draftFrom(existing) : blank));
  const [errors, setErrors] = useState<Partial<Record<'name' | 'target' | 'step' | 'date', string>>>({});
  const navigate = useNavigate();
  const cache = useQueryClient();
  const confirm = useRef<HTMLDialogElement>(null);
  const kind = TYPES.find((t) => t.id === draft.type)!;
  const icon = draft.icon ?? kind.look.icon, color = draft.color ?? kind.look.color;
  // Money and health start private unless the person says otherwise.
  const isPrivate = draft.isPrivate ?? (draft.type === 'money' || HEALTH_ICONS.includes(icon));
  const isMoney = draft.type === 'money', counts = isMoney || draft.type === 'number', limit = counts && draft.direction === 'down';

  const edit = (next: Partial<Draft>) => {
    setDraft((d) => ({ ...d, ...next }));
    setErrors((e) => Object.fromEntries(Object.entries(e).filter(([k]) => !(k in next))));
  };
  useEffect(() => { document.documentElement.style.setProperty('--accent', color); }, [color]);

  const fail = (e: Error) => { if (e instanceof ApiError && e.code === 'signed_out') cache.setQueryData(['session'], null); };
  const finish = (trackers: ApiTracker[], text: string, open?: string) => {
    cache.setQueryData(trackersQuery.queryKey, trackers);
    cache.invalidateQueries({ queryKey: ['rewards'] });
    navigate('/app', { state: { text, open } });
  };
  const save = useMutation({
    mutationFn: (input: TrackerInput) => (existing ? trackerApi.update(existing.id, input) : trackerApi.create(input)),
    onSuccess: ({ tracker }) => finish(existing ? all.map((t) => (t.id === tracker.id ? tracker : t)) : [...all, tracker], existing ? `${tracker.name} updated` : `${tracker.name} is ready. Give it a tap.`, tracker.id),
    onError: fail,
  });
  const remove = useMutation<void, Error, void>({
    mutationFn: () => trackerApi.remove(existing!.id),
    onSuccess: () => finish(all.filter((t) => t.id !== existing!.id), `${existing!.name} deleted`),
    onError: (e) => { confirm.current?.close(); fail(e); },
  });

  const problem: Error | null = save.error ?? remove.error;

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const target = parseAmount(draft.target, isMoney), step = parseAmount(draft.step, isMoney), name = draft.name.trim();
    const sample = isMoney ? 'Enter an amount, like 5,000.' : 'Enter a whole number, like 30.';
    const found: typeof errors = {};
    if (!name) found.name = 'Give it a name.';
    if ((counts || draft.type === 'streak') && target === null) found.target = sample;
    if (counts && step === null) found.step = sample;
    const dateKept = existing?.type === 'countdown' && existing.date === draft.date;
    if (draft.type === 'countdown' && !dateKept && !(draft.date > localDay())) found.date = 'Pick a date after today.';
    setErrors(found);
    const first = Object.keys(found)[0];
    if (first) { (e.currentTarget.elements.namedItem(first) as HTMLElement | null)?.focus(); return; }
    save.mutate({
      type: draft.type, name, direction: limit ? 'down' : 'up', isPrivate, color, icon,
      ...(counts ? { target: target!, step: step! } : draft.type === 'streak' ? { target: target! } : {}),
      ...(draft.type === 'number' ? { unit: draft.unit.trim() } : {}),
      ...(draft.type === 'countdown' ? { date: draft.date } : {}),
    });
  }

  /** The card exactly as Home will draw it. New trackers borrow some sample activity. */
  const preview = useMemo(() => {
    const step = parseAmount(draft.step, isMoney) ?? 1, target = parseAmount(draft.target, isMoney) ?? 0;
    const daysLeft = Math.max(0, Math.round((Date.parse(`${draft.date}T12:00Z`) - Date.parse(`${localDay()}T12:00Z`)) / 86_400_000)) || 0;
    const sample = Array.from({ length: TODAY + 1 }, (_, i) => {
      const n = Math.abs(Math.sin(i * 78.2 + 3) * 4375.5) % 1;
      return i === TODAY || n < 0.4 ? 0 : counts ? step * Math.ceil((n - 0.4) * 7) : draft.type === 'rating' ? 1 + Math.floor(((n - 0.4) / 0.6) * 5) : 1;
    });
    return toView({
      id: 'preview', name: draft.name.trim() || kind.example, type: draft.type, direction: limit ? 'down' : 'up', isPrivate, color, icon, step, target, currency: 'GHS',
      unit: draft.unit.trim(), scale: 5, date: draft.date, daysLeft, current: 0, progress: 0, streak: 0,
      todayLogs: existing?.todayLogs ?? [], history: existing?.history ?? sample,
    } as unknown as ApiTracker);
  }, [draft, isMoney, counts, limit, isPrivate, color, icon, kind, existing]);

  const card = (
    <>
      <TrackerCard tracker={preview} status={existing ? statusOf(preview) : statusOf(preview, draft.type === 'countdown' ? undefined : 0)} isOpen={false} onSelect={() => {}} onLog={() => {}} />
      <p className="mt-4 text-center text-sm text-white/70">{existing ? 'How it will look on Home' : 'How it will look after a few weeks'}</p>
    </>
  );

  return (
    <main className="shell min-h-svh pb-16">
      <title>{existing ? `Edit ${existing.name}` : 'New tracker'}</title>
      <header className="flex min-h-20 items-center justify-between">
        <Link to="/app" aria-label="Home" className="flex min-h-11 items-center"><Logo /></Link>
        <Link to="/app" className="btn min-h-11 bg-white/12 px-5 text-[0.95rem] hover:bg-white/20"><ArrowLeftIcon weight="bold" size={17} aria-hidden />Back</Link>
      </header>
      <h1 className="display mt-4 mb-7 text-[clamp(2rem,4.6vw,3.8rem)] break-words">{existing ? `Edit ${existing.name}` : 'What do you want to track?'}</h1>

      <div className="grid items-start gap-6 lg:grid-cols-[1fr_21rem] lg:gap-10">
        <form noValidate onSubmit={submit} className="glass grid min-w-0 gap-7 rounded-[2.25rem] p-5 sm:p-8">
          {!existing && (
            <>
              <Group legend="Start from an idea" hint="or build your own below">
                <div className="flex flex-wrap gap-2">
                  {IDEAS.map((idea) => { const I = ICONS[idea.icon]; return (
                    <button key={idea.name} type="button" onClick={() => { setErrors({}); setDraft({ ...blank, ...idea }); }} className="flex min-h-11 items-center gap-2 rounded-full bg-white/8 px-4 text-[0.95rem] font-medium hover:bg-white/16"><I weight="fill" size={18} color={idea.color} aria-hidden />{idea.name}</button>
                  ); })}
                </div>
              </Group>
              <Group legend="Type">
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                  {TYPES.map((t) => (
                    <Pick key={t.id} name="type" checked={draft.type === t.id} onPick={() => edit({ type: t.id, direction: 'up', ...startOf(t.id) })} className="flex min-h-24 flex-col justify-between rounded-3xl p-4">
                      <t.icon weight="fill" size={24} color={t.look.color} aria-hidden />
                      <span className="mt-3"><span className="block font-semibold">{t.label}</span><span className="block text-sm text-white/70">{t.text}</span></span>
                    </Pick>
                  ))}
                </div>
              </Group>
            </>
          )}

          <Field name="name" label="Name" maxLength={40} autoComplete="off" placeholder={kind.example} value={draft.name} error={errors.name} onChange={(e) => edit({ name: e.target.value })} />

          {counts && (
            <Group legend="What counts as winning?">
              <div className="grid grid-cols-2 gap-2.5">
                {([['up', 'Reach a goal', 'More is better'], ['down', 'Stay under a limit', 'Less is better']] as const).map(([id, label, text]) => (
                  <Pick key={id} name="direction" checked={draft.direction === id} onPick={() => edit({ direction: id })} className="rounded-2xl p-4"><span className="block font-semibold">{label}</span><span className="block text-sm text-white/70">{text}</span></Pick>
                ))}
              </div>
            </Group>
          )}
          {counts && (
            <div className="grid gap-5 sm:grid-cols-2">
              <Field name="target" label={`${limit ? 'Limit' : 'Goal'} each month${isMoney ? ' (GHS)' : ''}`} inputMode={isMoney ? 'decimal' : 'numeric'} autoComplete="off" value={draft.target} error={errors.target} onChange={(e) => edit({ target: e.target.value })} />
              <Field name="step" label={`One tap adds${isMoney ? ' (GHS)' : ''}`} inputMode={isMoney ? 'decimal' : 'numeric'} autoComplete="off" value={draft.step} error={errors.step} onChange={(e) => edit({ step: e.target.value })} />
            </div>
          )}
          {draft.type === 'number' && <Field name="unit" label="What are you counting? (optional)" maxLength={14} autoComplete="off" placeholder="calls" value={draft.unit} onChange={(e) => edit({ unit: e.target.value })} />}
          {draft.type === 'streak' && <Field name="target" label="Goal, in days" inputMode="numeric" autoComplete="off" value={draft.target} error={errors.target} onChange={(e) => edit({ target: e.target.value })} />}
          {draft.type === 'countdown' && <Field name="date" label="The big day" type="date" min={localDay(1)} value={draft.date} error={errors.date} onChange={(e) => edit({ date: e.target.value })} />}

          <Group legend="Icon">
            <div className="grid grid-cols-[repeat(auto-fill,minmax(3rem,1fr))] gap-2">
              {(Object.keys(ICONS) as IconName[]).map((id) => { const I = ICONS[id]; return <Pick key={id} name="icon" label={id} checked={icon === id} onPick={() => edit({ icon: id })} className="grid h-12 place-items-center rounded-2xl"><I weight="fill" size={22} color={icon === id ? color : undefined} aria-hidden /></Pick>; })}
            </div>
          </Group>
          <Group legend="Colour">
            <div className="flex flex-wrap gap-2.5">
              {COLORS.map((c) => <Pick key={c.hex} name="color" label={c.name} checked={color === c.hex} onPick={() => edit({ color: c.hex })} className="grid size-12 place-items-center rounded-2xl"><span className="size-7 rounded-[9px]" style={{ background: c.hex, boxShadow: color === c.hex ? `0 0 18px ${c.hex}` : undefined }} /></Pick>)}
            </div>
          </Group>

          <button type="button" role="switch" aria-checked={isPrivate} onClick={() => edit({ isPrivate: !isPrivate })} className="flex items-center gap-4 rounded-2xl bg-white/6 p-4 text-left hover:bg-white/10">
            <LockSimpleIcon weight="fill" size={22} className="shrink-0 text-white/80" aria-hidden />
            <span className="flex-1"><span className="block font-semibold">Keep it private</span><span className="block text-sm text-white/70">{isPrivate ? 'It stays out of founder circles when they arrive.' : 'You could share it in founder circles when they arrive.'}</span></span>
            <Switch on={isPrivate} />
          </button>

          <div aria-hidden inert className="pointer-events-none mx-auto w-full max-w-72 lg:hidden">{card}</div>
          {problem && <FormError>{problem.message}</FormError>}
          <Submit busy={save.isPending}>{existing ? 'Save changes' : 'Create tracker'}</Submit>
          {existing && <button type="button" onClick={() => confirm.current?.showModal()} className="mx-auto flex min-h-11 items-center gap-2 rounded-full px-4 font-semibold text-[#ff9aab] hover:bg-[#ff5470]/14"><TrashIcon weight="fill" size={18} aria-hidden />Delete tracker</button>}
        </form>

        <aside aria-hidden inert className="pointer-events-none max-lg:hidden lg:sticky lg:top-6">
          {card}
        </aside>
      </div>

      {existing && createPortal(
        <dialog ref={confirm} aria-labelledby="delete-title" className="glass m-auto w-[min(27rem,100%-2rem)] rounded-[2rem] bg-[#131418] p-7 text-white backdrop:bg-black/70 backdrop:backdrop-blur-sm">
          <h2 id="delete-title" className="text-2xl font-bold">Delete {existing.name}?</h2>
          <p className="mt-3 text-white/80">Its whole history goes too, and you can’t undo this. You keep the points you earned.</p>
          <div className="mt-6 grid gap-2.5 sm:grid-cols-2">
            <button autoFocus onClick={() => confirm.current?.close()} className="btn bg-white/12 hover:bg-white/20">Keep it</button>
            <button onClick={() => remove.mutate()} disabled={remove.isPending} className="btn bg-[#ff5470] text-[#14060a] disabled:opacity-70">Delete tracker</button>
          </div>
        </dialog>, document.body,
      )}
    </main>
  );
}

export default function TrackerForm() {
  const { id } = useParams();
  const list = useQuery(trackersQuery);
  const shown = useRef(false);
  if (list.isPending) return <div role="status" className="min-h-svh"><span className="sr-only">Loading</span></div>;
  if (list.isError) return <div className="grid min-h-svh place-content-center justify-items-center gap-4"><p className="text-lg">This didn’t load.</p><button onClick={() => list.refetch()} className="btn btn-accent">Try again</button></div>;
  const existing = id ? list.data.find((t) => t.id === id) : undefined;
  // Just deleted: the form is already on its way Home with a message, so don't redirect over it.
  if (id && !existing) return shown.current ? null : <Navigate to="/app" replace />;
  shown.current = !!existing;
  return <Form key={id ?? 'new'} existing={existing} all={list.data} />;
}

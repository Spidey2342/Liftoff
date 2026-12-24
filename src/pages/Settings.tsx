import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircleIcon, DownloadSimpleIcon, SignOutIcon, TrashIcon } from '@phosphor-icons/react';
import { motion } from 'motion/react';
import { Link } from 'react-router';
import { authApi, type User } from '../api/auth';
import { ApiError, USING_DEMO_DATA } from '../api/client';
import { ICONS, toInput, trackerApi, type ApiTracker } from '../api/trackers';
import { textLink } from '../auth/AuthLayout';
import { Field, FormError, PasswordField, Submit, rules, useForm } from '../auth/fields';
import { useSession, useSignOut } from '../auth/useAuth';
import Switch from '../components/Switch';
import { trackersQuery } from '../home/useHome';
import { forgetLaunches } from '../crew/flight';
import { forgetRecap } from '../home/week';
import { toCsv } from '../lib/csv';

const COLOR = '#38cdf0';
const drop = { initial: { opacity: 0, y: 34 }, whileInView: { opacity: 1, y: 0 }, viewport: { once: true, amount: 0.1 }, transition: { type: 'spring' as const, bounce: 0.2, duration: 0.8 } };

/** A signed-out reply means the session ended elsewhere, so send them to sign in. */
function useExpired() {
  const cache = useQueryClient();
  return (e: Error) => { if (e instanceof ApiError && e.code === 'signed_out') cache.setQueryData(['session'], null); };
}
function Panel({ id, title, text, children, className = '' }: { id: string; title: string; text?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <motion.section {...drop} aria-labelledby={id} className={`glass min-w-0 rounded-[2.5rem] p-6 sm:p-9 ${className}`}>
      <h2 id={id} className="text-2xl font-bold">{title}</h2>
      {text && <p className="mt-2 max-w-xl text-white/85">{text}</p>}
      <div className="mt-6">{children}</div>
    </motion.section>
  );
}
const Saved = ({ children }: { children: ReactNode }) => (
  <p role="status" className="flex min-h-6 items-center gap-2 font-semibold empty:hidden">{children && <><CheckCircleIcon weight="fill" size={20} className="shrink-0 text-accent" aria-hidden />{children}</>}</p>
);

function NameForm({ user }: { user: User }) {
  const cache = useQueryClient();
  const form = useForm({ name: rules.name }, { name: user.name });
  const save = useMutation({ mutationFn: authApi.updateName, onSuccess: ({ user: u }) => cache.setQueryData(['session'], u), onError: useExpired() });
  return (
    <form noValidate onSubmit={form.submit((v) => save.mutate({ name: v.name.trim() }))} className="grid gap-4">
      {save.error && <FormError>{save.error.message}</FormError>}
      <Field label="Name" autoComplete="name" maxLength={60} {...form.bind('name')} />
      <Submit busy={save.isPending}>Save name</Submit>
      <Saved>{save.isSuccess && form.values.name.trim() === user.name && 'Name saved'}</Saved>
    </form>
  );
}

function EmailForm({ user }: { user: User }) {
  const cache = useQueryClient();
  const form = useForm({
    email: (v) => rules.email(v) ?? (v.trim().toLowerCase() === user.email ? 'That’s already your email.' : undefined),
    password: rules.password,
  }, { email: user.email });
  const save = useMutation({
    mutationFn: authApi.changeEmail, onError: useExpired(),
    onSuccess: ({ user: u }) => { cache.setQueryData(['session'], u); form.reset({ email: u.email }); },
  });
  return (
    <form noValidate onSubmit={form.submit((v) => save.mutate({ email: v.email.trim(), password: v.password }))} className="grid gap-4">
      {save.error && <FormError>{save.error.message}</FormError>}
      <Field label="Email" type="email" autoComplete="email" {...form.bind('email')} />
      <PasswordField label="Current password" autoComplete="current-password" {...form.bind('password')} />
      <Submit busy={save.isPending}>Change email</Submit>
      <Saved>{save.isSuccess && form.values.email === user.email && 'Email changed'}</Saved>
    </form>
  );
}

function PasswordForm() {
  const form = useForm({ current: rules.password, next: rules.newPassword });
  const save = useMutation({ mutationFn: authApi.changePassword, onSuccess: () => form.reset(), onError: useExpired() });
  return (
    <form noValidate onSubmit={form.submit((v) => save.mutate(v))} className="grid gap-4">
      {save.error && <FormError>{save.error.message}</FormError>}
      <PasswordField label="Current password" autoComplete="current-password" {...form.bind('current')} />
      <PasswordField label="New password" autoComplete="new-password" meter {...form.bind('next')} />
      <Submit busy={save.isPending}>Change password</Submit>
      <Saved>{save.isSuccess && !form.values.current && !form.values.next && 'Password changed'}</Saved>
    </form>
  );
}

function PrivacyRow({ tracker: t }: { tracker: ApiTracker }) {
  const cache = useQueryClient();
  const save = useMutation({
    mutationFn: (isPrivate: boolean) => trackerApi.update(t.id, { ...toInput(t), isPrivate }), onError: useExpired(),
    onSuccess: ({ tracker }) => {
      cache.setQueryData<ApiTracker[]>(trackersQuery.queryKey, (all) => all?.map((x) => (x.id === tracker.id ? tracker : x)));
      cache.removeQueries({ queryKey: ['recap'] }); // it holds what may be shared
    },
  });
  const on = save.isPending ? save.variables : t.isPrivate;
  const I = ICONS[t.icon];
  return (
    <li>
      <button type="button" role="switch" aria-checked={on} aria-label={`Keep ${t.name} private`} onClick={() => { if (!save.isPending) save.mutate(!on); }}
        className="glass tint flex min-h-20 w-full items-center gap-3.5 rounded-[1.5rem] px-5 py-3 text-left" style={{ '--c': t.color } as React.CSSProperties}>
        <I weight="fill" size={24} color={t.color} className="shrink-0" aria-hidden />
        <span className="min-w-0 flex-1"><span className="block truncate font-semibold">{t.name}</span><span className="block text-sm text-white/80">{on ? 'Private' : 'Can be shared'}</span></span>
        <Switch on={on} />
      </button>
      {save.error && <p role="alert" className="mt-2 text-sm text-[#ff9aab]">Not saved. {save.error.message}</p>}
    </li>
  );
}

function DeleteAccount({ user }: { user: User }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const form = useForm({ password: rules.password });
  const remove = useMutation({
    mutationFn: authApi.deleteAccount, onError: useExpired(),
    // A full page load, so nothing about them is left in memory.
    onSuccess: () => { forgetRecap(user.id); forgetLaunches(user.id); location.replace('/sign-in?deleted=1'); },
  });
  const busy = remove.isPending || remove.isSuccess;
  return (
    <>
      <button onClick={() => { form.reset(); remove.reset(); dialog.current?.showModal(); }} className="btn text-[#ff9aab] ring-1 ring-[#ff5470]/50 ring-inset hover:bg-[#ff5470]/14"><TrashIcon weight="fill" size={19} aria-hidden />Delete account</button>
      {/* On <body>, so the fallback for older browsers isn't trapped inside a fading section. */}
      {createPortal(<dialog ref={dialog} aria-labelledby="delete-title" onCancel={(e) => { if (busy) e.preventDefault(); }} className="glass m-auto w-[min(28rem,100%-2rem)] rounded-[2rem] bg-[#131418] p-7 text-white backdrop:bg-black/70 backdrop:backdrop-blur-sm">
        <h2 id="delete-title" className="text-2xl font-bold">Delete your account?</h2>
        <p className="mt-3 text-white/85">Your trackers, history, points and badges all go, and nobody can bring them back.</p>
        <form noValidate onSubmit={form.submit((v) => remove.mutate(v))} className="mt-5 grid gap-4">
          {remove.error && <FormError>{remove.error.message}</FormError>}
          <PasswordField label="Your password" autoComplete="current-password" {...form.bind('password')} />
          <div className="grid gap-2.5 sm:grid-cols-2">
            <button type="button" disabled={busy} onClick={() => dialog.current?.close()} className="btn bg-white/12 px-4 hover:bg-white/20">Keep it</button>
            <button type="submit" disabled={busy} className="btn bg-[#ff5470] px-4 text-[#14060a] disabled:opacity-70">{busy ? 'Deleting' : 'Delete account'}</button>
          </div>
        </form>
      </dialog>, document.body)}
    </>
  );
}

export default function Settings() {
  const { user } = useSession();
  const signOut = useSignOut();
  const list = useQuery(trackersQuery);
  const [exported, setExported] = useState(false);
  const expired = useExpired();
  useEffect(() => { document.documentElement.style.setProperty('--accent', COLOR); }, []);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { if (list.error) expired(list.error); }, [list.error]);
  if (!user) return null;
  const trackers = list.data;

  function download() {
    const url = URL.createObjectURL(new Blob([toCsv(trackers!)], { type: 'text/csv;charset=utf-8' }));
    Object.assign(document.createElement('a'), { href: url, download: 'my-trackers.csv' }).click();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
    setExported(true);
  }

  return (
    <>
      <title>Settings</title>
      <div className="mt-5 mb-7 flex flex-wrap items-center justify-between gap-5">
        <h1 className="display text-[clamp(2rem,4.4vw,3.6rem)]">Settings</h1>
        <button onClick={() => signOut.mutate()} disabled={signOut.isPending} className="btn bg-white/12 hover:bg-white/20"><SignOutIcon size={19} weight="bold" aria-hidden />Sign out</button>
      </div>
      {signOut.error && <div className="mb-5"><FormError>{signOut.error.message}</FormError></div>}

      <Panel id="privacy" title="Who sees what" text="Private trackers never appear in a picture you share. Your crew only ever sees which days you logged.">
        {list.isPending ? <div role="status" className="h-20 animate-pulse rounded-[1.5rem] bg-white/7"><span className="sr-only">Loading your trackers</span></div>
          : !trackers ? <div className="flex flex-wrap items-center gap-4"><p>Your trackers didn’t load.</p><button onClick={() => list.refetch()} className="btn bg-white/12 hover:bg-white/20">Try again</button></div>
          : trackers.length ? <ul className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">{trackers.map((t) => <PrivacyRow key={t.id} tracker={t} />)}</ul>
          : <p className="text-white/85">You don’t have any trackers yet. <Link to="/app" className={textLink}>Pick a pack</Link></p>}
      </Panel>

      <div className="mt-4 grid items-start gap-4 lg:grid-cols-3">
        <Panel id="name" title="What we call you"><NameForm user={user} /></Panel>
        <Panel id="email" title="How you sign in"><EmailForm user={user} /></Panel>
        <Panel id="password" title="Your password"><PasswordForm /></Panel>
      </div>
      {USING_DEMO_DATA && <p className="mt-4 text-sm text-white/75">Demo mode: accounts are saved in this browser only, so don’t use a real password.</p>}

      <Panel id="data" title="Your data" text="The spreadsheet has every day you logged in the last 28 weeks, private trackers included." className="mt-4">
        <div className="flex flex-wrap items-center gap-3">
          <button onClick={download} disabled={!trackers?.length} className="btn bg-white/12 hover:bg-white/20 disabled:opacity-50"><DownloadSimpleIcon weight="bold" size={19} aria-hidden />Download spreadsheet</button>
          <DeleteAccount user={user} />
          <Saved>{exported && 'Spreadsheet ready in your downloads'}</Saved>
        </div>
      </Panel>
    </>
  );
}

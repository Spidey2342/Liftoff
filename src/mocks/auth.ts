import { delay, http, HttpResponse } from 'msw';
import type { User } from '../api/auth';

/** Demo accounts, kept in this browser only. The real backend replaces this whole file. */
interface Account extends User { salt: string; hash: string }
interface Store { accounts: Account[]; sessionId: string | null; reset: { token: string; email: string; expires: number } | null }

const KEY = 'demo-accounts';
export const DEMO_LOGIN = { email: 'ama@example.com', password: 'demo-rocket' };

const hex = (b: ArrayBuffer | Uint8Array) => [...new Uint8Array(b)].map((n) => n.toString(16).padStart(2, '0')).join('');
/** Even for a demo, a password is never stored as typed. */
async function hash(password: string, salt: string) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode(salt), iterations: 100_000 }, key, 256));
}
async function account(name: string, email: string, password: string): Promise<Account> {
  const salt = hex(crypto.getRandomValues(new Uint8Array(16)));
  return { id: crypto.randomUUID(), name, email, salt, hash: await hash(password, salt) };
}

async function load(): Promise<Store> {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? '');
    if (Array.isArray(saved.accounts)) return saved;
  } catch { /* first visit, or unreadable data: start fresh */ }
  const fresh: Store = { accounts: [await account('Ama Mensah', DEMO_LOGIN.email, DEMO_LOGIN.password)], sessionId: null, reset: null };
  save(fresh);
  return fresh;
}
/** Who is signed in, for the other mock endpoints. */
export async function currentAccount() {
  const s = await load();
  return s.accounts.find((a) => a.id === s.sessionId) ?? null;
}
const save = (s: Store) => localStorage.setItem(KEY, JSON.stringify(s));
const shown = ({ id, name, email }: Account): User => ({ id, name, email });
export const fail = (status: number, code: string, message: string) => HttpResponse.json({ error: { code, message } }, { status });
const clean = (v: unknown) => (typeof v === 'string' ? v.trim() : '');
/** The demo button signs in with fixed details, so they must keep working. */
const demoLocked = () => fail(403, 'demo_account', 'The demo account keeps its sign-in details, so the demo button always works. Create your own account to try this.');
const signedOut = () => fail(401, 'signed_out', 'You’ve been signed out. Sign in again to carry on.');
const wrongPassword = () => fail(403, 'wrong_password', 'That isn’t your current password.');
const url = (path: string) => `/api/auth/${path}`;
type Body = Record<string, unknown>;

export const authHandlers = [
  http.get(url('session'), async () => {
    const s = await load();
    const found = s.accounts.find((a) => a.id === s.sessionId);
    return HttpResponse.json({ user: found ? shown(found) : null });
  }),

  http.post(url('sign-up'), async ({ request }) => {
    const body = (await request.json()) as Body;
    const name = clean(body.name), email = clean(body.email).toLowerCase(), password = String(body.password ?? '');
    await delay(500);
    const s = await load();
    if (!name || !email.includes('@') || password.length < 8) return fail(422, 'invalid_input', 'Check your details and try again.');
    if (s.accounts.some((a) => a.email === email)) return fail(409, 'email_taken', 'That email already has an account.');
    const made = await account(name, email, password);
    save({ ...s, accounts: [...s.accounts, made], sessionId: made.id });
    return HttpResponse.json({ user: shown(made) }, { status: 201 });
  }),

  http.post(url('sign-in'), async ({ request }) => {
    const body = (await request.json()) as Body;
    await delay(500);
    const s = await load();
    const found = s.accounts.find((a) => a.email === clean(body.email).toLowerCase());
    if (!found || found.hash !== (await hash(String(body.password ?? ''), found.salt))) {
      return fail(401, 'invalid_credentials', 'That email and password don’t match. Try again or reset your password.');
    }
    save({ ...s, sessionId: found.id });
    return HttpResponse.json({ user: shown(found) });
  }),

  http.post(url('sign-out'), async () => {
    save({ ...(await load()), sessionId: null });
    return new HttpResponse(null, { status: 204 });
  }),

  // Always answers the same way, so nobody can use it to find out who has an account.
  http.post(url('forgot-password'), async ({ request }) => {
    const body = (await request.json()) as Body;
    await delay(500);
    const token = crypto.randomUUID();
    save({ ...(await load()), reset: { token, email: clean(body.email).toLowerCase(), expires: Date.now() + 30 * 60_000 } });
    return HttpResponse.json({ demoToken: token }, { status: 202 });
  }),

  http.post(url('reset-password'), async ({ request }) => {
    const body = (await request.json()) as Body;
    const password = String(body.password ?? '');
    await delay(500);
    const s = await load();
    const found = s.accounts.find((a) => a.email === s.reset?.email);
    if (!s.reset || s.reset.token !== body.token || s.reset.expires < Date.now() || !found) {
      return fail(400, 'invalid_token', 'This reset link has expired or was already used.');
    }
    if (password.length < 8) return fail(422, 'invalid_input', 'Use at least 8 characters.');
    const next = await hash(password, found.salt);
    save({ accounts: s.accounts.map((a) => (a.id === found.id ? { ...a, hash: next } : a)), sessionId: null, reset: null });
    return new HttpResponse(null, { status: 204 });
  }),

  http.patch('/api/me', async ({ request }) => {
    const name = clean(((await request.json()) as Body).name);
    await delay(300);
    const s = await load(), me = s.accounts.find((a) => a.id === s.sessionId);
    if (!me) return signedOut();
    if (!name || name.length > 60) return fail(422, 'invalid_input', 'Enter a name of up to 60 characters.');
    me.name = name;
    save(s);
    return HttpResponse.json({ user: shown(me) });
  }),

  http.post('/api/me/email', async ({ request }) => {
    const body = (await request.json()) as Body;
    const email = clean(body.email).toLowerCase();
    await delay(400);
    const s = await load(), me = s.accounts.find((a) => a.id === s.sessionId);
    if (!me) return signedOut();
    if (me.email === DEMO_LOGIN.email) return demoLocked();
    if (me.hash !== (await hash(String(body.password ?? ''), me.salt))) return wrongPassword();
    if (!email.includes('@')) return fail(422, 'invalid_input', 'Check the email and try again.');
    if (s.accounts.some((a) => a.email === email && a !== me)) return fail(409, 'email_taken', 'That email already has an account.');
    me.email = email;
    save({ ...s, reset: null });
    return HttpResponse.json({ user: shown(me) });
  }),

  http.post('/api/me/password', async ({ request }) => {
    const body = (await request.json()) as Body;
    const next = String(body.next ?? '');
    await delay(400);
    const s = await load(), me = s.accounts.find((a) => a.id === s.sessionId);
    if (!me) return signedOut();
    if (me.email === DEMO_LOGIN.email) return demoLocked();
    if (me.hash !== (await hash(String(body.current ?? ''), me.salt))) return wrongPassword();
    if (next.length < 8) return fail(422, 'invalid_input', 'Use at least 8 characters.');
    me.hash = await hash(next, me.salt);
    save({ ...s, reset: null });
    return new HttpResponse(null, { status: 204 });
  }),

  http.post('/api/me/delete', async ({ request }) => {
    const body = (await request.json()) as Body;
    await delay(500);
    const s = await load(), me = s.accounts.find((a) => a.id === s.sessionId);
    if (!me) return signedOut();
    if (me.email === DEMO_LOGIN.email) return fail(403, 'demo_account', 'The demo account can’t be deleted. Create your own account to try this.');
    if (me.hash !== (await hash(String(body.password ?? ''), me.salt))) return wrongPassword();
    localStorage.removeItem(`demo-trackers:${me.id}`);
    save({ accounts: s.accounts.filter((a) => a !== me), sessionId: null, reset: null });
    return new HttpResponse(null, { status: 204 });
  }),
];

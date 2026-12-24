/**
 * Every request goes through here. With no VITE_API_URL set, src/mocks answers with demo data inside the page.
 * To use the real backend, set VITE_API_URL (for example http://localhost:4000) in .env.local.
 */
const BASE: string = import.meta.env.VITE_API_URL ?? '/api';
export const USING_DEMO_DATA = !import.meta.env.VITE_API_URL;

const send = async (path: string, init: RequestInit) =>
  USING_DEMO_DATA ? (await import('../mocks/server')).answer(BASE + path, init) : fetch(BASE + path, init);

export class ApiError extends Error {
  constructor(public code: string, message: string) { super(message); }
}

export async function api<T>(method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE', path: string, body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await send(path, {
      method,
      credentials: 'include',
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError('offline', 'We couldn’t reach the server. Check your connection and try again.');
  }
  const data = res.status === 204 ? undefined : await res.json().catch(() => undefined);
  if (!res.ok) throw new ApiError(data?.error?.code ?? 'unknown', data?.error?.message ?? 'Something went wrong on our side. Try again in a moment.');
  return data as T;
}

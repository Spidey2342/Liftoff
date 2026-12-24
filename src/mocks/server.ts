import { getResponse } from 'msw';
import { authHandlers } from './auth';
import { trackerHandlers } from './trackers';

const handlers = [...authHandlers, ...trackerHandlers];

// Earlier versions answered from a service worker. Remove it from browsers that still have it.
navigator.serviceWorker?.getRegistrations?.().then((all) => all.forEach((r) => {
  if (/mockServiceWorker|demo-worker-old/.test(r.active?.scriptURL ?? '')) r.unregister();
})).catch(() => {});

/** Answers a request inside the page. Some browsers and in-app browsers block service workers, so the demo doesn't use one. */
export async function answer(path: string, init: RequestInit): Promise<Response> {
  const res = await getResponse(handlers, new Request(new URL(path, location.origin).href, init));
  if (!res) throw new Error(`No demo answer for ${init.method} ${path}`);
  return res;
}

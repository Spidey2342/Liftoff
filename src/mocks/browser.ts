import { setupWorker } from 'msw/browser';
import { oldCrypto } from '../compat';
import { authHandlers } from './auth';
import { trackerHandlers } from './trackers';

const worker = setupWorker(...authHandlers, ...trackerHandlers);
export const start = () => worker.start({ onUnhandledFrame: 'bypass', quiet: true, ...(oldCrypto ? { serviceWorker: { url: '/demo-worker-old.js' } } : {}) });

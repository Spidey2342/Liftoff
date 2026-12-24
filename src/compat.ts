/**
 * Fills in what phones and browsers from about 2021 are missing. Loaded before everything else.
 * Current browsers skip all of it. The styling half is in vite.config.ts and at the end of index.css.
 */
import 'core-js/actual/array/at';
import 'core-js/actual/array/find-last';
import 'core-js/actual/string/at';
import 'core-js/actual/string/replace-all';
import 'core-js/actual/object/has-own';
import 'core-js/actual/promise/with-resolvers';
import 'core-js/actual/url/can-parse';

/** The demo worker runs apart from the page, so it has to be told separately. */
export const oldCrypto = !crypto.randomUUID;
if (oldCrypto) {
  crypto.randomUUID = () => {
    const b = crypto.getRandomValues(new Uint8Array(16));
    b[6] = (b[6] & 15) | 64; b[8] = (b[8] & 63) | 128;
    const h = Array.from(b, (n) => n.toString(16).padStart(2, '0')).join('');
    return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
  };
}

if (!('roundRect' in CanvasRenderingContext2D.prototype)) {
  (CanvasRenderingContext2D.prototype as CanvasRenderingContext2D).roundRect = function (x, y, w, h, radius) {
    const r = Math.min(Number(radius) || 0, w / 2, h / 2);
    this.moveTo(x + r, y);
    this.arcTo(x + w, y, x + w, y + h, r); this.arcTo(x + w, y + h, x, y + h, r);
    this.arcTo(x, y + h, x, y, r); this.arcTo(x, y, x + w, y, r);
    this.closePath();
  };
}

// No <dialog>: treat it as a plain element that opens and closes. index.css places it.
if (!('showModal' in document.createElement('dialog'))) {
  document.documentElement.classList.add('no-dialog');
  const proto = HTMLElement.prototype as unknown as HTMLDialogElement;
  proto.showModal = function () {
    this.setAttribute('open', ''); this.setAttribute('role', 'dialog'); this.setAttribute('aria-modal', 'true');
    this.querySelector<HTMLElement>('input, button')?.focus();
  };
  proto.close = function () { this.removeAttribute('open'); };
  addEventListener('keydown', (e) => { if (e.key === 'Escape') document.querySelector('dialog[open]')?.removeAttribute('open'); });
}

// The demo server mentions this while loading but never uses it here. Without it, Firefox before 102 can't load the demo at all.
if (!('TransformStream' in globalThis)) (globalThis as { TransformStream?: unknown }).TransformStream = class {};

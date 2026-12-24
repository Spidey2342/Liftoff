// Used only by browsers without crypto.randomUUID. Adds it, then runs the normal demo worker.
if (!self.crypto.randomUUID) {
  self.crypto.randomUUID = function () {
    var b = self.crypto.getRandomValues(new Uint8Array(16));
    b[6] = (b[6] & 15) | 64; b[8] = (b[8] & 63) | 128;
    var h = Array.from(b, function (n) { return n.toString(16).padStart(2, '0'); }).join('');
    return h.slice(0, 8) + '-' + h.slice(8, 12) + '-' + h.slice(12, 16) + '-' + h.slice(16, 20) + '-' + h.slice(20);
  };
}
importScripts('/mockServiceWorker.js');

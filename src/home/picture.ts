/** Whether this device can hand a picture straight to another app. */
export const canSendPictures = () => !!navigator.canShare?.({ files: [new File([], 'picture.png', { type: 'image/png' })] });

/** Saves a canvas as a PNG, or opens the share sheet. False if it didn't work. */
export async function sendPicture(canvas: HTMLCanvasElement, name: string, how: 'save' | 'send') {
  try {
    const blob = await new Promise<Blob>((done, no) => canvas.toBlob((b) => (b ? done(b) : no(new Error('No image'))), 'image/png'));
    const file = new File([blob], name, { type: 'image/png' });
    if (how === 'send') { await navigator.share({ files: [file] }); return true; }
    const url = URL.createObjectURL(file);
    Object.assign(document.createElement('a'), { href: url, download: name }).click();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
    return true;
  } catch (e) {
    return e instanceof DOMException && e.name === 'AbortError'; // closing the share sheet is fine
  }
}

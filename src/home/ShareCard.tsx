import { useEffect, useMemo, useRef, useState } from 'react';
import { DownloadSimpleIcon, LockSimpleIcon, ShareNetworkIcon } from '@phosphor-icons/react';
import type { Recap } from '../api/recap';
import { BRAND } from '../lib/brand';
import { toGrid } from '../lib/glyphs';

const W = 1080, H = 1350, PAD = 90, FONT = '"Mona Sans Variable", system-ui, sans-serif';

/** Everything the picture may show. Private trackers are dropped here, before anything is drawn. */
function publicPart(recap: Recap) {
  const rows = recap.trackers.filter((t) => !t.isPrivate && t.days.some(Boolean));
  return { rows: rows.slice(0, 5), squares: rows.reduce((n, t) => n + t.days.filter(Boolean).length, 0), card: recap.cards.find((c) => c.canShare), hidden: recap.trackers.filter((t) => t.isPrivate).length };
}

function paint(canvas: HTMLCanvasElement, part: ReturnType<typeof publicPart>, label: string, color: string) {
  const ctx = canvas.getContext('2d')!;
  canvas.width = W; canvas.height = H;
  const text = (t: string, x: number, y: number, size: number, weight = 600, alpha = 1, room = W - PAD - x) => {
    ctx.font = `${weight} ${size}px ${FONT}`; ctx.fillStyle = `rgb(255 255 255 / ${alpha})`;
    let shown = t;
    while (shown.length > 1 && ctx.measureText(shown).width > room) shown = `${shown.slice(0, -2).trimEnd()}…`;
    ctx.fillText(shown, x, y);
  };
  const square = (x: number, y: number, size: number, fill: string, glow = 0) => {
    ctx.shadowColor = color; ctx.shadowBlur = glow; ctx.fillStyle = fill;
    ctx.beginPath(); ctx.roundRect(x, y, size, size, size * 0.22); ctx.fill(); ctx.shadowBlur = 0;
  };
  const light = (x: number, y: number, r: number, alpha: string) => {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color + alpha); g.addColorStop(1, `${color}00`); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  };
  ctx.fillStyle = '#0b0c0f'; ctx.fillRect(0, 0, W, H);
  light(W * 0.75, 0, 900, '38'); light(W / 2, H + 330, 760, 'ff');

  text(BRAND, PAD, 130, 44, 750);
  ctx.textAlign = 'right'; ctx.font = `500 34px ${FONT}`; ctx.fillStyle = 'rgb(255 255 255 / 0.8)'; ctx.fillText(label, W - PAD, 128); ctx.textAlign = 'left';

  const cell = 36;
  toGrid(String(part.squares)).forEach((row, r) => row.forEach((on, c) => on && square(PAD + c * cell, 210 + r * cell, cell * 0.84, '#fff', 34)));
  text(`${part.squares === 1 ? 'square' : 'squares'} lit in a week`, PAD, 540, 54, 750);

  const size = 62, gap = 12, left = W - PAD - 7 * size - 6 * gap;
  part.rows.forEach((t, i) => {
    const y = 610 + i * (size + gap);
    text(t.name, PAD, y + 43, 34, 600, 1, left - PAD - 30);
    t.days.forEach((v, d) => {
      const x = left + d * (size + gap);
      square(x, y, size, 'rgb(255 255 255 / 0.08)');
      if (v) { ctx.globalAlpha = 0.45 + v * 0.55; square(x, y, size, t.color); ctx.globalAlpha = 1; }
    });
  });
  if (!part.card) return text('Built one square at a time.', PAD, 1160, 40, 600);
  text(`${part.card.big} ${part.card.title}`, PAD, 1070, 50, 750);
  ctx.font = `500 34px ${FONT}`;
  const lines = [''];
  for (const word of part.card.text.split(' ')) {
    const next = `${lines[lines.length - 1]} ${word}`.trim();
    if (ctx.measureText(next).width > W - PAD * 2) lines.push(word); else lines[lines.length - 1] = next;
  }
  lines.slice(0, 4).forEach((line, i) => text(line, PAD, 1130 + i * 46, 34, 500, 0.95));
}

export default function ShareCard({ recap, label, color }: { recap: Recap; label: string; color: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [failed, setFailed] = useState(false);
  const part = useMemo(() => publicPart(recap), [recap]);
  const canSend = useMemo(() => !!navigator.canShare?.({ files: [new File([], 'week.png', { type: 'image/png' })] }), []);
  useEffect(() => {
    let live = true;
    const draw = () => { if (live && canvas.current) paint(canvas.current, part, label, color); };
    draw();
    document.fonts.load(`700 40px ${FONT}`).then(draw, () => {}); // again once the brand font is ready
    return () => { live = false; };
  }, [part, label, color]);

  const file = () => new Promise<File>((done, no) => canvas.current!.toBlob((b) => (b ? done(new File([b], `my-week-${recap.start}.png`, { type: 'image/png' })) : no(new Error('No image'))), 'image/png'));
  async function act(how: 'save' | 'send') {
    setFailed(false);
    try {
      const f = await file();
      if (how === 'send') return await navigator.share({ files: [f] });
      const url = URL.createObjectURL(f);
      Object.assign(document.createElement('a'), { href: url, download: f.name }).click();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
    } catch (e) {
      if (!(e instanceof DOMException && e.name === 'AbortError')) setFailed(true); // closing the share sheet is fine
    }
  }

  const privacy = part.hidden > 0 && <p className="mt-5 flex items-start gap-3 text-white/85"><LockSimpleIcon weight="fill" size={20} className="mt-0.5 shrink-0" aria-hidden />{part.hidden === 1 ? 'Your private tracker isn’t' : `Your ${part.hidden} private trackers aren’t`} in the picture or its count.</p>;
  return (
    <section aria-labelledby="share" className="glass mt-16 grid items-center gap-8 rounded-[2.5rem] p-6 sm:p-10 md:grid-cols-[1fr_20rem] md:gap-12">
      <div>
        <h2 id="share" className="display text-[clamp(1.8rem,3.4vw,2.8rem)]">Show it off</h2>
        {part.rows.length ? (
          <>
            <p className="mt-4 max-w-md text-lg text-white/85">One picture of your week, ready for your status. It’s made on your device and goes nowhere until you send it.</p>
            {privacy}
            <div className="mt-7 flex flex-wrap gap-3">
              {canSend && <button onClick={() => act('send')} className="btn btn-accent"><ShareNetworkIcon weight="fill" size={20} aria-hidden />Share</button>}
              <button onClick={() => act('save')} className={`btn ${canSend ? 'bg-white/12 hover:bg-white/20' : 'btn-accent'}`}><DownloadSimpleIcon weight="bold" size={20} aria-hidden />Save picture</button>
            </div>
            {failed && <p role="alert" className="mt-4 text-[#ff9aab]">The picture didn’t save. Try again.</p>}
          </>
        ) : <p className="mt-4 max-w-md text-lg text-white/85">Only private trackers were logged this week, so there’s nothing to put in a picture. They stay with you.</p>}
      </div>
      {part.rows.length > 0 && <canvas ref={canvas} width={W} height={H} role="img" aria-label={`Picture preview: ${part.squares} squares lit, ${part.rows.map((r) => r.name).join(', ')}`} className="mx-auto w-full max-w-80 rounded-[1.75rem] shadow-[0_30px_90px_-30px_var(--accent)] md:rotate-2" />}
    </section>
  );
}

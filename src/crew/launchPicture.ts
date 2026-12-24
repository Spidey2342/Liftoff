import type { Flight } from '../api/crew';
import { weekLabel } from '../home/week';
import { BRAND } from '../lib/brand';
import { aboard, cellsOf, shapeOf } from './flight';

const W = 1080, H = 1350, FONT = '"Mona Sans Variable", system-ui, sans-serif';

/** The picture has colours and counts, but no names: crewmates haven't agreed to be posted. */
export async function launchPicture(f: Flight) {
  const canvas = document.createElement('canvas'), ctx = canvas.getContext('2d')!, colors = aboard(f).map((r) => r.color);
  canvas.width = W; canvas.height = H;
  await document.fonts.load(`700 40px ${FONT}`).catch(() => {});
  const fill = (color: string, path: Path2D, glow = 0) => { ctx.fillStyle = color; ctx.shadowColor = color; ctx.shadowBlur = glow; ctx.fill(path); ctx.shadowBlur = 0; };
  const text = (t: string, x: number, y: number, size: number, weight: number, align: CanvasTextAlign) => { ctx.font = `${weight} ${size}px ${FONT}`; ctx.textAlign = align; ctx.fillStyle = '#fff'; ctx.fillText(t, x, y); };

  ctx.fillStyle = '#07080a'; ctx.fillRect(0, 0, W, H);
  colors.forEach((c, i) => {
    const x = (W * (i + 0.5)) / colors.length, g = ctx.createRadialGradient(x, H, 0, x, H, 640);
    g.addColorStop(0, `${c}aa`); g.addColorStop(1, `${c}00`); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  });
  ctx.fillStyle = '#fff';
  const scatter = (n: number) => Math.abs(Math.sin(n) * 43758.5453) % 1;
  for (let i = 0; i < 90; i++) { ctx.globalAlpha = 0.15 + (i % 5) * 0.12; ctx.fillRect(scatter(i * 91.3 + 1) * W, scatter(i * 47.7 + 2) * 1000, 3 + (i % 3), 3 + (i % 3)); }
  ctx.globalAlpha = 1;
  text(BRAND, 90, 130, 44, 750, 'left'); text(weekLabel(f.start, f.end), W - 90, 128, 34, 500, 'right');

  const cells = cellsOf(f), s = shapeOf(cells.length), k = Math.min(780 / (s.base + 80), 5.2), hull = new Path2D(s.hull);
  ctx.save(); ctx.translate(W / 2 - (s.w * k) / 2, 210); ctx.scale(k, k);
  s.flames(colors).forEach((t) => fill(t.color, new Path2D(t.d), 60));
  fill('#d9dce3', new Path2D(s.fins)); fill('#6d727d', new Path2D(s.nozzle)); fill('#14161b', hull);
  ctx.strokeStyle = 'rgb(255 255 255 / 0.75)'; ctx.lineWidth = 1.5; ctx.stroke(hull);
  const window = new Path2D(); window.arc(s.window.x, s.window.y, s.window.r, 0, 7);
  fill('#1c1e25', window); ctx.strokeStyle = '#e9ebf0'; ctx.lineWidth = 3; ctx.stroke(window);
  cells.forEach((c, i) => {
    if (!c) return;
    const { x, y } = s.at(i);
    ctx.fillStyle = c.color; ctx.shadowColor = c.color; ctx.shadowBlur = 26; ctx.beginPath(); ctx.roundRect(x, y, s.size, s.size, 5); ctx.fill(); ctx.shadowBlur = 0;
    if (c.ring) for (const [color, line, inset] of [['#0d0e12', 5.5, 2], [c.ring, 3, 1.5]] as const) { ctx.strokeStyle = color; ctx.lineWidth = line; ctx.beginPath(); ctx.roundRect(x + inset, y + inset, s.size - inset * 2, s.size - inset * 2, 4); ctx.stroke(); }
  });
  ctx.restore();
  text(`Flight ${f.number} launched`, W / 2, 1140, 78, 780, 'center');
  text(`${colors.length === 1 ? '1 founder' : `${colors.length} founders`}, ${f.needed} days, one rocket`, W / 2, 1210, 40, 600, 'center');
  return canvas;
}

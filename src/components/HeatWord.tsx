import { useEffect, useRef } from 'react';
import { toGrid } from '../lib/glyphs';

/** A year of days (53 weeks by 7) whose brightest squares spell a word. Reacts to the pointer. */
export default function HeatWord({ text, steadyCols = 0, className = '' }: { text: string; /** Keeps square size steady on phones while the word changes. */ steadyCols?: number; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const first = useRef(text);
  const change = useRef<(word: string) => void>(() => {});

  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext('2d')!;
    const bloom = document.createElement('canvas');
    const bctx = bloom.getContext('2d')!;
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let word = toGrid(first.current);
    let wordCols = word[0].length;
    const pointer = { x: -999, y: -999 };
    let ripple = { x: 0, y: 0, t: -9 };
    let cols = 53, cell = 20, w = 0, h = 0, raf = 0, visible = true;
    // Its own clock, which stops while the page scrolls, so the squares carry on from where they were.
    let clock = 0, last = performance.now(), scrolledAt = -9999, frame = 0, lively = true, color = [77, 255, 106];
    let energy = new Float32Array(0), noise = new Float32Array(0), glow = new Float32Array(0);

    const resize = () => {
      const dpr = Math.min(devicePixelRatio, 2);
      w = canvas.clientWidth;
      cols = w < 700 ? Math.max(steadyCols, wordCols + 4) : Math.max(53, wordCols + 6);
      cell = w / cols;
      h = cell * 7;
      canvas.style.height = `${h}px`;
      canvas.width = w * dpr; canvas.height = h * dpr;
      bloom.width = Math.ceil(w / 14); bloom.height = Math.ceil(h / 14);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      energy = new Float32Array(cols * 7);
      glow = new Float32Array(cols * 7);
      noise = Float32Array.from({ length: cols * 7 }, (_, i) => Math.abs(Math.sin(i * 127.1 + 311.7) * 43758.5453) % 1);
      draw();
    };

    const draw = () => {
      const t = calm ? 99 : clock;
      if (calm || frame++ % 4 === 0) color = (getComputedStyle(canvas).color.match(/[\d.]+/g) ?? ['77', '255', '106']).map(Number);
      const [r, g, b] = color;
      lively = t < 2;
      const off = Math.floor((cols - wordCols) / 2);
      ctx.clearRect(0, 0, w, h);
      for (let c = 0; c < cols; c++) {
        const age = t - 0.25 - c * 0.024; // the year fills in week by week
        for (let row = 0; row < 7; row++) {
          const i = c * 7 + row;
          const x = (c + 0.5) * cell, y = (row + 0.5) * cell;
          const lit = !!word[row][c - off];
          glow[i] = calm ? +lit : glow[i] + (+lit - glow[i]) * 0.14;
          const on = glow[i];
          const near = Math.max(0, 1 - Math.hypot(x - pointer.x, y - pointer.y) / (cell * 3.2));
          const wave = Math.max(0, 1 - Math.abs(Math.hypot(x - ripple.x, y - ripple.y) - (t - ripple.t) * 620) / (cell * 2.2)) * Math.max(0, 1 - (t - ripple.t) / 1.6);
          energy[i] = Math.max(energy[i] * 0.955, near, wave);
          if (energy[i] > 0.02 || Math.abs(+lit - on) > 0.02) lively = true;
          const twinkle = noise[i] > 0.62 ? 0.1 + 0.1 * Math.sin(t * 0.9 + noise[i] * 40) : 0;
          const shown = Math.min(1, Math.max(0, age * 3));
          const level = (on * (0.8 + 0.2 * Math.sin(t * 1.3 + c * 0.28 + row * 0.5)) + (1 - on) * twinkle) * shown;
          const e = energy[i];
          const pop = age > 0 && age < 0.45 && lit ? 1 + Math.sin((age / 0.45) * Math.PI) * 0.35 : 1;
          const size = cell * 0.8 * pop * (1 + e * 0.12);
          const white = Math.min(0.75, e * 0.55 + on * 0.12);
          const mix = (v: number) => Math.round(v + (255 - v) * white);
          ctx.beginPath();
          ctx.roundRect(x - size / 2, y - size / 2, size, size, cell * 0.2);
          ctx.fillStyle = 'rgba(255,255,255,0.055)';
          ctx.fill();
          const alpha = Math.min(1, level + e * 0.85);
          if (alpha > 0.01) { ctx.fillStyle = `rgba(${mix(r)},${mix(g)},${mix(b)},${alpha})`; ctx.fill(); }
        }
      }
      // Cheap glow: shrink the frame, then stretch it back over itself.
      bctx.clearRect(0, 0, bloom.width, bloom.height);
      bctx.drawImage(canvas, 0, 0, bloom.width, bloom.height);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.36;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(bloom, 0, 0, w, h);
      ctx.restore();
    };
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      const scrolling = now - scrolledAt < 140 && clock > 2; // after the opening
      // Full speed only while something moves. The slow twinkle looks the same at 20 a second.
      if (visible && !scrolling && !lively && now - last < 48) return;
      if (visible && !scrolling) { clock += Math.min(0.1, (now - last) / 1000); draw(); }
      last = now;
    };
    const onScroll = () => { scrolledAt = performance.now(); };

    const move = (e: PointerEvent) => {
      const box = canvas.getBoundingClientRect();
      pointer.x = e.clientX - box.left; pointer.y = e.clientY - box.top;
      lively = true;
    };
    const down = (e: PointerEvent) => { move(e); ripple = { x: pointer.x, y: pointer.y, t: clock }; };
    const leave = () => { pointer.x = pointer.y = -999; };
    const ro = new ResizeObserver(resize);
    const io = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; });
    const recolour = () => calm && draw();
    change.current = (next) => {
      word = toGrid(next); wordCols = word[0].length;
      const wanted = w < 700 ? Math.max(steadyCols, wordCols + 4) : Math.max(53, wordCols + 6);
      if (wanted !== cols) resize(); else if (calm) draw();
      lively = true;
    };
    ro.observe(canvas); io.observe(canvas);
    document.documentElement.addEventListener('transitionend', recolour);
    if (!calm) {
      raf = requestAnimationFrame(loop);
      addEventListener('scroll', onScroll, { passive: true });
      canvas.addEventListener('pointermove', move);
      canvas.addEventListener('pointerdown', down);
      canvas.addEventListener('pointerleave', leave);
    }
    return () => {
      cancelAnimationFrame(raf); ro.disconnect(); io.disconnect();
      document.documentElement.removeEventListener('transitionend', recolour);
      removeEventListener('scroll', onScroll);
      canvas.removeEventListener('pointermove', move);
      canvas.removeEventListener('pointerdown', down);
      canvas.removeEventListener('pointerleave', leave);
    };
  }, [steadyCols]);

  useEffect(() => { first.current = text; change.current(text); }, [text]);

  return <canvas ref={ref} role="img" aria-label={`${text}, spelled out in a year of lit squares`} className={`block w-full text-accent ${className}`} />;
}

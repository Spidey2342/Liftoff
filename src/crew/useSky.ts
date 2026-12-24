import { useEffect, useRef, type RefObject } from 'react';

/** Stars streaming past, and squares in the crew's colours falling from the engine. `rocket` is the box around the rocket. */
export function useSky(flying: boolean, colors: string[], rocket: RefObject<HTMLElement | null>, calm: boolean) {
  const canvas = useRef<HTMLCanvasElement>(null), going = useRef(flying);
  useEffect(() => { going.current = flying; }, [flying]);
  const palette = colors.join();
  useEffect(() => {
    const el = canvas.current!, ctx = el.getContext('2d')!, paint = palette.split(',');
    const stars = Array.from({ length: 110 }, () => ({ x: Math.random(), y: Math.random(), z: 0.3 + Math.random() * 0.7 }));
    const bits: { x: number; y: number; vx: number; vy: number; size: number; life: number; color: string }[] = [];
    let speed = 0, last = performance.now(), raf = 0;
    const frame = (now: number) => {
      const dt = Math.max(0, Math.min(0.04, (now - last) / 1000)), w = el.clientWidth, h = el.clientHeight, dpr = Math.min(2, devicePixelRatio);
      last = now;
      if (el.width !== Math.round(w * dpr) || el.height !== Math.round(h * dpr)) { el.width = Math.round(w * dpr); el.height = Math.round(h * dpr); }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h);
      speed += ((going.current && !calm ? 1 : 0) - speed) * dt * 1.4;
      ctx.fillStyle = '#fff';
      for (const s of stars) {
        s.y = (s.y + speed * s.z * dt * 0.9) % 1;
        ctx.globalAlpha = 0.2 + s.z * 0.5; ctx.fillRect(s.x * w, s.y * h, 1 + s.z, 1 + s.z + speed * s.z * 34);
      }
      const box = rocket.current?.getBoundingClientRect();
      if (box && !calm) for (let i = 0; i < 2 && bits.length < 150; i++) {
        bits.push({
          x: box.left + box.width / 2 + (Math.random() - 0.5) * box.height * 0.12, y: box.top + box.height * 0.88, vx: (Math.random() - 0.5) * 150, vy: 150 + Math.random() * 260 + speed * 260,
          size: 5 + Math.random() * 9, life: 1, color: paint[Math.floor(Math.random() * paint.length)],
        });
      }
      for (let i = bits.length - 1; i >= 0; i--) {
        const b = bits[i];
        b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt * (going.current ? 1.9 : 0.75); // gone before they reach the words
        if (b.life <= 0 || b.y > h) { bits.splice(i, 1); continue; }
        ctx.globalAlpha = b.life; ctx.fillStyle = b.color; ctx.fillRect(b.x, b.y, b.size, b.size);
      }
      ctx.globalAlpha = 1;
      if (!calm) raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [palette, rocket, calm]);
  return canvas;
}

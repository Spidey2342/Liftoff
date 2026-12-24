import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useMotionValueEvent, useScroll } from 'motion/react';
import RocketMark from '../components/RocketMark';
import { useDemo, useReducedMotionFlag } from '../lib/demo';

const STAGES = [
  { at: 0, title: 'Your goals are the fuel.', text: 'You get one rocket. Everything you track helps power it.' },
  { at: 0.3, title: 'Each check-in gives it a push.', text: 'Calls made, cedis saved, runs finished. They all count towards the climb.' },
  { at: 0.58, title: 'Lower can be better too.', text: 'Set a limit on spending or coffee and the rocket rewards you for staying under it.' },
  { at: 0.84, title: 'Hit your goals, reach orbit.', text: 'Then pick a new destination and go again.' },
];

export default function Rocket() {
  const { selected } = useDemo();
  const calm = useReducedMotionFlag();
  const section = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const color = useRef(selected.color);
  color.current = selected.color;
  const [stage, setStage] = useState(0);
  const [failed, setFailed] = useState(false);
  const { scrollYProgress } = useScroll({ target: section, offset: ['start start', 'end end'] });
  useMotionValueEvent(scrollYProgress, 'change', (v) => setStage(STAGES.reduce((found, s, i) => (v >= s.at ? i : found), 0)));

  useEffect(() => {
    let stop = () => {};
    let gone = false, started = false, near = false;
    const io = new IntersectionObserver(async ([entry]) => {
      near = entry.isIntersecting;
      if (!near || started) return;
      started = true;
      try {
        const { createRocketScene } = await import('../lib/rocketScene');
        if (gone) return;
        const view = createRocketScene(canvas.current!, calm);
        let raf = 0, last = performance.now();
        const loop = (now: number) => {
          const dt = Math.min(0.05, Math.max(0, (now - last) / 1000)) /* the first frame can predate setup */; last = now;
          if (near) view.frame(scrollYProgress.get(), dt, now / 1000, color.current);
          raf = requestAnimationFrame(loop);
        };
        raf = requestAnimationFrame(loop);
        stop = () => { cancelAnimationFrame(raf); view.dispose(); };
      } catch (error) {
        console.warn('3D rocket unavailable, showing the flat one', error);
        if (!gone) setFailed(true);
      }
    }, { rootMargin: '600px 0px' });
    io.observe(section.current!);
    return () => { gone = true; io.disconnect(); stop(); };
  }, [calm, scrollYProgress]);

  const s = STAGES[stage];
  return (
    <section ref={section} id="rocket" className="relative h-[380vh]">
      <div className="sticky top-0 h-svh overflow-hidden">
        <canvas ref={canvas} aria-hidden className={`absolute inset-0 size-full ${failed ? 'hidden' : ''}`} />
        {failed && <RocketMark className="absolute top-1/3 right-[8%] w-[40vw] [transform:rotate(-60deg)]" />}
        <div aria-hidden className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-ink to-transparent" />
        <div aria-hidden className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-ink to-transparent" />
        <div className="shell relative flex h-full items-end pb-16 lg:items-center lg:pb-0">
          <div className="flex gap-6 sm:gap-8">
            <div aria-hidden className="relative w-1.5 shrink-0 overflow-hidden rounded-full bg-white/12">
              <motion.div className="absolute inset-0 origin-bottom rounded-full bg-accent shadow-[0_0_20px_var(--accent)]" style={{ scaleY: scrollYProgress }} />
            </div>
            <div className="grid min-h-52 max-w-[34rem] content-center sm:min-h-72">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div key={stage} initial={{ opacity: 0, y: 36 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -28 }} transition={{ duration: 0.28, ease: [0.2, 0.8, 0.2, 1] }}>
                  <h2 className="display text-[clamp(2.1rem,4.7vw,4.1rem)]">{s.title}</h2>
                  <p className="mt-5 max-w-md text-lg text-white/85">{s.text}</p>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

import { fade } from '../lib/color';
import { useRef } from 'react';
import { ArrowDownIcon } from '@phosphor-icons/react';
import { motion, useReducedMotion, useScroll, useSpring, useTransform } from 'motion/react';
import AppPreview from '../components/AppPreview';
import HeatWord from '../components/HeatWord';
import { BRAND } from '../lib/brand';
import { goTo, useDemo } from '../lib/demo';

const rise = { hidden: { y: '115%', rotate: 3 }, shown: (i: number) => ({ y: 0, rotate: 0, transition: { delay: 0.1 + i * 0.12, type: 'spring' as const, bounce: 0.18, duration: 1.1 } }) };

export default function Hero() {
  const { trackers } = useDemo();
  const calm = useReducedMotion();
  const stage = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: stage, offset: ['start end', 'start 0.2'] });
  const p = useSpring(scrollYProgress, { stiffness: 120, damping: 26 });
  const rotateX = useTransform(p, [0, 1], [calm ? 0 : 20, 0]);
  const scale = useTransform(p, [0, 1], [calm ? 1 : 0.92, 1]);

  return (
    <section id="top" className="relative overflow-x-clip pt-28 sm:pt-36">
      <div className="shell grid items-end gap-7 lg:grid-cols-[1fr_22rem] lg:gap-10">
        <h1 aria-label="Every win lights a square." className="display text-[clamp(2.65rem,7.1vw,6.4rem)]">
          {['Every win', 'lights a square.'].map((line, i) => (
            <span key={line} className="-mb-[0.14em] block overflow-hidden pb-[0.16em]">
              <motion.span className="block origin-bottom-left lg:whitespace-nowrap" variants={rise} custom={i} initial="hidden" animate="shown">{line}</motion.span>
            </span>
          ))}
        </h1>
        <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.45, duration: 0.8, ease: [0.2, 0.8, 0.2, 1] }} className="pb-2">
          <p className="max-w-md text-lg leading-relaxed text-white/80">Track money, goals, health and the silly stuff. One tap logs it, and your rocket climbs.</p>
          <button onClick={() => goTo('preview')} className="btn btn-accent mt-5">Try it right here<ArrowDownIcon weight="bold" size={18} aria-hidden /></button>
        </motion.div>
      </div>

      <HeatWord text={BRAND} className="mt-9 sm:mt-11" />

      <div ref={stage} id="preview" className="shell relative scroll-mt-24 pt-8 pb-10 [perspective:1600px] sm:pt-10">
        {/* Coloured light behind the window, so the glass has something to bend. */}
        <div aria-hidden className="pointer-events-none absolute -inset-x-40 -inset-y-10">
          {trackers.map((t, i) => (
            <span key={i} className="absolute size-[46rem] rounded-full transition-[--blob] duration-700"
              style={{ left: `${[2, 52, 20, 62][i]}%`, top: `${[-14, -8, 40, 38][i]}%`, background: `radial-gradient(closest-side, ${fade(t.color, 42)}, transparent)` }} />
          ))}
        </div>
        <motion.div style={{ rotateX, scale, transformOrigin: '50% 0%', willChange: 'transform' }}><AppPreview /></motion.div>
      </div>
    </section>
  );
}

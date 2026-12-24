import { useRef, type CSSProperties } from 'react';
import { motion, useReducedMotion, useScroll, useSpring, useTransform, type MotionValue } from 'motion/react';
import PixelText from '../components/PixelText';

const CARDS = [
  { big: '23', color: '#ff8a3d', title: 'coffees, 4 closed deals', text: 'We’re not saying they’re linked. We’re just putting them on the same card.' },
  { big: '47', color: '#4dff6a', title: 'squares lit this week', text: 'Tuesday did most of the work. Sunday sent its apologies.' },
  { big: '8', color: '#ff5470', title: 'days of running in a row', text: 'Your longest streak yet. Your trainers have asked for a word.' },
];

function Card({ card, i, open }: { card: (typeof CARDS)[number]; i: number; open: MotionValue<number> }) {
  const side = i - 1;
  const x = useTransform(open, [0, 1], [`${side * -92}%`, '0%']);
  const rotate = useTransform(open, [0, 1], [side * 11 - 4, side * 2.5]);
  const y = useTransform(open, [0, 1], [side * 26, Math.abs(side) * 18]);
  return (
    <motion.li style={{ x, y, rotate, zIndex: 3 - i }} className="max-md:!transform-none">
      <motion.article whileHover={{ y: -14, scale: 1.02 }} transition={{ type: 'spring', bounce: 0.4 }}
        className="glass glass-blur pool flex min-h-[24rem] flex-col rounded-[2.25rem] p-7 md:aspect-[3/4.1] md:min-h-0 lg:p-9" style={{ '--c': card.color } as CSSProperties}>
        <PixelText text={card.big} className="h-28 self-start lg:h-36" />
        <h3 className="mt-auto text-2xl leading-tight font-bold [text-wrap:balance]">{card.title}</h3>
        <p className="mt-3 pb-10 text-white/90">{card.text}</p>
      </motion.article>
    </motion.li>
  );
}

export default function Recap() {
  const ref = useRef<HTMLElement>(null);
  const calm = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 0.75', 'center 0.55'] });
  const spring = useSpring(scrollYProgress, { stiffness: 110, damping: 20 });
  const still = useTransform(scrollYProgress, () => 1);
  return (
    <section ref={ref} id="recap" className="shell scroll-mt-24 py-24 sm:py-36">
      <div className="grid gap-5 lg:grid-cols-[1.5fr_1fr] lg:items-end">
        <h2 className="display text-[clamp(2.2rem,5.2vw,4.5rem)]">Your week, with commentary.</h2>
        <p className="max-w-md text-lg text-white/80">A recap lands every week with the numbers that matter, and a few that really don’t.</p>
      </div>
      <ul className="mt-14 grid gap-5 md:grid-cols-3 md:gap-6">{CARDS.map((c, i) => <Card key={c.big} card={c} i={i} open={calm ? still : spring} />)}</ul>
    </section>
  );
}

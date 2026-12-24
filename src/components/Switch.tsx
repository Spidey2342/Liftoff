import { motion } from 'motion/react';

/** The sliding part only. The button around it carries role="switch". */
export default function Switch({ on }: { on: boolean }) {
  return (
    <span aria-hidden className={`flex h-8 w-14 shrink-0 items-center rounded-full p-1 transition-colors ${on ? 'justify-end bg-accent' : 'justify-start bg-black/60'}`}>
      <motion.span layout transition={{ type: 'spring', bounce: 0.3, duration: 0.4 }} className="size-6 rounded-full bg-white" />
    </span>
  );
}

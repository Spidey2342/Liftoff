import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { motion } from 'motion/react';
import HeatWord from '../components/HeatWord';
import Logo from '../components/Logo';
import { USING_DEMO_DATA } from '../api/client';

export default function AuthLayout({ word, title, intro, children, footer }: { word: string; title: string; intro?: ReactNode; children: ReactNode; footer?: ReactNode }) {
  return (
    <main className="relative min-h-svh overflow-x-clip pb-12">
      <title>{title}</title>
      <header className="shell flex min-h-20 items-center"><Link to="/" aria-label="Home" className="flex min-h-11 items-center"><Logo /></Link></header>
      <HeatWord text={word} steadyCols={45} />
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-24 mx-auto h-[44rem] max-w-5xl" style={{ background: 'radial-gradient(closest-side, color-mix(in oklab, var(--accent) 26%, transparent), transparent)' }} />
      <motion.div initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} transition={{ type: 'spring', bounce: 0.2, duration: 0.8 }}
        className="glass glass-blur mx-auto mt-5 w-[min(29rem,100%-2rem)] rounded-[2.25rem] p-6 sm:p-9">
        <h1 className="display text-[2rem] sm:text-[2.4rem]">{title}</h1>
        {intro && <p className="mt-3 text-white/80">{intro}</p>}
        <div className="mt-6">{children}</div>
      </motion.div>
      {footer && <p className="relative mt-6 px-5 text-center text-white/80">{footer}</p>}
      {USING_DEMO_DATA && <p className="relative mx-auto mt-4 max-w-md px-5 text-center text-sm text-muted">Demo mode: accounts are saved in this browser only, so don’t use a real password.</p>}
    </main>
  );
}
export const textLink = 'font-semibold text-white underline decoration-accent decoration-2 underline-offset-4 hover:text-accent';

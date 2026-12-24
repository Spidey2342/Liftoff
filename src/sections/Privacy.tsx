import { useState } from 'react';
import { EyeIcon, EyeSlashIcon, UsersThreeIcon } from '@phosphor-icons/react';
import { motion } from 'motion/react';
import HeatGrid from '../components/HeatGrid';
import { PACKS, heatOf } from '../lib/trackers';

const HIDDEN = [PACKS.money.trackers[1], PACKS.health.trackers[2]];

export default function Privacy() {
  const [open, setOpen] = useState(false);
  return (
    <section id="privacy" className="shell grid scroll-mt-24 gap-4 pb-24 sm:pb-36 lg:grid-cols-[1.7fr_1fr]">
      <article className="glass rounded-[2.5rem] p-7 sm:p-10">
        <h2 className="display text-[clamp(2rem,3.8vw,3.2rem)]">Money and health start private.</h2>
        <p className="mt-4 max-w-lg text-lg text-white/80">Nobody sees them unless you decide to share.</p>
        <div className="mt-8 grid gap-3 sm:grid-cols-2">
          {HIDDEN.map((t) => (
            <div key={t.id} className="glass tint relative overflow-hidden rounded-[1.75rem] p-4" style={{ '--c': t.color } as React.CSSProperties}>
              <p className="flex items-center gap-2 font-semibold"><t.icon weight="fill" size={19} color={t.color} aria-hidden />{t.name}</p>
              <motion.div className="mt-3" initial={false} animate={{ filter: open ? 'blur(0px)' : 'blur(11px)', scale: open ? 1 : 1.04 }} transition={{ duration: 0.5 }} aria-hidden={!open}>
                <HeatGrid heat={heatOf(t)} color={t.color} label={`${t.name}: sample activity`} />
              </motion.div>
            </div>
          ))}
        </div>
        <button aria-pressed={open} onClick={() => setOpen(!open)} className="btn mt-6 bg-white/12 hover:bg-white/20">
          {open ? <EyeSlashIcon weight="fill" size={20} aria-hidden /> : <EyeIcon weight="fill" size={20} aria-hidden />}{open ? 'Hide them again' : 'Reveal the sample'}
        </button>
      </article>
      <article className="glass pool flex flex-col rounded-[2.5rem] p-7 sm:p-10" style={{ '--c': '#a99bff' } as React.CSSProperties}>
        <UsersThreeIcon weight="fill" size={46} color="#a99bff" aria-hidden />
        <h2 className="mt-auto pt-16 text-3xl leading-tight font-bold">Built for one. Better with friends, soon.</h2>
        <p className="mt-4 pb-14 text-lg text-white/90">It works on your own from day one. Crews come next: up to six founders sharing one rocket, and it only launches when everyone keeps their promise.</p>
      </article>
    </section>
  );
}

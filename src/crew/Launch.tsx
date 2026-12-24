import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { DownloadSimpleIcon, ShareNetworkIcon } from '@phosphor-icons/react';
import { motion, useReducedMotion } from 'motion/react';
import type { Flight } from '../api/crew';
import { canSendPictures, sendPicture } from '../home/picture';
import CrewRocket from './CrewRocket';
import { aboard, cellsOf, firstName, glow } from './flight';
import { launchPicture } from './launchPicture';
import { useSky } from './useSky';

/** The full-screen moment when the last square lands. */
export default function Launch({ flight, onClose }: { flight: Flight; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null), rocket = useRef<HTMLDivElement>(null);
  const calm = !!useReducedMotion();
  const [flying, setFlying] = useState(calm), [failed, setFailed] = useState(false), [canSend] = useState(canSendPictures);
  const crew = aboard(flight), colors = crew.map((r) => r.color);
  const sky = useSky(flying, colors, rocket, calm);
  useEffect(() => {
    if (!dialog.current!.open) dialog.current!.showModal();
    const timer = setTimeout(() => setFlying(true), 1500); // engines first, then up
    return () => clearTimeout(timer);
  }, []);
  async function share() {
    setFailed(false);
    setFailed(!(await sendPicture(await launchPicture(flight), `flight-${flight.number}.png`, canSend ? 'send' : 'save')));
  }
  const rise = (delay: number) => ({ initial: calm ? (false as const) : { opacity: 0, y: 40 }, animate: flying ? { opacity: 1, y: 0 } : { opacity: 0, y: 40 }, transition: { delay: calm || !flying ? 0 : delay, type: 'spring' as const, bounce: 0.25, duration: 0.8 } });

  return createPortal(
    <dialog ref={dialog} aria-labelledby="launch-title" onClose={onClose} className="launch m-0 h-svh max-h-none w-full max-w-none overflow-hidden bg-[#050507] text-white backdrop:bg-black">
      <div aria-hidden className="absolute inset-x-0 bottom-0 h-3/4" style={{ background: glow(colors.map((color) => ({ color, strength: 45 }))) }} />
      <canvas ref={sky} aria-hidden className="absolute inset-0 size-full" />
      <div className="relative flex h-full flex-col items-center px-5 pt-6 pb-8 text-center">
        <motion.div ref={rocket} className="min-h-0 flex-1" initial={calm ? false : { y: '52vh' }} animate={flying ? { y: '0vh', x: 0 } : { x: [0, -3, 3, -2, 2, 0] }}
          transition={flying ? { duration: 2.1, ease: [0.55, 0, 0.15, 1] } : { duration: 0.22, repeat: Infinity }}>
          <CrewRocket cells={cellsOf(flight)} colors={colors} burning className="h-full max-w-[80vw]" />
        </motion.div>
        <motion.h2 id="launch-title" {...rise(1.1)} className="display mt-3 text-[clamp(2.4rem,7vw,5.5rem)]">Flight {flight.number} is up</motion.h2>
        <motion.p {...rise(1.25)} className="mt-3 max-w-2xl text-lg text-white/90">{flight.gifts.length ? `You got each other there: ${flight.needed} days of showing up, ${flight.gifts.length === 1 ? 'one' : flight.gifts.length} of them given to a crewmate.` : crew.length > 1 ? `All ${crew.length} of you kept your promise. That’s ${flight.needed} days of showing up.` : `You kept your promise: ${flight.needed} days of showing up.`}</motion.p>
        <motion.ul {...rise(1.4)} className="mt-5 flex flex-wrap justify-center gap-x-5 gap-y-2 font-semibold">
          {crew.map((r) => <li key={r.memberId} className="flex items-center gap-2"><span className="size-4 rounded-[5px]" style={{ background: r.color, boxShadow: `0 0 14px ${r.color}` }} aria-hidden />{firstName(r)}</li>)}
        </motion.ul>
        <motion.div {...rise(1.6)} className="mt-7 flex flex-wrap justify-center gap-3">
          <button onClick={share} className="btn bg-white text-[#07090a]">{canSend ? <><ShareNetworkIcon weight="fill" size={20} aria-hidden />Share the launch</> : <><DownloadSimpleIcon weight="bold" size={20} aria-hidden />Save picture</>}</button>
          <button onClick={() => { dialog.current?.close(); onClose(); }} className="btn bg-white/14 hover:bg-white/24">Close</button>
        </motion.div>
        {failed && <p role="alert" className="mt-3 text-[#ff9aab]">The picture didn’t save. Try again.</p>}
      </div>
    </dialog>, document.body);
}

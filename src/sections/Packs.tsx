import { Link } from 'react-router';
import { useSession } from '../auth/useAuth';
import PackGrid from '../components/PackGrid';
import { BRAND } from '../lib/brand';
import { goTo, useDemo } from '../lib/demo';

export default function Packs() {
  const { loadPack } = useDemo();
  const { user } = useSession();
  return (
    <>
      <section id="packs" className="shell pb-24 sm:pb-32">
        <h2 className="display mx-auto max-w-4xl text-center text-[clamp(2.5rem,7vw,6rem)]">Pick a pack and go.</h2>
        <p className="mx-auto mt-5 max-w-lg text-center text-lg text-white/80">Each one loads into the preview with four trackers ready to tap.</p>
        <PackGrid arrow="up" onPick={(id) => { loadPack(id); goTo('preview'); }} />
        <div className="mt-14 text-center"><Link to={user ? '/app' : '/sign-up'} className="btn btn-accent min-h-15 px-9 text-lg">{user ? 'Open your trackers' : 'Create your account'}</Link></div>
      </section>
      <footer className="shell flex flex-wrap items-center justify-between gap-4 border-t border-white/10 py-8 text-sm text-muted">
        <span className="figure text-base text-white">{BRAND}</span>
        <span>A goal tracker that feels like a game.</span>
      </footer>
    </>
  );
}

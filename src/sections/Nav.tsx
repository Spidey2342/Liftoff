import { Link } from 'react-router';
import { useSession } from '../auth/useAuth';
import Logo from '../components/Logo';
import { goTo } from '../lib/demo';

const LINKS = [['trackers', 'Trackers'], ['rocket', 'Rocket'], ['recap', 'Recap'], ['privacy', 'Privacy']];

export default function Nav() {
  const { user } = useSession();
  return (
    <header className="fixed inset-x-0 top-3 z-50 sm:top-5">
      <nav aria-label="Main" className="shell glass flex bg-[#0f1013]/90 items-center gap-2 rounded-full py-2 pr-2 pl-5">
        <a href="#top" aria-label="Back to top" className="mr-auto flex min-h-11 items-center"><Logo /></a>
        <div className="hidden gap-1 md:flex">
          {LINKS.map(([id, label]) => <a key={id} href={`#${id}`} onClick={(e) => { e.preventDefault(); goTo(id); }} className="flex min-h-11 items-center rounded-full px-4 text-[0.95rem] text-white/80 transition-colors hover:bg-white/8 hover:text-white">{label}</a>)}
        </div>
        {user ? <Link to="/app" className="btn min-h-11 bg-white px-5 text-[0.95rem] text-[#0b0c0e]">Open app</Link> : (
          <>
            <Link to="/sign-in" className="flex min-h-11 items-center rounded-full px-3 text-[0.95rem] font-semibold whitespace-nowrap hover:bg-white/8 sm:px-4">Sign in</Link>
            <Link to="/sign-up" className="btn min-h-11 bg-white px-5 text-[0.95rem] text-[#0b0c0e]">Sign up</Link>
          </>
        )}
      </nav>
    </header>
  );
}

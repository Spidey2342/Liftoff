import { CalendarDotsIcon, GearSixIcon, HouseIcon, TrophyIcon, UsersThreeIcon } from '@phosphor-icons/react';
import { motion } from 'motion/react';
import { Link, NavLink, Outlet } from 'react-router';
import Logo from '../components/Logo';

const PAGES = [{ to: '/app', label: 'Home', icon: HouseIcon }, { to: '/app/crew', label: 'Crew', icon: UsersThreeIcon }, { to: '/app/rewards', label: 'Rewards', icon: TrophyIcon }, { to: '/app/recap', label: 'Recap', icon: CalendarDotsIcon }];

/** Header and navigation shared by the app's screens. On phones the navigation moves to the bottom, near your thumb. */
export default function AppShell() {
  return (
    <div className="shell min-h-svh pb-36 sm:pb-28">
      <header className="flex min-h-20 items-center justify-between gap-4">
        <Link to="/" aria-label="Back to the website" className="flex min-h-11 items-center"><Logo /></Link>
        <nav aria-label="App" className="glass glass-blur z-40 flex rounded-full p-1.5 max-sm:rounded-[1.75rem] max-sm:fixed max-sm:inset-x-0 max-sm:bottom-4 max-sm:mx-auto max-sm:w-max max-sm:bg-[#15161a]/85">
          {PAGES.map((p) => (
            <NavLink key={p.to} to={p.to} end className={({ isActive }) => `relative flex min-h-11 items-center gap-1.5 rounded-full px-3 font-semibold transition-colors max-sm:min-w-18 max-sm:flex-col max-sm:justify-center max-sm:gap-0.5 max-sm:rounded-[1.4rem] max-sm:py-1.5 max-sm:text-[0.8rem] md:gap-2 md:px-5 ${isActive ? 'text-[#0b0c0e]' : 'text-white/80 hover:text-white'}`}>
              {({ isActive }) => (
                <>
                  {isActive && <motion.span layoutId="app-nav" className="absolute inset-0 rounded-[inherit] bg-white" transition={{ type: 'spring', bounce: 0.25, duration: 0.5 }} />}
                  <p.icon weight="fill" size={19} className="relative" aria-hidden /><span className="relative">{p.label}</span>
                </>
              )}
            </NavLink>
          ))}
        </nav>
        <NavLink to="/app/settings" aria-label="Settings" className={({ isActive }) => `btn min-h-11 px-3.5 text-[0.95rem] md:px-5 ${isActive ? 'bg-white text-[#0b0c0e]' : 'bg-white/12 hover:bg-white/20'}`}>
          <GearSixIcon size={20} weight="fill" aria-hidden /><span className="max-md:hidden">Settings</span>
        </NavLink>
      </header>
      <main><Outlet /></main>
    </div>
  );
}

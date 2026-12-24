import type { ReactNode } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router';
import { useSession } from './useAuth';

function Waiting({ children }: { children?: ReactNode }) {
  return <div role="status" className="grid min-h-svh place-content-center justify-items-center gap-4 text-center">{children ?? <span className="sr-only">Loading</span>}</div>;
}

/** Only signed-in people get through. Everyone else signs in first, then lands back where they were going
 * (except Settings, which is where people sign out). */
export function RequireUser() {
  const { user, isLoading, failed, retry } = useSession();
  const { pathname } = useLocation();
  if (isLoading) return <Waiting />;
  if (failed) return <Waiting><p className="text-lg">We couldn’t load your account.</p><button onClick={() => retry()} className="btn btn-accent">Try again</button></Waiting>;
  return user ? <Outlet /> : <Navigate to="/sign-in" replace state={pathname === '/app/settings' ? null : { from: pathname }} />;
}

/** Sign-in and sign-up pages, which make no sense once you are in. */
export function GuestOnly() {
  const { user, isLoading } = useSession();
  const from = (useLocation().state as { from?: string } | null)?.from;
  if (isLoading) return <Waiting />;
  return user ? <Navigate to={from ?? '/app'} replace /> : <Outlet />;
}

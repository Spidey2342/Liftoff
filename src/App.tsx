import { useEffect } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router';
import { GuestOnly, RequireUser } from './auth/guards';
import AppShell from './home/AppShell';
import AppHome from './pages/AppHome';
import Crew from './pages/Crew';
import ForgotPassword from './pages/ForgotPassword';
import Landing from './pages/Landing';
import Recap from './pages/Recap';
import ResetPassword from './pages/ResetPassword';
import Rewards from './pages/Rewards';
import Settings from './pages/Settings';
import SignIn from './pages/SignIn';
import SignUp from './pages/SignUp';
import TrackerForm from './pages/TrackerForm';

const cache = new QueryClient({ defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: false } } });

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => { scrollTo({ top: 0, behavior: 'instant' }); }, [pathname]);
  return null;
}

export default function App() {
  return (
    <QueryClientProvider client={cache}>
      <BrowserRouter>
        <ScrollToTop />
        <Routes>
          <Route index element={<Landing />} />
          <Route element={<GuestOnly />}>
            <Route path="sign-up" element={<SignUp />} />
            <Route path="sign-in" element={<SignIn />} />
            <Route path="forgot-password" element={<ForgotPassword />} />
          </Route>
          <Route path="reset-password" element={<ResetPassword />} />
          <Route element={<RequireUser />}>
            <Route path="app" element={<AppShell />}><Route index element={<AppHome />} /><Route path="crew" element={<Crew />} /><Route path="rewards" element={<Rewards />} /><Route path="recap" element={<Recap />} /><Route path="settings" element={<Settings />} /></Route>
            <Route path="app/trackers/new" element={<TrackerForm />} />
            <Route path="app/trackers/:id" element={<TrackerForm />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  );
}

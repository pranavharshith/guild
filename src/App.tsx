import React, { useEffect, useLayoutEffect, useState } from 'react';
import { HashRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { GuildProvider, useGuild } from './context/GuildContext';
import { Layout } from './components/layout/Layout';
import { HomePage } from './pages/HomePage';
import { GuildHallPage } from './pages/GuildHallPage';
import { QuestsPage } from './pages/QuestsPage';
import { ProjectsPage } from './pages/ProjectsPage';
import { EventsPage } from './pages/EventsPage';
import { MembersPage } from './pages/MembersPage';
import { RanksPage } from './pages/RanksPage';
import { JoinPage } from './pages/JoinPage';
import { MyBasePage } from './pages/MyBasePage';

const ScrollToTop: React.FC = () => {
  const { pathname, hash, key } = useLocation();
  useLayoutEffect(() => {
    const resetScroll = () => {
      window.scrollTo(0, 0);
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
    };
    resetScroll();
    const raf = requestAnimationFrame(resetScroll);
    return () => cancelAnimationFrame(raf);
  }, [pathname, hash, key]);
  return null;
};

const AppRoutes: React.FC = () => {
  const {
    authLoading,
    currentUser,
    passwordRecoveryMode,
    justConfirmedSignup,
    clearConfirmedSignup,
  } = useGuild();
  const { pathname } = useLocation();
  const [hasAuthCallback] = useState<boolean>(() =>
    typeof window !== 'undefined' &&
    (window.location.hash.includes('access_token=') ||
      window.location.hash.includes('type=recovery') ||
      window.location.hash.includes('type=signup') ||
      window.location.hash.includes('type=email') ||
      window.location.hash.includes('error_description=') ||
      window.location.search.includes('code=')),
  );

  useEffect(() => {
    if (!authLoading && justConfirmedSignup && currentUser && pathname === '/my-base') {
      clearConfirmedSignup();
    }
  }, [authLoading, justConfirmedSignup, currentUser, pathname, clearConfirmedSignup]);

  // Wait for Supabase to exchange URL tokens/code BEFORE HashRouter fallback overwrites window.location.hash
  if (authLoading && hasAuthCallback) {
    return (
      <div className="max-w-lg mx-auto px-4 py-20 text-center">
        <div className="guild-brutal-card p-8 bg-white space-y-3">
          <div className="w-10 h-10 mx-auto rounded-full border-4 border-[#185ADB] border-t-transparent animate-spin" />
          <h1 className="font-display font-black text-2xl text-[#162447]">
            Verifying your Guild Base session...
          </h1>
          <p className="text-sm text-[#475569]">
            Completing authentication and loading your Guild Passport.
          </p>
        </div>
      </div>
    );
  }

  if (passwordRecoveryMode && pathname !== '/join') {
    return <Navigate to="/join" replace />;
  }

  if (!authLoading && justConfirmedSignup && currentUser && pathname !== '/my-base') {
    return <Navigate to="/my-base" replace />;
  }

  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/guild-hall" element={<GuildHallPage />} />
      <Route path="/quests" element={<QuestsPage />} />
      <Route path="/projects" element={<ProjectsPage />} />
      <Route path="/events" element={<EventsPage />} />
      <Route path="/members" element={<MembersPage />} />
      <Route path="/ranks" element={<RanksPage />} />
      <Route path="/join" element={<JoinPage />} />
      <Route path="/my-base" element={<MyBasePage />} />
      <Route path="*" element={<Navigate to={passwordRecoveryMode ? '/join' : '/'} replace />} />
    </Routes>
  );
};

export function App() {
  return (
    <GuildProvider>
      <HashRouter>
        <ScrollToTop />
        <Layout>
          <AppRoutes />
        </Layout>
      </HashRouter>
    </GuildProvider>
  );
}

export default App;

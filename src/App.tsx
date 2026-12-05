import React, { useLayoutEffect } from 'react';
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
  const { passwordRecoveryMode } = useGuild();
  const { pathname } = useLocation();

  if (passwordRecoveryMode && pathname !== '/join') {
    return <Navigate to="/join" replace />;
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
      {/* Handle Supabase OAuth/confirmation/recovery fragments safely instead of rendering a blank page */}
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

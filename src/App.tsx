import React, { useLayoutEffect } from 'react';
import { HashRouter, Route, Routes, useLocation } from 'react-router-dom';
import { GuildProvider } from './context/GuildContext';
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

export function App() {
  return (
    <GuildProvider>
      <HashRouter>
        <ScrollToTop />
        <Layout>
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
          </Routes>
        </Layout>
      </HashRouter>
    </GuildProvider>
  );
}

export default App;

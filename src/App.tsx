import React, { Component, Suspense, lazy, useEffect, useLayoutEffect, useState } from 'react';
import { HashRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { GuildProvider, useGuild } from './context/GuildContext';
import { Layout } from './components/layout/Layout';
import { HomePage } from './pages/HomePage';
import { GuildLoadingCard } from './components/ui/GuildLoaders';

const GuildHallPage = lazy(() =>
  import('./pages/GuildHallPage').then((m) => ({ default: m.GuildHallPage })),
);
const QuestsPage = lazy(() => import('./pages/QuestsPage').then((m) => ({ default: m.QuestsPage })));
const ProjectsPage = lazy(() =>
  import('./pages/ProjectsPage').then((m) => ({ default: m.ProjectsPage })),
);
const EventsPage = lazy(() => import('./pages/EventsPage').then((m) => ({ default: m.EventsPage })));
const MembersPage = lazy(() =>
  import('./pages/MembersPage').then((m) => ({ default: m.MembersPage })),
);
const RanksPage = lazy(() => import('./pages/RanksPage').then((m) => ({ default: m.RanksPage })));
const JoinPage = lazy(() => import('./pages/JoinPage').then((m) => ({ default: m.JoinPage })));
const MyBasePage = lazy(() => import('./pages/MyBasePage').then((m) => ({ default: m.MyBasePage })));

class AppErrorBoundary extends Component<
  { children: React.ReactNode },
  { hasError: boolean; message: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error.message || 'Unexpected rendering error' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="max-w-lg mx-auto px-4 py-20 text-center">
          <div className="guild-brutal-card p-8 bg-white space-y-4">
            <h1 className="font-display font-black text-2xl text-[#162447]">
              Something went sideways in Guild Base
            </h1>
            <p className="text-sm text-[#475569]">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="guild-pill-btn bg-[#185ADB] text-white px-6 py-2.5 text-sm border-2 border-[#162447]"
            >
              Reload Guild Base
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const PageLoader: React.FC = () => (
  <GuildLoadingCard
    title="Opening Guild Base..."
    subtitle="Preparing routes, live widgets, and community modules."
    progressLabel="Loading Guild Base module..."
  />
);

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
    lastError,
  } = useGuild();
  const { pathname } = useLocation();
  const [hasAuthCallback] = useState<boolean>(() =>
    typeof window !== 'undefined' &&
    (window.location.hash.includes('access_token=') ||
      window.location.hash.includes('type=recovery') ||
      window.location.search.includes('type=recovery') ||
      window.location.hash.includes('type=signup') ||
      window.location.hash.includes('type=email') ||
      window.location.hash.includes('error_description=') ||
      window.location.search.includes('error_description=') ||
      window.location.search.includes('code=')),
  );

  useEffect(() => {
    if (!authLoading && justConfirmedSignup && currentUser && pathname === '/my-base') {
      clearConfirmedSignup();
    }
  }, [authLoading, justConfirmedSignup, currentUser, pathname, clearConfirmedSignup]);

  if (authLoading && hasAuthCallback) {
    return (
      <GuildLoadingCard
        title="Verifying your Guild Base session..."
        subtitle="Completing authentication and loading your Guild Passport."
        progressLabel="Checking security credentials..."
      />
    );
  }

  if (passwordRecoveryMode && pathname !== '/join') {
    return <Navigate to="/join" replace />;
  }

  if (!authLoading && hasAuthCallback && lastError && !currentUser && pathname !== '/join') {
    return <Navigate to="/join" replace />;
  }

  if (!authLoading && justConfirmedSignup && currentUser && pathname !== '/my-base') {
    return <Navigate to="/my-base" replace />;
  }

  return (
    <Suspense fallback={<PageLoader />}>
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
    </Suspense>
  );
};

export function App() {
  return (
    <AppErrorBoundary>
      <GuildProvider>
        <HashRouter>
          <ScrollToTop />
          <Layout>
            <AppRoutes />
          </Layout>
        </HashRouter>
      </GuildProvider>
    </AppErrorBoundary>
  );
}

export default App;

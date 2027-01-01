import { Suspense, lazy, useEffect, useState } from 'react';
import { BrowserRouter, Link, Route, Routes, useLocation } from 'react-router-dom';
import { CommandJump } from './components/CommandJump';
import { Header } from './components/Header';
import { HumanVerifiedBadge } from './components/HumanVerifiedBadge';
import { prewarmYouTubeApi } from './components/YouTubePlayer';
import { BRAND } from './config/brand';
import { StudyProvider } from './state/StudyContext';

const HomePage = lazy(() => import('./pages/HomePage').then((m) => ({ default: m.HomePage })));
const CatalogPage = lazy(() => import('./pages/CatalogPage').then((m) => ({ default: m.CatalogPage })));
const ChapterHubPage = lazy(() => import('./pages/ChapterHubPage').then((m) => ({ default: m.ChapterHubPage })));
const LessonPlayerPage = lazy(() => import('./pages/LessonPlayerPage').then((m) => ({ default: m.LessonPlayerPage })));
const TestsPage = lazy(() => import('./pages/TestsPage').then((m) => ({ default: m.TestsPage })));
const TestRunnerPage = lazy(() => import('./pages/TestRunnerPage').then((m) => ({ default: m.TestRunnerPage })));
const AttemptReportPage = lazy(() => import('./pages/AttemptReportPage').then((m) => ({ default: m.AttemptReportPage })));
const AccountPage = lazy(() => import('./pages/AccountPage').then((m) => ({ default: m.AccountPage })));
const ParentsPage = lazy(() => import('./pages/ParentsPage').then((m) => ({ default: m.ParentsPage })));
const TrustPage = lazy(() => import('./pages/TrustPage').then((m) => ({ default: m.TrustPage })));
const OnboardingDialog = lazy(() =>
  import('./components/OnboardingDialog').then((m) => ({ default: m.OnboardingDialog }))
);

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function RouteSkeleton() {
  return (
    <div
      className="container"
      role="status"
      aria-label="Loading page"
      style={{
        paddingTop: 32,
        paddingBottom: 48,
        display: 'grid',
        gap: 14,
      }}
    >
      <div className="skeleton-shimmer" style={{ width: '36%', maxWidth: 240, height: 22 }} />
      <div className="skeleton-shimmer" style={{ width: '100%', height: 112, borderRadius: 'var(--radius-md)' }} />
      <div className="skeleton-shimmer" style={{ width: '68%', height: 16 }} />
    </div>
  );
}

function AppShell() {
  const [jumpOpen, setJumpOpen] = useState(false);

  // Pre-warm YouTube IFrame API on idle so lesson playback starts immediately
  useEffect(() => {
    const timer = window.setTimeout(() => {
      prewarmYouTubeApi();
    }, 1200);
    return () => window.clearTimeout(timer);
  }, []);

  // Global / and Cmd+K (Ctrl+K) shortcut
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inInput =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable);

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setJumpOpen((o) => !o);
      } else if (e.key === '/' && !inInput && !jumpOpen) {
        e.preventDefault();
        setJumpOpen(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [jumpOpen]);

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <ScrollToTop />
      <Header onOpenJump={() => setJumpOpen(true)} />

      <div style={{ flex: 1 }}>
        <Suspense fallback={<RouteSkeleton />}>
          <Routes>
            <Route path="/" element={<HomePage onOpenJump={() => setJumpOpen(true)} />} />
            <Route path="/classes" element={<CatalogPage onOpenJump={() => setJumpOpen(true)} />} />
            <Route path="/chapter/:slug" element={<ChapterHubPage />} />
            <Route path="/watch/:lessonSlug" element={<LessonPlayerPage />} />
            <Route path="/tests" element={<TestsPage />} />
            <Route path="/tests/:packSlug" element={<TestsPage />} />
            <Route path="/tests/:packSlug/attempt" element={<TestRunnerPage />} />
            <Route path="/attempts/:attemptId" element={<AttemptReportPage />} />
            <Route path="/account" element={<AccountPage />} />
            <Route path="/profile" element={<AccountPage />} />
            <Route path="/parents" element={<ParentsPage />} />
            <Route path="/about" element={<TrustPage />} />
            <Route path="/methodology" element={<TrustPage />} />
            <Route path="/legal/:doc" element={<TrustPage />} />
            <Route path="/:classSlug/:subjectSlug" element={<CatalogPage onOpenJump={() => setJumpOpen(true)} />} />
            <Route path="*" element={<HomePage onOpenJump={() => setJumpOpen(true)} />} />
          </Routes>
        </Suspense>
      </div>

      <footer className="site-footer">
        <div
          className="container"
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 14,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <HumanVerifiedBadge compact />
            <span>
              Avatar-led instruction · Checked against NCERT 2026 Ganita Manjari Part I · © {new Date().getFullYear()} {BRAND.name}
            </span>
          </div>
          <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', alignItems: 'center' }}>
            <Link to="/">Home</Link>
            <Link to="/classes">Chapters</Link>
            <Link to="/parents">For parents</Link>
            <Link to="/about">About</Link>
            <Link to="/legal/privacy">Privacy</Link>
            <Link to="/legal/terms">Terms</Link>
            <Link to="/account">Profile</Link>
            <a
              href={BRAND.youtubeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mono"
              style={{ fontSize: '0.82rem' }}
            >
              {BRAND.handle} ↗
            </a>
          </div>
        </div>
      </footer>

      <CommandJump open={jumpOpen} onClose={() => setJumpOpen(false)} />
      <Suspense fallback={null}>
        <OnboardingDialog />
      </Suspense>
    </div>
  );
}

export default function App() {
  return (
    <StudyProvider>
      <BrowserRouter>
        <AppShell />
      </BrowserRouter>
    </StudyProvider>
  );
}

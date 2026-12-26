import { useEffect, useState } from 'react';
import { BrowserRouter, Link, Route, Routes, useLocation } from 'react-router-dom';
import { CommandJump } from './components/CommandJump';
import { Header } from './components/Header';
import { OnboardingDialog } from './components/OnboardingDialog';
import { AccountPage } from './pages/AccountPage';
import { AttemptReportPage } from './pages/AttemptReportPage';
import { CatalogPage } from './pages/CatalogPage';
import { ChapterHubPage } from './pages/ChapterHubPage';
import { HomePage } from './pages/HomePage';
import { LessonPlayerPage } from './pages/LessonPlayerPage';
import { TestRunnerPage } from './pages/TestRunnerPage';
import { TestsPage } from './pages/TestsPage';
import { TrustPage } from './pages/TrustPage';
import { StudyProvider } from './state/StudyContext';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function AppShell() {
  const [jumpOpen, setJumpOpen] = useState(false);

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
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/classes" element={<CatalogPage onOpenJump={() => setJumpOpen(true)} />} />
          <Route path="/chapter/:slug" element={<ChapterHubPage />} />
          <Route path="/watch/:lessonSlug" element={<LessonPlayerPage />} />
          <Route path="/tests" element={<TestsPage />} />
          <Route path="/tests/:packSlug" element={<TestsPage />} />
          <Route path="/tests/:packSlug/attempt" element={<TestRunnerPage />} />
          <Route path="/attempts/:attemptId" element={<AttemptReportPage />} />
          <Route path="/account" element={<AccountPage />} />
          <Route path="/profile" element={<AccountPage />} />
          <Route path="/about" element={<TrustPage />} />
          <Route path="/methodology" element={<TrustPage />} />
          <Route path="/legal/:doc" element={<TrustPage />} />
          <Route path="/:classSlug/:subjectSlug" element={<CatalogPage onOpenJump={() => setJumpOpen(true)} />} />
          <Route path="*" element={<HomePage />} />
        </Routes>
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
          <div>
            <strong style={{ color: 'var(--ink-primary)' }}>Frame Sutra</strong> (@motionpadhai) · Animated lessons,
            checked by our team · © {new Date().getFullYear()} Frame Sutra
          </div>
          <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
            <Link to="/about">About</Link>
            <Link to="/methodology">How we check</Link>
            <Link to="/legal/privacy">Privacy</Link>
            <Link to="/legal/terms">Terms &amp; Refunds</Link>
            <Link to="/account">Profile</Link>
          </div>
        </div>
      </footer>

      <CommandJump open={jumpOpen} onClose={() => setJumpOpen(false)} />
      <OnboardingDialog />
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

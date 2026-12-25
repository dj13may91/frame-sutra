import { BookOpen, Compass, Flame, Layers, Moon, Search, Sun, User } from 'lucide-react';
import { Link, NavLink } from 'react-router-dom';
import { useStudy } from '../state/StudyContext';

interface HeaderProps {
  onOpenJump: () => void;
}

export function Header({ onOpenJump }: HeaderProps) {
  const {
    user,
    signIn,
    authFallbackUrl,
    clearAuthFallback,
    streakDays,
    ch1CompletedCount,
    ch1TotalCount,
    resolvedTheme,
    toggleTheme,
  } = useStudy();

  return (
    <>
      <header className="site-header">
        <div className="container header-inner">
          <div style={{ display: 'flex', alignItems: 'center', gap: 22 }}>
            <Link to="/" className="brand-link" aria-label="Frame Sutra Home">
              <span className="brand-mark">FS</span>
              <span>Frame Sutra</span>
            </Link>

            <nav className="nav-links" aria-label="Primary">
              <NavLink to="/classes" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                Classes
              </NavLink>
              <NavLink
                to="/chapter/orienting-yourself-coordinates"
                className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
              >
                Chapter 1
              </NavLink>
              <NavLink to="/tests" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                Tests
              </NavLink>
              <NavLink to="/methodology" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                Trust
              </NavLink>
            </nav>
          </div>

          <div className="header-actions">
            <button
              type="button"
              className="btn btn-sm"
              onClick={onOpenJump}
              aria-label="Open syllabus jump search"
              style={{ gap: 10 }}
            >
              <Search size={14} />
              <span style={{ color: 'var(--ink-secondary)' }}>Jump…</span>
              <kbd
                className="mono"
                style={{
                  fontSize: '0.7rem',
                  padding: '1px 5px',
                  borderRadius: 4,
                  background: 'var(--bg-subtle)',
                  border: '1px solid var(--border-hairline)',
                }}
              >
                ⌘K
              </kbd>
            </button>

            <Link
              to="/account"
              className="pill tabular"
              title="View streak, progress & milestone stamps"
              style={{
                color: 'var(--ink-primary)',
                fontWeight: 600,
              }}
            >
              <Flame size={14} color="var(--express-amber)" />
              <span>{streakDays}d</span>
              <span style={{ color: 'var(--border-strong)' }}>·</span>
              <span className="mono" style={{ fontSize: '0.76rem' }}>
                {ch1CompletedCount}/{ch1TotalCount}
              </span>
            </Link>

            {!user && (
              <button type="button" className="btn btn-sm btn-primary" onClick={() => void signIn()}>
                Sign in with Google
              </button>
            )}

            <button
              type="button"
              className="btn btn-sm"
              onClick={toggleTheme}
              aria-label={
                resolvedTheme === 'dark'
                  ? 'Switch to Chalk-Paper light theme'
                  : 'Switch to Blueprint Slate dark theme'
              }
              title={
                resolvedTheme === 'dark'
                  ? 'Switch to Chalk-Paper (Light)'
                  : 'Switch to Blueprint Slate (Dark)'
              }
              style={{ padding: '7px 9px' }}
            >
              {resolvedTheme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
            </button>
          </div>
        </div>
      </header>

      {authFallbackUrl && (
        <div
          role="alert"
          style={{
            background: 'var(--accent-primary-soft)',
            borderBottom: '1px solid var(--border-hairline)',
            padding: '10px 16px',
            textAlign: 'center',
            fontSize: '0.85rem',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            gap: 12,
            flexWrap: 'wrap',
          }}
        >
          <span>Pop-up sign-in was blocked in this embedded view.</span>
          <a
            href={authFallbackUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-sm btn-primary"
          >
            Open in Browser to Sign In
          </a>
          <button type="button" className="btn btn-sm btn-ghost" onClick={clearAuthFallback}>
            Dismiss
          </button>
        </div>
      )}

      <nav className="mobile-nav" aria-label="Mobile navigation">
        <NavLink to="/" end className={({ isActive }) => (isActive ? 'active' : '')}>
          <Compass size={18} />
          <span>Desk</span>
        </NavLink>
        <NavLink to="/classes" className={({ isActive }) => (isActive ? 'active' : '')}>
          <BookOpen size={18} />
          <span>Classes</span>
        </NavLink>
        <NavLink to="/tests" className={({ isActive }) => (isActive ? 'active' : '')}>
          <Layers size={18} />
          <span>Tests</span>
        </NavLink>
        <NavLink to="/account" className={({ isActive }) => (isActive ? 'active' : '')}>
          <User size={18} />
          <span>Account</span>
        </NavLink>
      </nav>
    </>
  );
}

import { ArrowRight, BookOpen, ChevronDown, Flame, Home, Layers, Moon, Search, Sun, User } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { CHAPTERS, pad2 } from '../data/seed';
import { useStudy } from '../state/StudyContext';

interface HeaderProps {
  onOpenJump: () => void;
}

function getUserInitials(displayName?: string | null, email?: string | null): string {
  const source = (displayName || email || 'FS').trim();
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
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

  const { pathname } = useLocation();
  const [openForPath, setOpenForPath] = useState<string | null>(null);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const chaptersOpen = openForPath === pathname;
  const dropdownRef = useRef<HTMLDivElement>(null);

  const isChapterRoute = pathname.startsWith('/chapter/') || pathname.startsWith('/watch/');
  const isProfileRoute = pathname === '/account' || pathname === '/profile';
  const isAboutRoute = pathname === '/about' || pathname === '/methodology' || pathname.startsWith('/legal');

  useEffect(() => {
    setAvatarFailed(false);
  }, [user?.photoURL]);

  // Close dropdown on outside click or Escape
  useEffect(() => {
    if (!chaptersOpen) return;

    const handlePointerDown = (e: PointerEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setOpenForPath(null);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenForPath(null);
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [chaptersOpen]);

  const initials = getUserInitials(user?.displayName, user?.email);

  return (
    <>
      <header className="site-header">
        <div className="container header-inner">
          <div className="header-left">
            <Link to="/" className="brand-link" aria-label="Frame Sutra Home">
              <img
                src="/brand/frame-sutra-icon.jpg"
                alt="Frame Sutra logo"
                width={30}
                height={30}
                className="brand-logo-img"
              />
              <span>Frame Sutra</span>
            </Link>

            <nav className="nav-links" aria-label="Primary">
              <NavLink to="/classes" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                Classes
              </NavLink>

              <div className="nav-dropdown" ref={dropdownRef}>
                <button
                  type="button"
                  className={`nav-link nav-dropdown-trigger ${isChapterRoute || chaptersOpen ? 'active' : ''}`}
                  aria-expanded={chaptersOpen}
                  aria-controls="chapters-dropdown-menu"
                  onClick={() => setOpenForPath((prev) => (prev === pathname ? null : pathname))}
                >
                  <span>Chapters</span>
                  <ChevronDown
                    size={14}
                    aria-hidden="true"
                    style={{
                      transition: 'transform 160ms ease',
                      transform: chaptersOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                    }}
                  />
                </button>

                {chaptersOpen && (
                  <div
                    id="chapters-dropdown-menu"
                    className="nav-dropdown-panel surface-card"
                  >
                    <div className="nav-dropdown-header">
                      <span className="eyebrow">Class 9 Maths · NCERT chapters</span>
                    </div>
                    <div className="nav-dropdown-list">
                      {CHAPTERS.map((ch) => {
                        const code = `CH${pad2(ch.number)}`;
                        const activeChapter = pathname === `/chapter/${ch.slug}`;
                        return (
                          <Link
                            key={ch.id}
                            to={`/chapter/${ch.slug}`}
                            aria-current={activeChapter ? 'page' : undefined}
                            onClick={() => setOpenForPath(null)}
                            className={`nav-dropdown-item ${activeChapter ? 'active' : ''}`}
                          >
                            <span className="mono pill pill-accent nav-dropdown-code">{code}</span>
                            <span className="nav-dropdown-title">{ch.title}</span>
                            <span
                              className={`pill mono nav-dropdown-status ${
                                ch.is_published ? 'pill-emerald' : ''
                              }`}
                            >
                              {ch.is_published ? 'Live' : 'Soon'}
                            </span>
                          </Link>
                        );
                      })}
                    </div>
                    <div className="nav-dropdown-footer">
                      <Link
                        to="/classes"
                        onClick={() => setOpenForPath(null)}
                        className="nav-dropdown-all"
                      >
                        <span>All classes &amp; subjects</span>
                        <ArrowRight size={13} aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                )}
              </div>

              <NavLink to="/tests" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                Tests
              </NavLink>
              <NavLink to="/about" className={() => `nav-link ${isAboutRoute ? 'active' : ''}`}>
                About
              </NavLink>
            </nav>
          </div>

          <div className="header-actions">
            <button
              type="button"
              className="btn btn-sm header-jump-btn"
              onClick={onOpenJump}
              aria-label="Search lessons, exercises, and PDFs"
              style={{ gap: 8 }}
            >
              <Search size={15} aria-hidden="true" />
              <span className="header-jump-text" style={{ color: 'var(--ink-secondary)' }}>
                Search…
              </span>
              <kbd
                className="mono header-jump-kbd"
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
              className="pill tabular header-streak-pill"
              title="View streak, progress & badges"
              style={{
                color: 'var(--ink-primary)',
                fontWeight: 600,
              }}
            >
              <Flame size={14} color="var(--express-amber)" aria-hidden="true" />
              <span>{streakDays}d</span>
              <span style={{ color: 'var(--border-strong)' }}>·</span>
              <span className="mono" style={{ fontSize: '0.76rem' }}>
                {ch1CompletedCount}/{ch1TotalCount}
              </span>
            </Link>

            {user ? (
              <Link
                to="/account"
                className={`header-avatar-link ${isProfileRoute ? 'active' : ''}`}
                aria-label="Open your study profile"
                title={user.displayName ? `${user.displayName} · Profile` : 'Profile'}
              >
                {user.photoURL && !avatarFailed ? (
                  <img
                    src={user.photoURL}
                    alt={user.displayName || 'Student profile'}
                    width={38}
                    height={38}
                    className="header-avatar-img"
                    referrerPolicy="no-referrer"
                    onError={() => setAvatarFailed(true)}
                  />
                ) : (
                  <span className="header-avatar-initials mono">{initials}</span>
                )}
              </Link>
            ) : (
              <>
                <button type="button" className="btn btn-sm btn-primary" onClick={() => void signIn()}>
                  <span className="header-signin-full">Sign in with Google</span>
                  <span className="header-signin-short">Sign in</span>
                </button>
                <Link
                  to="/account"
                  className={`header-avatar-link header-guest-profile ${isProfileRoute ? 'active' : ''}`}
                  aria-label="Open your study profile"
                  title="Your study profile"
                >
                  <span className="header-avatar-initials">
                    <User size={18} aria-hidden="true" />
                  </span>
                </Link>
              </>
            )}

            <button
              type="button"
              className="btn btn-sm header-theme-toggle"
              onClick={toggleTheme}
              aria-label={
                resolvedTheme === 'dark'
                  ? 'Switch to light theme'
                  : 'Switch to dark theme'
              }
              title={
                resolvedTheme === 'dark'
                  ? 'Switch to light theme'
                  : 'Switch to dark theme'
              }
              style={{ padding: '7px 9px' }}
            >
              {resolvedTheme === 'dark' ? <Sun size={15} aria-hidden="true" /> : <Moon size={15} aria-hidden="true" />}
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
          <Home size={18} aria-hidden="true" />
          <span>Home</span>
        </NavLink>
        <NavLink to="/classes" className={({ isActive }) => (isActive ? 'active' : '')}>
          <BookOpen size={18} aria-hidden="true" />
          <span>Classes</span>
        </NavLink>
        <NavLink to="/tests" className={({ isActive }) => (isActive ? 'active' : '')}>
          <Layers size={18} aria-hidden="true" />
          <span>Tests</span>
        </NavLink>
        <NavLink to="/account" className={() => (isProfileRoute ? 'active' : '')}>
          <User size={18} aria-hidden="true" />
          <span>Profile</span>
        </NavLink>
      </nav>
    </>
  );
}

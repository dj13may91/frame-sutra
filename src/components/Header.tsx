import { ArrowRight, BookOpen, ChevronDown, Compass, Flame, Layers, Moon, Search, Sun, User } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { CHAPTERS } from '../data/seed';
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
          <div style={{ display: 'flex', alignItems: 'center', gap: 22 }}>
            <Link to="/" className="brand-link" aria-label="Frame Sutra Home">
              <img
                src="/brand/frame-sutra-icon.jpg"
                alt="Frame Sutra logo"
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
                      <span className="eyebrow">Class 9 Maths · NCERT Index</span>
                    </div>
                    <div className="nav-dropdown-list">
                      {CHAPTERS.map((ch) => {
                        const code = `CH0${ch.number}`;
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
                              {ch.is_published ? 'LIVE' : 'SOON'}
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
              <NavLink
                to="/account"
                className={() => `nav-link ${isProfileRoute ? 'active' : ''}`}
              >
                Profile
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

            {user ? (
              <Link
                to="/account"
                className="header-avatar-link"
                aria-label="Open Student Profile & Personal Library"
                title={user.displayName ? `${user.displayName} · Profile & Library` : 'Profile & Library'}
              >
                {user.photoURL && !avatarFailed ? (
                  <img
                    src={user.photoURL}
                    alt={user.displayName || 'Student profile'}
                    className="header-avatar-img"
                    referrerPolicy="no-referrer"
                    onError={() => setAvatarFailed(true)}
                  />
                ) : (
                  <span className="header-avatar-initials mono">{initials}</span>
                )}
              </Link>
            ) : (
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
        <NavLink to="/account" className={() => (isProfileRoute ? 'active' : '')}>
          <User size={18} />
          <span>Profile</span>
        </NavLink>
      </nav>
    </>
  );
}

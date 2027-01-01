import {
  ArrowRight,
  BarChart3,
  BookOpen,
  ChevronDown,
  Globe,
  Home,
  Layers,
  LogOut,
  Moon,
  Notebook,
  Search,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  Sun,
  User,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { CHAPTERS, COURSES, pad2 } from '../data/seed';
import { useStudy, type ColorSchemePref } from '../state/StudyContext';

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

export function getSearchShortcutLabel(): string {
  if (typeof navigator === 'undefined') return 'Ctrl K';
  const platform =
    (navigator as Navigator & { userAgentData?: { platform?: string } }).userAgentData?.platform ||
    navigator.platform ||
    navigator.userAgent ||
    '';
  return /mac|iphone|ipad|ipod/i.test(platform) ? '⌘K' : 'Ctrl K';
}

export function Header({ onOpenJump }: HeaderProps) {
  const {
    user,
    signIn,
    signOutUser,
    authFallbackUrl,
    clearAuthFallback,
    studyPlan,
    saveStudyPlan,
    setOnboardingOpen,
    colorScheme,
    setExplicitTheme,
  } = useStudy();

  const { pathname } = useLocation();
  const [openForPath, setOpenForPath] = useState<string | null>(null);
  const [profileOpenForPath, setProfileOpenForPath] = useState<string | null>(null);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [menuGrade, setMenuGrade] = useState<9 | 10>(studyPlan?.classGrade ?? 9);
  const [menuSubject, setMenuSubject] = useState<'Maths' | 'Science' | 'SST' | 'English'>(
    studyPlan?.subjects[0] ?? 'Maths'
  );
  const chaptersOpen = openForPath === pathname;
  const profileOpen = profileOpenForPath === pathname;
  const dropdownRef = useRef<HTMLDivElement>(null);
  const profileDropdownRef = useRef<HTMLDivElement>(null);
  const [headerHidden, setHeaderHidden] = useState(false);
  const lastScrollYRef = useRef(0);
  const chaptersOpenRef = useRef(chaptersOpen);
  chaptersOpenRef.current = chaptersOpen;

  const isReadingRoute =
    pathname.startsWith('/lesson/') ||
    pathname.startsWith('/watch/') ||
    pathname.startsWith('/chapter/');
  const isCurriculumRoute =
    pathname.startsWith('/chapter/') ||
    pathname.startsWith('/watch/') ||
    pathname.startsWith('/lesson/') ||
    pathname === '/classes' ||
    pathname.startsWith('/class-');
  const isProfileRoute = pathname === '/account' || pathname === '/profile';
  const isAboutRoute = pathname === '/about' || pathname === '/methodology' || pathname.startsWith('/legal');

  useEffect(() => {
    setHeaderHidden(false);
    if (!isReadingRoute) return;

    lastScrollYRef.current = window.scrollY;

    const handleScroll = () => {
      const currentY = window.scrollY;
      const lastY = lastScrollYRef.current;

      if (currentY < 64 || chaptersOpenRef.current) {
        setHeaderHidden(false);
      } else if (currentY > 96 && currentY > lastY) {
        setHeaderHidden(true);
      } else if (currentY < lastY) {
        setHeaderHidden(false);
      }

      lastScrollYRef.current = currentY;
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [isReadingRoute, pathname]);

  useEffect(() => {
    setAvatarFailed(false);
  }, [user?.photoURL]);

  useEffect(() => {
    if (studyPlan) {
      setMenuGrade(studyPlan.classGrade);
      setMenuSubject(studyPlan.subjects[0] ?? 'Maths');
    }
  }, [studyPlan]);

  // Close dropdowns on outside click or Escape
  useEffect(() => {
    if (!chaptersOpen && !profileOpen) return;

    const handlePointerDown = (e: PointerEvent) => {
      if (chaptersOpen && dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setOpenForPath(null);
      }
      if (
        profileOpen &&
        profileDropdownRef.current &&
        !profileDropdownRef.current.contains(e.target as Node)
      ) {
        setProfileOpenForPath(null);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenForPath(null);
        setProfileOpenForPath(null);
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [chaptersOpen, profileOpen]);

  const initials = getUserInitials(user?.displayName, user?.email);
  const activeCourse = COURSES.find(
    (c) => c.class_grade === menuGrade && c.subject === menuSubject
  );
  const menuChapters = activeCourse
    ? CHAPTERS.filter((ch) => ch.course_id === activeCourse.id)
    : [];

  const handleQuickGradeSwitch = (grade: 9 | 10) => {
    setMenuGrade(grade);
    saveStudyPlan({
      classGrade: grade,
      board: studyPlan?.board ?? 'CBSE',
      subjects: studyPlan?.subjects ?? ['Maths'],
      examGoal: studyPlan?.examGoal ?? 'Annual / Board',
      examMonth: studyPlan?.examMonth ?? 'Mar 2027',
      language: studyPlan?.language ?? 'Hinglish',
    });
  };

  return (
    <>
      <header className={`site-header${headerHidden && isReadingRoute ? ' header-hidden' : ''}`}>
        <div className="container header-inner">
          <div className="header-left">
            <Link to="/" className="brand-link" aria-label="Frame Sutra Home">
              <img
                src="/brand/frame-sutra-icon.webp"
                alt="Frame Sutra logo"
                width={30}
                height={30}
                className="brand-logo-img"
              />
              <span>Frame Sutra</span>
            </Link>

            <div className="nav-dropdown" ref={dropdownRef}>
              <button
                type="button"
                className={`nav-link nav-dropdown-trigger ${chaptersOpen ? 'active' : ''}`}
                aria-expanded={chaptersOpen}
                aria-controls="curriculum-dropdown-menu"
                onClick={() => setOpenForPath((prev) => (prev === pathname ? null : pathname))}
              >
                <span>Courses</span>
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
                  id="curriculum-dropdown-menu"
                  className="nav-dropdown-panel curriculum-popover surface-card"
                >
                  {/* Scalable Class + Language scope bar */}
                  <div className="curriculum-popover-top">
                    <div className="segmented" role="group" aria-label="Switch class">
                      <button
                        type="button"
                        aria-pressed={menuGrade === 9}
                        onClick={() => handleQuickGradeSwitch(9)}
                      >
                        Class 9
                      </button>
                      <button
                        type="button"
                        aria-pressed={menuGrade === 10}
                        onClick={() => handleQuickGradeSwitch(10)}
                      >
                        Class 10
                      </button>
                    </div>

                    <button
                      type="button"
                      className="btn btn-sm btn-ghost"
                      onClick={() => {
                        setOpenForPath(null);
                        setOnboardingOpen(true);
                      }}
                      title="Change board, subjects, or language"
                    >
                      <Globe size={13} aria-hidden="true" />
                      <span>{studyPlan?.language ?? 'Hinglish'}</span>
                    </button>
                  </div>

                  {/* Subject tabs */}
                  <div className="curriculum-subject-row" role="tablist" aria-label="Subjects">
                    {(['Maths', 'Science', 'SST', 'English'] as const).map((sub) => {
                      const course = COURSES.find(
                        (c) => c.class_grade === menuGrade && c.subject === sub
                      );
                      return (
                        <button
                          key={sub}
                          type="button"
                          role="tab"
                          aria-selected={menuSubject === sub}
                          className={`curriculum-subject-tab ${menuSubject === sub ? 'active' : ''}`}
                          onClick={() => setMenuSubject(sub)}
                        >
                          <span>{sub}</span>
                          <span className="curriculum-subject-dot">
                            {course?.status === 'active' ? 'Live' : 'Soon'}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Scrollable chapter list for active Class + Subject */}
                  <div className="nav-dropdown-list curriculum-chapter-scroll">
                    {menuChapters.length > 0 ? (
                      menuChapters.map((ch) => {
                        const code = `CH${pad2(ch.number)}`;
                        const activeChapter = pathname === `/chapter/${ch.slug}`;
                        return ch.is_published ? (
                          <Link
                            key={ch.id}
                            to={`/chapter/${ch.slug}`}
                            aria-current={activeChapter ? 'page' : undefined}
                            onClick={() => setOpenForPath(null)}
                            className={`nav-dropdown-item ${activeChapter ? 'active' : ''}`}
                          >
                            <span className="mono pill pill-accent nav-dropdown-code">{code}</span>
                            <span className="nav-dropdown-title">{ch.title}</span>
                            <span className="pill pill-emerald mono nav-dropdown-status">Live</span>
                          </Link>
                        ) : (
                          <div
                            key={ch.id}
                            className="nav-dropdown-item"
                            style={{ opacity: 0.6, cursor: 'default' }}
                          >
                            <span className="mono pill nav-dropdown-code">{code}</span>
                            <span className="nav-dropdown-title">{ch.title}</span>
                            <span className="pill mono nav-dropdown-status">Soon</span>
                          </div>
                        );
                      })
                    ) : (
                      <div className="small muted" style={{ padding: '14px 10px' }}>
                        Class {menuGrade} {menuSubject} chapters are coming soon.
                      </div>
                    )}
                  </div>

                  <div className="nav-dropdown-footer" style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                    <Link
                      to={`/class-${menuGrade}/${menuSubject.toLowerCase()}`}
                      onClick={() => setOpenForPath(null)}
                      className="nav-dropdown-all"
                      style={{ flex: 1 }}
                    >
                      <span>Browse Class {menuGrade} {menuSubject}</span>
                      <ArrowRight size={13} aria-hidden="true" />
                    </Link>
                    <button
                      type="button"
                      className="btn btn-sm btn-ghost"
                      onClick={() => {
                        setOpenForPath(null);
                        onOpenJump();
                      }}
                    >
                      <Search size={13} aria-hidden="true" />
                      <span>{getSearchShortcutLabel()}</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          <nav className="nav-pill-group" aria-label="Primary">
            <NavLink to="/" end className={({ isActive }) => `nav-pill-link ${isActive ? 'active' : ''}`}>
              Home
            </NavLink>
            <NavLink
              to="/classes"
              className={() => `nav-pill-link ${isCurriculumRoute ? 'active' : ''}`}
            >
              Chapters
            </NavLink>
            <NavLink
              to="/tests"
              className={({ isActive }) => `nav-pill-link ${isActive ? 'active' : ''}`}
            >
              Tests
            </NavLink>
            <NavLink
              to="/about"
              className={() => `nav-pill-link ${isAboutRoute ? 'active' : ''}`}
            >
              About
            </NavLink>
          </nav>

          <div className="header-actions">
            <NavLink
              to="/parents"
              className={({ isActive }) => `nav-parents-utility ${isActive ? 'active' : ''}`}
            >
              <ShieldCheck size={13} aria-hidden="true" />
              <span>
                <span className="nav-parents-prefix">For </span>Parents
              </span>
            </NavLink>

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
                {getSearchShortcutLabel()}
              </kbd>
            </button>

            <div className="nav-dropdown" ref={profileDropdownRef} style={{ position: 'relative' }}>
              {user ? (
                <button
                  type="button"
                  className={`header-avatar-link ${isProfileRoute || profileOpen ? 'active' : ''}`}
                  aria-label="Open profile, theme, and settings menu"
                  aria-expanded={profileOpen}
                  aria-controls="profile-dropdown-menu"
                  title={user.displayName ? `${user.displayName} · Profile & Settings` : 'Profile & Settings'}
                  onClick={() =>
                    setProfileOpenForPath((prev) => (prev === pathname ? null : pathname))
                  }
                  style={{ cursor: 'pointer' }}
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
                </button>
              ) : (
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <button
                    type="button"
                    className="btn btn-sm"
                    aria-label="Open theme and study settings"
                    aria-expanded={profileOpen}
                    aria-controls="profile-dropdown-menu"
                    onClick={() =>
                      setProfileOpenForPath((prev) => (prev === pathname ? null : pathname))
                    }
                    style={{ gap: 5 }}
                  >
                    {colorScheme === 'dark' ? (
                      <Moon size={14} aria-hidden="true" />
                    ) : colorScheme === 'paper' ? (
                      <Notebook size={14} aria-hidden="true" />
                    ) : (
                      <Sun size={14} aria-hidden="true" />
                    )}
                    <ChevronDown size={13} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm header-signin-btn"
                    onClick={() => void signIn()}
                  >
                    Sign in
                  </button>
                </div>
              )}

              {profileOpen && (
                <div
                  id="profile-dropdown-menu"
                  className="surface-card"
                  style={{
                    position: 'absolute',
                    top: 'calc(100% + 8px)',
                    right: 0,
                    width: 264,
                    padding: 12,
                    display: 'grid',
                    gap: 10,
                    zIndex: 60,
                    boxShadow: 'var(--shadow-modal)',
                  }}
                >
                  {user && (
                    <div style={{ paddingBottom: 8, borderBottom: '1px solid var(--border-hairline)' }}>
                      <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>
                        {user.displayName || 'Student'}
                      </div>
                      <div className="small muted" style={{ fontSize: '0.78rem', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {user.email}
                      </div>
                    </div>
                  )}

                  {/* Instant 1-Click Theme Switcher */}
                  <div style={{ display: 'grid', gap: 6 }}>
                    <span className="eyebrow" style={{ fontSize: '0.7rem' }}>
                      Theme
                    </span>
                    <div className="segmented" role="group" aria-label="Quick theme switcher" style={{ width: '100%' }}>
                      {(
                        [
                          { v: 'light' as ColorSchemePref, label: 'Day', icon: Sun },
                          { v: 'dark' as ColorSchemePref, label: 'Night', icon: Moon },
                          { v: 'paper' as ColorSchemePref, label: 'Paper', icon: Notebook },
                        ] as const
                      ).map(({ v, label, icon: Icon }) => {
                        const active =
                          colorScheme === v || (v === 'light' && colorScheme === 'light dark');
                        return (
                          <button
                            key={v}
                            type="button"
                            aria-pressed={active}
                            onClick={() => setExplicitTheme(v)}
                            style={{ flex: 1, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 4 }}
                          >
                            <Icon size={12} aria-hidden="true" />
                            <span>{label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Quick Navigation Links (Delete Account stays buried in Settings) */}
                  <div style={{ display: 'grid', gap: 4, paddingTop: 4, borderTop: '1px solid var(--border-hairline)' }}>
                    <button
                      type="button"
                      className="nav-dropdown-item"
                      onClick={() => {
                        setProfileOpenForPath(null);
                        setOnboardingOpen(true);
                      }}
                      style={{ width: '100%', background: 'transparent', border: 'none', cursor: 'pointer', textAlign: 'left' }}
                    >
                      <SlidersHorizontal size={14} aria-hidden="true" />
                      <span>Study plan &amp; class</span>
                    </button>
                    <Link
                      to="/account?tab=progress"
                      className="nav-dropdown-item"
                      onClick={() => setProfileOpenForPath(null)}
                    >
                      <BarChart3 size={14} aria-hidden="true" />
                      <span>My progress</span>
                    </Link>
                    <Link
                      to="/account?tab=tests"
                      className="nav-dropdown-item"
                      onClick={() => setProfileOpenForPath(null)}
                    >
                      <Layers size={14} aria-hidden="true" />
                      <span>Tests &amp; packs</span>
                    </Link>
                    <Link
                      to="/account?tab=settings"
                      className="nav-dropdown-item"
                      onClick={() => setProfileOpenForPath(null)}
                    >
                      <Settings size={14} aria-hidden="true" />
                      <span>Settings</span>
                    </Link>
                  </div>

                  {user && (
                    <div style={{ paddingTop: 6, borderTop: '1px solid var(--border-hairline)' }}>
                      <button
                        type="button"
                        className="nav-dropdown-item"
                        onClick={() => {
                          setProfileOpenForPath(null);
                          void signOutUser();
                        }}
                        style={{ width: '100%', background: 'transparent', border: 'none', cursor: 'pointer', textAlign: 'left', color: 'var(--ink-secondary)' }}
                      >
                        <LogOut size={14} aria-hidden="true" />
                        <span>Sign out</span>
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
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
          <span>Chapters</span>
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

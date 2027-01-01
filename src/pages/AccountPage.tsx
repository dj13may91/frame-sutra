import {
  Award,
  BookOpen,
  CalendarClock,
  Check,
  CheckCircle2,
  ClipboardList,
  Copy,
  Download,
  Eye,
  Flame,
  LogOut,
  Play,
  Printer,
  RotateCcw,
  Settings,
  Share2,
  ShieldAlert,
  SlidersHorizontal,
  StickyNote,
  Trash2,
  Unlock,
  User,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { PdfViewerDialog, getDriveDownloadUrl } from '../components/PdfViewerDialog';
import { DeskAvatar } from '../components/avatars/AvatarRegistry';
import {
  BADGE_DEFINITIONS,
  CHAPTERS,
  LESSONS,
  RESOURCES,
  TEST_PACKS,
  formatDuration,
  getLessonsForChapter,
  pad2,
} from '../data/seed';
import { useStudy, type ColorSchemePref } from '../state/StudyContext';
import type { Resource } from '../types/schema';
import {
  buildParentWeeklySummary,
  computeChapterProgress,
  computeExamCountdown,
} from '../utils/learning';

type ProfileTab = 'progress' | 'tests' | 'settings';

const PROFILE_TABS: readonly ProfileTab[] = ['progress', 'tests', 'settings'];

function resolveTabParam(raw: string | null): ProfileTab {
  if (raw === 'attempts' || raw === 'packs' || raw === 'pdfs' || raw === 'tests') {
    return 'tests';
  }
  if (raw === 'settings') {
    return 'settings';
  }
  if (raw === 'notes' || raw === 'progress') {
    return 'progress';
  }
  return 'progress';
}

function formatBoughtDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
}

function formatDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

function getProfileMonogram(displayName?: string | null, email?: string | null): string {
  const raw = (displayName || email || '').trim();
  if (!raw) return '';
  const parts = raw.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return raw.slice(0, 2).toUpperCase();
}

function legacyCopyText(text: string): boolean {
  const previousFocus = document.activeElement as HTMLElement | null;
  const field = document.createElement('textarea');
  field.value = text;
  field.setAttribute('readonly', '');
  field.style.cssText = 'position:fixed;inset-block-start:0;opacity:0';
  document.body.append(field);
  field.select();
  try {
    return document.execCommand('copy');
  } finally {
    field.remove();
    previousFocus?.focus({ preventScroll: true });
  }
}

export function AccountPage() {
  const {
    user,
    signIn,
    signOutUser,
    completedLessonIds,
    studyPlan,
    lessonNotes,
    deleteLessonNote,
    weakTopics,
    setOnboardingOpen,
    streakDays,
    graceDaysLeft,
    entitlements,
    attempts,
    earnedBadges,
    isPackUnlocked,
    togglePackDemo,
    resetDemoState,
    deleteAccountData,
    colorScheme,
    setExplicitTheme,
    defaultPlaybackRate,
    setDefaultPlaybackRate,
    defaultVideoQuality,
    setDefaultVideoQuality,
  } = useStudy();

  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = resolveTabParam(searchParams.get('tab'));

  const [viewerResource, setViewerResource] = useState<Resource | null>(null);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'failed'>('idle');
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [confirmDeleteNoteId, setConfirmDeleteNoteId] = useState<string | null>(null);
  const [deletingData, setDeletingData] = useState(false);
  const [chapterFilter, setChapterFilter] = useState<'all' | 'started'>('all');

  const tabRefs = useRef<Partial<Record<ProfileTab, HTMLButtonElement | null>>>({});
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setAvatarFailed(false);
  }, [user?.photoURL]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const selectTab = (nextTab: ProfileTab, moveFocus = false) => {
    const nextParams = new URLSearchParams(searchParams);
    nextParams.set('tab', nextTab);
    setSearchParams(nextParams, { replace: true });
    if (moveFocus) {
      window.requestAnimationFrame(() => {
        tabRefs.current[nextTab]?.focus();
      });
    }
  };

  const handleTabKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const currentIndex = PROFILE_TABS.indexOf(activeTab);
    if (currentIndex === -1) return;

    let targetIndex: number | null = null;
    if (e.key === 'ArrowRight') {
      targetIndex = (currentIndex + 1) % PROFILE_TABS.length;
    } else if (e.key === 'ArrowLeft') {
      targetIndex = (currentIndex - 1 + PROFILE_TABS.length) % PROFILE_TABS.length;
    } else if (e.key === 'Home') {
      targetIndex = 0;
    } else if (e.key === 'End') {
      targetIndex = PROFILE_TABS.length - 1;
    }

    if (targetIndex !== null) {
      e.preventDefault();
      selectTab(PROFILE_TABS[targetIndex], true);
    }
  };

  const activeChapters = useMemo(() => CHAPTERS.filter((c) => c.is_published), []);
  const freeResources = useMemo(
    () => RESOURCES.filter((r) => r.access_tier === 'free'),
    []
  );
  const liveLessons = useMemo(
    () => LESSONS.filter((l) => Boolean(l.youtube_video_id)),
    []
  );

  const monogram = user ? getProfileMonogram(user.displayName, user.email) : '';
  const firstLesson = getLessonsForChapter(CHAPTERS[0].id).find((l) =>
    Boolean(l.youtube_video_id)
  );

  const examCountdown = studyPlan?.examMonth
    ? computeExamCountdown(studyPlan.examMonth)
    : null;

  const completedLiveCount = useMemo(
    () => liveLessons.filter((l) => completedLessonIds.includes(l.id)).length,
    [liveLessons, completedLessonIds]
  );

  const weeklySummary = useMemo(
    () =>
      buildParentWeeklySummary({
        studentName: user?.displayName || 'Student',
        grade: studyPlan?.classGrade ?? 9,
        board: studyPlan?.board ?? 'CBSE',
        completedCount: completedLiveCount,
        totalLiveCount: liveLessons.length,
        streakDays,
        attempts,
        weakTopics,
      }),
    [
      user?.displayName,
      studyPlan?.classGrade,
      studyPlan?.board,
      completedLiveCount,
      liveLessons.length,
      streakDays,
      attempts,
      weakTopics,
    ]
  );

  const handleCopySummary = async () => {
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
    }
    let ok = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(weeklySummary.shareText);
        ok = true;
      } else {
        ok = legacyCopyText(weeklySummary.shareText);
      }
    } catch {
      try {
        ok = legacyCopyText(weeklySummary.shareText);
      } catch {
        ok = false;
      }
    }
    setCopyState(ok ? 'copied' : 'failed');
    copyTimerRef.current = window.setTimeout(() => {
      setCopyState('idle');
    }, 2400);
  };

  const handleDeleteAccountData = async () => {
    setDeletingData(true);
    try {
      await deleteAccountData();
      setConfirmDeleteOpen(false);
    } finally {
      setDeletingData(false);
    }
  };

  const displayGrade = studyPlan?.classGrade ?? 9;
  const displayBoard = studyPlan?.board ?? 'CBSE';

  return (
    <main className="page">
      <style>{`@media print { .no-print { display: none !important; } }`}</style>
      <div className="container">
        {!user && (
          <section
            className="surface-paper no-print"
            aria-label="Guest mode sync notice"
            style={{
              padding: '14px 18px',
              marginBottom: 18,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 12,
              borderLeft: '3px solid var(--accent-primary)',
            }}
          >
            <div style={{ display: 'grid', gap: 2 }}>
              <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>
                Guest Mode — Saved locally on this device
              </div>
              <div className="small muted">
                Your progress, timestamp notes, weak topics, and theme work immediately without login.
                Sign in with Google anytime to sync across devices.
              </div>
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-sm btn-primary"
                onClick={() => void signIn()}
              >
                Sign in with Google (Optional)
              </button>
              {firstLesson && (
                <Link to={`/watch/${firstLesson.slug}`} className="btn btn-sm">
                  <Play size={13} aria-hidden="true" />
                  <span>Start Ch 01</span>
                </Link>
              )}
              <button
                type="button"
                className="btn btn-sm btn-ghost"
                onClick={() => void resetDemoState()}
                title="Clear all locally saved guest progress and notes from this browser"
              >
                <RotateCcw size={13} aria-hidden="true" />
                <span>Clear local data</span>
              </button>
            </div>
          </section>
        )}

        {/* Progress-first Profile Header */}
        <section
          className="surface-card paper-notebook"
          style={{
            padding: 24,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 24,
            marginBottom: 24,
          }}
        >
          <div
            style={{
              flex: '1 1 360px',
              display: 'flex',
              alignItems: 'flex-start',
              gap: 18,
              flexWrap: 'wrap',
            }}
          >
            <div className="profile-avatar-frame" aria-hidden="true">
              {user?.photoURL && !avatarFailed ? (
                <img
                  src={user.photoURL}
                  alt={user.displayName || 'Student avatar'}
                  width={68}
                  height={68}
                  className="profile-avatar-img"
                  referrerPolicy="no-referrer"
                  onError={() => setAvatarFailed(true)}
                />
              ) : user && monogram ? (
                <span className="profile-avatar-monogram mono">{monogram}</span>
              ) : (
                <User size={28} color="var(--accent-primary-ink)" aria-hidden="true" />
              )}
            </div>

            <div style={{ flex: '1 1 240px', minWidth: 0 }}>
              <div className="eyebrow">Your study profile</div>
              <h1 className="page-title" style={{ marginTop: 6 }}>
                {user?.displayName ? user.displayName : 'Your study profile'}
              </h1>
              <p className="small muted" style={{ margin: '6px 0 12px', maxWidth: 540 }}>
                {user?.email
                  ? `${user.email} · Progress, test reports, notes, and unlocked chapter packs sync automatically.`
                  : 'Sign in with Google to save your progress, test reports, timestamp notes, and unlocked packs across devices.'}
              </p>

              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <span className="pill pill-accent" style={{ fontWeight: 600 }}>
                  <BookOpen size={13} aria-hidden="true" />
                  <span>
                    Class {displayGrade} · {displayBoard}
                  </span>
                </span>

                {streakDays > 0 && (
                  <span className="pill pill-amber tabular" style={{ fontWeight: 600 }}>
                    <Flame size={14} color="var(--express-amber)" aria-hidden="true" />
                    <span>{streakDays} day streak</span>
                    <span style={{ opacity: 0.5 }}>·</span>
                    <span className="mono" style={{ fontSize: '0.76rem' }}>
                      {graceDaysLeft} grace days left
                    </span>
                  </span>
                )}

                {examCountdown ? (
                  <span className="pill pill-emerald tabular" style={{ fontWeight: 600 }}>
                    <CalendarClock size={13} aria-hidden="true" />
                    <span>
                      {studyPlan?.examMonth} · {examCountdown.label}
                    </span>
                  </span>
                ) : (
                  <button
                    type="button"
                    className="btn btn-sm no-print"
                    onClick={() => setOnboardingOpen(true)}
                  >
                    <SlidersHorizontal size={14} aria-hidden="true" />
                    <span>{studyPlan ? `${studyPlan.examMonth}` : 'Set class & exam goal'}</span>
                  </button>
                )}

                {!user && (
                  <button
                    type="button"
                    className="btn btn-sm btn-primary no-print"
                    onClick={() => void signIn()}
                  >
                    Sign in with Google
                  </button>
                )}
              </div>
              {streakDays > 0 && (
                <p className="small muted" style={{ margin: '8px 0 0', fontSize: '0.82rem' }}>
                  Grace days let you miss up to 2 days without breaking your streak.
                </p>
              )}
            </div>
          </div>

          <div className="no-print" style={{ width: 'min(230px, 100%)', flexShrink: 0 }}>
            <DeskAvatar
              role="librarian"
              variant="vignette"
              note="Your progress, weak spots, notes & study PDFs"
            />
          </div>
        </section>

        {/* Profile Tabs */}
        <section aria-label="Study profile sections" style={{ marginBottom: 24 }}>
          <div
            className="no-print"
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 12,
              marginBottom: 14,
            }}
          >
            <div
              className="segmented library-tabs"
              role="tablist"
              aria-label="Profile sections"
              onKeyDown={handleTabKeyDown}
            >
              <button
                ref={(el) => {
                  tabRefs.current.progress = el;
                }}
                id="account-tab-progress"
                type="button"
                role="tab"
                aria-selected={activeTab === 'progress'}
                aria-controls="account-panel-progress"
                tabIndex={activeTab === 'progress' ? 0 : -1}
                onClick={() => selectTab('progress')}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <Award size={14} aria-hidden="true" />
                  <span>Progress</span>
                </span>
              </button>

              <button
                ref={(el) => {
                  tabRefs.current.tests = el;
                }}
                id="account-tab-tests"
                type="button"
                role="tab"
                aria-selected={activeTab === 'tests'}
                aria-controls="account-panel-tests"
                tabIndex={activeTab === 'tests' ? 0 : -1}
                onClick={() => selectTab('tests')}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <ClipboardList size={14} aria-hidden="true" />
                  <span>Tests</span>
                </span>
              </button>

              <button
                ref={(el) => {
                  tabRefs.current.settings = el;
                }}
                id="account-tab-settings"
                type="button"
                role="tab"
                aria-selected={activeTab === 'settings'}
                aria-controls="account-panel-settings"
                tabIndex={activeTab === 'settings' ? 0 : -1}
                onClick={() => selectTab('settings')}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <Settings size={14} aria-hidden="true" />
                  <span>Settings</span>
                </span>
              </button>
            </div>
          </div>

          {/* Tab 1: Overview & Progress */}
          {activeTab === 'progress' && (
            <div
              id="account-panel-progress"
              role="tabpanel"
              aria-labelledby="account-tab-progress"
              tabIndex={0}
              style={{ display: 'grid', gap: 20 }}
            >
              {/* Balanced 2-Column Student Study Bento: Compact Chapter Progress (Left) + Prominent Notes & Targeted Revision (Right) */}
              <div className="grid-2" style={{ alignItems: 'start', gap: 20 }}>
                {/* Left Column: Compact, Scrollable Watched · Practised · Tested */}
                <section className="surface-card" style={{ padding: 20, display: 'grid', gap: 14 }}>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: 8,
                    }}
                  >
                    <div>
                      <div className="eyebrow">Watched · Practised · Tested</div>
                      <h2 className="section-title" style={{ margin: '2px 0 0', fontSize: '1.05rem' }}>
                        Chapter Progress
                      </h2>
                    </div>

                    <div className="segmented" role="group" aria-label="Filter chapters">
                      <button
                        type="button"
                        aria-pressed={chapterFilter === 'all'}
                        onClick={() => setChapterFilter('all')}
                        style={{ padding: '4px 10px', fontSize: '0.76rem' }}
                      >
                        All ({activeChapters.length})
                      </button>
                      <button
                        type="button"
                        aria-pressed={chapterFilter === 'started'}
                        onClick={() => setChapterFilter('started')}
                        style={{ padding: '4px 10px', fontSize: '0.76rem' }}
                      >
                        Started
                      </button>
                    </div>
                  </div>

                  <div
                    style={{
                      display: 'grid',
                      gap: 10,
                      maxHeight: 470,
                      overflowY: 'auto',
                      paddingRight: 4,
                      paddingBottom: 20,
                    }}
                  >
                    {(() => {
                      const rows = activeChapters
                        .map((ch) => ({
                          ch,
                          progress: computeChapterProgress(ch.id, completedLessonIds, attempts),
                        }))
                        .filter(({ progress }) =>
                          chapterFilter === 'started'
                            ? progress.watchedCount > 0 || progress.testedCount > 0
                            : true
                        );

                      if (rows.length === 0) {
                        return (
                          <div className="surface-paper" style={{ padding: 16 }}>
                            <div style={{ fontWeight: 600, fontSize: '0.92rem' }}>
                              No chapters started yet
                            </div>
                            <p className="small muted" style={{ margin: '4px 0 10px' }}>
                              Switch to All chapters or start Chapter 1 to track your progress here.
                            </p>
                            <button
                              type="button"
                              className="btn btn-sm"
                              onClick={() => setChapterFilter('all')}
                            >
                              Show all chapters
                            </button>
                          </div>
                        );
                      }

                      return rows.map(({ ch, progress }) => {
                        const watchPct =
                          progress.totalLiveCount > 0
                            ? Math.round((progress.watchedCount / progress.totalLiveCount) * 100)
                            : 0;
                        return (
                          <div
                            key={ch.id}
                            className="surface-paper"
                            style={{ padding: '10px 12px', display: 'grid', gap: 6 }}
                          >
                            <div
                              style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                fontSize: '0.86rem',
                                gap: 8,
                              }}
                            >
                              <Link
                                to={`/chapter/${ch.slug}`}
                                style={{
                                  fontWeight: 600,
                                  whiteSpace: 'nowrap',
                                  overflow: 'hidden',
                                  textOverflow: 'ellipsis',
                                }}
                              >
                                Ch {pad2(ch.number)} · {ch.title}
                              </Link>
                              <span
                                className="mono"
                                style={{
                                  flexShrink: 0,
                                  fontSize: '0.76rem',
                                  fontWeight: 700,
                                  color: watchPct > 0 ? 'var(--track-emerald)' : 'var(--ink-muted)',
                                }}
                              >
                                {watchPct}%
                              </span>
                            </div>

                            <div
                              style={{
                                height: 5,
                                borderRadius: 999,
                                background: 'var(--bg-subtle)',
                                overflow: 'hidden',
                              }}
                            >
                              <div
                                style={{
                                  width: `${watchPct}%`,
                                  height: '100%',
                                  background: 'var(--track-emerald)',
                                }}
                              />
                            </div>

                            <div
                              className="small muted tabular"
                              style={{
                                display: 'flex',
                                flexWrap: 'wrap',
                                gap: '4px 12px',
                                fontSize: '0.76rem',
                              }}
                            >
                              <span>
                                Watched:{' '}
                                <strong className="mono" style={{ color: 'var(--ink-primary)' }}>
                                  {progress.watchedCount}/{progress.totalLiveCount}
                                </strong>
                              </span>
                              <span>
                                Practised:{' '}
                                <strong className="mono" style={{ color: 'var(--ink-primary)' }}>
                                  {progress.practisedCount}
                                </strong>
                              </span>
                              <span>
                                Tested:{' '}
                                <strong className="mono" style={{ color: 'var(--ink-primary)' }}>
                                  {progress.testedCount > 0
                                    ? `${progress.testedCount}${
                                        progress.bestScorePct !== null
                                          ? ` (${progress.bestScorePct}%)`
                                          : ''
                                      }`
                                    : '0'}
                                </strong>
                              </span>
                            </div>
                          </div>
                        );
                      });
                    })()}
                  </div>
                </section>

                {/* Right Column: Always-Visible Student Study Focus (My Notes + Targeted Revision) */}
                <div style={{ display: 'grid', gap: 18 }}>
                  {/* Card A: Prominent My Notes (Always Expanded — Core Student Feature) */}
                  <section
                    className="surface-card"
                    style={{
                      padding: 20,
                      display: 'grid',
                      gap: 12,
                      borderTop: '3px solid var(--accent-primary)',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 8,
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <StickyNote size={17} color="var(--accent-primary)" aria-hidden="true" />
                        <h2 className="section-title" style={{ margin: 0, fontSize: '1.05rem' }}>
                          My Notes ({lessonNotes.length})
                        </h2>
                      </div>
                      <span className="pill pill-accent mono" style={{ fontSize: '0.72rem' }}>
                        Timestamp Bookmarks
                      </span>
                    </div>

                    {lessonNotes.length === 0 ? (
                      <div className="surface-paper" style={{ padding: 16 }}>
                        <div style={{ fontWeight: 600, fontSize: '0.92rem' }}>
                          No saved timestamp notes yet.
                        </div>
                        <p className="small muted" style={{ margin: '5px 0 12px', lineHeight: 1.48 }}>
                          While watching any lesson, jot down key formulas or doubts at a specific
                          second so you can jump straight back to that moment before exams.
                        </p>
                        {firstLesson ? (
                          <Link to={`/watch/${firstLesson.slug}`} className="btn btn-sm btn-primary">
                            <Play size={13} aria-hidden="true" />
                            <span>Open a lesson to save notes</span>
                          </Link>
                        ) : (
                          <Link to="/classes" className="btn btn-sm btn-primary">
                            Browse lessons
                          </Link>
                        )}
                      </div>
                    ) : (
                      <div
                        style={{
                          display: 'grid',
                          gap: 10,
                          maxHeight: 280,
                          overflowY: 'auto',
                          paddingRight: 2,
                        }}
                      >
                        {lessonNotes.map((n) => (
                          <article
                            key={n.id}
                            className="surface-paper"
                            style={{
                              padding: 13,
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'flex-start',
                              gap: 10,
                            }}
                          >
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <div
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: 6,
                                  flexWrap: 'wrap',
                                  marginBottom: 6,
                                }}
                              >
                                <span className="pill mono" style={{ fontWeight: 700, fontSize: '0.72rem' }}>
                                  {n.lesson_code}
                                </span>
                                <Link
                                  to={`/watch/${n.lesson_slug}?t=${n.time_sec}`}
                                  className="pill pill-accent mono"
                                  style={{ fontWeight: 600, fontSize: '0.72rem' }}
                                  title={`Jump to ${n.lesson_code} at ${formatDuration(n.time_sec)}`}
                                >
                                  <Play size={10} aria-hidden="true" />
                                  <span>{formatDuration(n.time_sec)}</span>
                                </Link>
                                <span className="small muted" style={{ fontSize: '0.78rem' }}>
                                  {n.lesson_title}
                                </span>
                              </div>

                              <p style={{ margin: 0, fontSize: '0.9rem', lineHeight: 1.48 }}>
                                {n.text}
                              </p>

                              <div className="small muted" style={{ marginTop: 6, fontSize: '0.74rem' }}>
                                Saved {formatDateTime(n.created_at)}
                              </div>
                            </div>

                            {confirmDeleteNoteId === n.id ? (
                              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                                <button
                                  type="button"
                                  className="btn btn-sm"
                                  onClick={() => {
                                    deleteLessonNote(n.id);
                                    setConfirmDeleteNoteId(null);
                                  }}
                                  aria-label={`Confirm delete note from ${n.lesson_code} at ${formatDuration(n.time_sec)}`}
                                  style={{
                                    padding: '4px 8px',
                                    fontSize: '0.75rem',
                                    fontWeight: 700,
                                    color: '#ffffff',
                                    background: 'var(--danger)',
                                    borderColor: 'var(--danger)',
                                  }}
                                >
                                  Delete
                                </button>
                                <button
                                  type="button"
                                  className="btn btn-sm btn-ghost"
                                  onClick={() => setConfirmDeleteNoteId(null)}
                                  style={{ padding: '4px 8px', fontSize: '0.75rem' }}
                                >
                                  Cancel
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                className="btn btn-sm btn-ghost"
                                onClick={() => setConfirmDeleteNoteId(n.id)}
                                aria-label={`Delete note from ${n.lesson_code} at ${formatDuration(n.time_sec)}`}
                                title="Delete note"
                                style={{ color: 'var(--danger)', padding: '4px 6px', flexShrink: 0 }}
                              >
                                <Trash2 size={14} aria-hidden="true" />
                              </button>
                            )}
                          </article>
                        ))}
                      </div>
                    )}
                  </section>

                  {/* Card B: Targeted Revision — Weak Topics to Rewatch */}
                  <section
                    className="surface-card"
                    style={{
                      padding: 20,
                      display: 'grid',
                      gap: 12,
                      borderTop: '3px solid var(--express-amber)',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 8,
                      }}
                    >
                      <div>
                        <div className="eyebrow" style={{ color: 'var(--express-amber)' }}>
                          Targeted revision
                        </div>
                        <h2 className="section-title" style={{ margin: '2px 0 0', fontSize: '1.05rem' }}>
                          Weak topics to rewatch
                        </h2>
                      </div>
                      {weakTopics.length > 0 && (
                        <span className="pill pill-amber mono" style={{ fontSize: '0.72rem' }}>
                          {weakTopics.length} to fix
                        </span>
                      )}
                    </div>

                    {weakTopics.length > 0 ? (
                      <div style={{ display: 'grid', gap: 10 }}>
                        {weakTopics.map((w) => (
                          <div
                            key={w.id}
                            className="surface-paper"
                            style={{
                              padding: 13,
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              flexWrap: 'wrap',
                              gap: 10,
                            }}
                          >
                            <div style={{ minWidth: 0, flex: '1 1 180px' }}>
                              <div
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: 8,
                                  flexWrap: 'wrap',
                                }}
                              >
                                <span style={{ fontWeight: 700, fontSize: '0.92rem' }}>
                                  {w.concept_tag}
                                </span>
                                <span
                                  className="pill pill-amber mono"
                                  style={{ fontSize: '0.7rem' }}
                                >
                                  Missed {w.miss_count}×
                                </span>
                              </div>
                              <div className="small muted" style={{ marginTop: 2, fontSize: '0.8rem' }}>
                                {w.lesson_title || w.lesson_slug}
                              </div>
                            </div>

                            <Link
                              to={`/watch/${w.lesson_slug}?t=${w.time_sec}`}
                              className="btn btn-sm no-print"
                              style={{ borderColor: 'var(--express-amber)', flexShrink: 0 }}
                            >
                              <Play size={12} color="var(--express-amber)" aria-hidden="true" />
                              <span className="mono">
                                Rewatch {w.lesson_code || 'Lesson'} · {formatDuration(w.time_sec)} →
                              </span>
                            </Link>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="surface-paper" style={{ padding: 15 }}>
                        <div style={{ fontWeight: 600, fontSize: '0.92rem' }}>
                          No weak topics flagged yet
                        </div>
                        <p className="small muted" style={{ margin: '4px 0 10px', lineHeight: 1.45 }}>
                          Take any 5-minute chapter check and Frame Sutra will automatically list exact
                          video timestamps for any concept you miss.
                        </p>
                        <Link to="/tests" className="btn btn-sm">
                          Try a 5-min chapter check →
                        </Link>
                      </div>
                    )}
                  </section>
                </div>
              </div>

              {/* Full-Width Live Weekly Parent Report (Only when student has watched or tested) */}
              {(completedLiveCount > 0 || attempts.length > 0) && (
                <section className="surface-card paper-notebook" style={{ padding: 20 }}>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: 10,
                    }}
                  >
                    <div>
                      <div className="eyebrow">Live weekly parent report</div>
                      <h2 className="section-title" style={{ margin: '2px 0 0', fontSize: '1.08rem' }}>
                        {weeklySummary.headline}
                      </h2>
                    </div>

                    <div
                      className="no-print"
                      style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}
                    >
                      <a
                        href={`https://wa.me/?text=${encodeURIComponent(weeklySummary.shareText)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-sm btn-emerald"
                      >
                        <Share2 size={13} aria-hidden="true" />
                        <span>Share on WhatsApp</span>
                      </a>

                      <button
                        type="button"
                        className="btn btn-sm"
                        onClick={() => void handleCopySummary()}
                      >
                        {copyState === 'copied' ? (
                          <Check size={13} color="var(--track-emerald)" aria-hidden="true" />
                        ) : (
                          <Copy size={13} aria-hidden="true" />
                        )}
                        <span>
                          {copyState === 'copied'
                            ? 'Copied!'
                            : copyState === 'failed'
                            ? 'Copy failed'
                            : 'Copy summary'}
                        </span>
                      </button>

                      <button
                        type="button"
                        className="btn btn-sm"
                        onClick={() => window.print()}
                      >
                        <Printer size={13} aria-hidden="true" />
                        <span>Print</span>
                      </button>

                      <span
                        role="status"
                        className="small muted"
                        style={{
                          position: 'absolute',
                          width: 1,
                          height: 1,
                          overflow: 'hidden',
                          clip: 'rect(0, 0, 0, 0)',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {copyState === 'copied'
                          ? 'Weekly parent summary copied to clipboard'
                          : copyState === 'failed'
                          ? 'Unable to copy weekly parent summary'
                          : ''}
                      </span>
                    </div>
                  </div>

                  <dl
                    className="grid-3"
                    style={{
                      margin: '14px 0 0',
                      gap: 12,
                      fontSize: '0.88rem',
                    }}
                  >
                    <div className="surface-paper" style={{ padding: '12px 14px' }}>
                      <dt className="eyebrow" style={{ marginBottom: 4 }}>
                        Lessons watched
                      </dt>
                      <dd style={{ margin: 0 }}>{weeklySummary.lessonsSummary}</dd>
                    </div>

                    <div className="surface-paper" style={{ padding: '12px 14px' }}>
                      <dt className="eyebrow" style={{ marginBottom: 4 }}>
                        Test scores
                      </dt>
                      <dd style={{ margin: 0 }}>{weeklySummary.testSummary}</dd>
                    </div>

                    <div className="surface-paper" style={{ padding: '12px 14px' }}>
                      <dt className="eyebrow" style={{ marginBottom: 4 }}>
                        Weak topics
                      </dt>
                      <dd style={{ margin: 0 }}>{weeklySummary.weakSpotsSummary}</dd>
                    </div>
                  </dl>
                </section>
              )}

              {/* Study Milestones / Badges */}
              {earnedBadges.length > 0 && (
                <div className="surface-card" style={{ padding: 24 }}>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: 14,
                      marginBottom: 18,
                    }}
                  >
                    <div>
                      <div className="eyebrow">
                        <span>
                          Badges · {earnedBadges.length}/{BADGE_DEFINITIONS.length} earned
                        </span>
                      </div>
                      <h2 className="section-title" style={{ marginTop: 4 }}>
                        Study milestones
                      </h2>
                    </div>
                    <div className="no-print">
                      <DeskAvatar
                        role="quartermaster"
                        variant="bust"
                        size={46}
                        showLabel
                        note="Earn badges as you finish lessons & tests"
                      />
                    </div>
                  </div>

                  <div className="badge-grid">
                    {BADGE_DEFINITIONS.map((badge) => {
                      const earned = earnedBadges.includes(badge.id);
                      return (
                        <div
                          key={badge.id}
                          className={`badge-chip ${earned ? 'earned' : 'locked'}`}
                          title={badge.criteria}
                        >
                          <span className="badge-chip-icon" aria-hidden="true">
                            {earned ? <CheckCircle2 size={16} /> : <Award size={15} />}
                          </span>
                          <div style={{ minWidth: 0 }}>
                            <div style={{ fontWeight: 600, fontSize: '0.88rem', lineHeight: 1.25 }}>
                              {badge.title}
                            </div>
                            <div
                              className="mono"
                              style={{
                                fontSize: '0.72rem',
                                color: 'var(--ink-muted)',
                                marginTop: 2,
                              }}
                            >
                              {badge.requirement_label}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Tab 2: Tests, Unlocked Packs & Free Printable PDFs */}
          {activeTab === 'tests' && (
            <div
              id="account-panel-tests"
              role="tabpanel"
              aria-labelledby="account-tab-tests"
              tabIndex={0}
              style={{ display: 'grid', gap: 20 }}
            >
              <section className="surface-card" style={{ padding: 22 }}>
                <div className="eyebrow" style={{ marginBottom: 4 }}>
                  Auto-scored tests
                </div>
                <h2 className="section-title" style={{ marginBottom: 16 }}>
                  My test attempts
                </h2>

                {attempts.length === 0 ? (
                  <div className="surface-paper" style={{ padding: 20 }}>
                    <div style={{ fontWeight: 600 }}>Abhi koi test attempt nahi hai.</div>
                    <p className="small muted" style={{ margin: '6px 0 14px', maxWidth: 520 }}>
                      Once you complete a chapter test pack, your score, accuracy, test report, and
                      rewatch timestamps appear here.
                    </p>
                    <Link to="/tests" className="btn btn-sm btn-primary">
                      Browse chapter tests
                    </Link>
                  </div>
                ) : (
                  <div style={{ display: 'grid', gap: 12 }}>
                    {attempts.map((att) => {
                      const accuracy =
                        att.total > 0 ? Math.round((att.score / att.total) * 100) : 0;
                      return (
                        <div
                          key={att.id}
                          className="surface-paper"
                          style={{
                            padding: 16,
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            flexWrap: 'wrap',
                            gap: 14,
                          }}
                        >
                          <div>
                            <div style={{ fontWeight: 700, fontSize: '0.98rem' }}>
                              {att.pack_title}
                            </div>
                            <div className="small muted" style={{ marginTop: 3 }}>
                              Attempted {formatDateTime(att.submitted_at)}
                            </div>
                          </div>

                          <div
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: 10,
                              flexWrap: 'wrap',
                            }}
                          >
                            <span className="pill pill-emerald mono" style={{ fontWeight: 700 }}>
                              <CheckCircle2 size={13} aria-hidden="true" />
                              <span>
                                {att.score}/{att.total} ({accuracy}%)
                              </span>
                            </span>
                            <Link to={`/attempts/${att.id}`} className="btn btn-sm btn-primary">
                              View test report
                            </Link>
                            <Link to={`/tests/${att.pack_slug}/attempt`} className="btn btn-sm">
                              Retake
                            </Link>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>

              <section className="surface-card" style={{ padding: 22 }}>
                <div className="eyebrow" style={{ marginBottom: 4 }}>
                  Chapter test packs
                </div>
                <h2 className="section-title" style={{ marginBottom: 16 }}>
                  Unlocked chapter packs ({entitlements.length})
                </h2>

                {entitlements.length === 0 ? (
                  <div className="surface-paper" style={{ padding: 20 }}>
                    <div style={{ fontWeight: 600 }}>No chapter test packs unlocked yet.</div>
                    <p className="small muted" style={{ margin: '6px 0 14px', maxWidth: 520 }}>
                      All lesson videos and Chapter 1 Study Kit PDFs below are free. Unlock a
                      Chapter Test Pack (<s className="mono">₹79</s> Free for a limited time)
                      whenever you want auto-scored tests, worked solution PDFs, and timestamped
                      revision links.
                    </p>
                    <Link to="/tests" className="btn btn-sm btn-primary">
                      Explore test packs
                    </Link>
                  </div>
                ) : (
                  <div style={{ display: 'grid', gap: 14 }}>
                    {entitlements.map((ent) => {
                      const pack = TEST_PACKS.find((p) => p.id === ent.test_pack_id);
                      if (!pack) return null;
                      const packResources = RESOURCES.filter(
                        (r) => r.chapter_id === pack.chapter_id && r.access_tier === 'paid'
                      );

                      return (
                        <article
                          key={ent.test_pack_id}
                          className="surface-paper"
                          style={{
                            padding: 18,
                            display: 'grid',
                            gap: 14,
                          }}
                        >
                          <div
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'flex-start',
                              flexWrap: 'wrap',
                              gap: 12,
                            }}
                          >
                            <div>
                              <div
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: 8,
                                  flexWrap: 'wrap',
                                }}
                              >
                                <span className="pill pill-emerald" style={{ fontSize: '0.76rem' }}>
                                  <Unlock size={12} aria-hidden="true" />
                                  <span>Unlocked</span>
                                </span>
                              </div>
                              <h3
                                style={{ margin: '8px 0 2px', fontSize: '1.05rem', fontWeight: 700 }}
                              >
                                {pack.title}
                              </h3>
                              <p className="small muted" style={{ margin: 0 }}>
                                {pack.question_count} questions · {pack.duration_min} min ·{' '}
                                {pack.subtitle}
                              </p>
                            </div>

                            <Link
                              to={`/tests/${pack.slug}/attempt`}
                              className="btn btn-sm btn-emerald"
                            >
                              <Play size={14} aria-hidden="true" />
                              <span>Start test</span>
                            </Link>
                          </div>

                          <div
                            style={{
                              paddingTop: 12,
                              borderTop: '1px solid var(--border-hairline)',
                              display: 'grid',
                              gap: 8,
                            }}
                          >
                            <div className="eyebrow">Included PDFs</div>
                            <ul
                              style={{
                                margin: 0,
                                paddingLeft: 18,
                                display: 'grid',
                                gap: 4,
                                fontSize: '0.88rem',
                                color: 'var(--ink-secondary)',
                              }}
                            >
                              {pack.included_pdfs.map((pdfLabel) => (
                                <li key={pdfLabel}>{pdfLabel}</li>
                              ))}
                            </ul>

                            {packResources.length > 0 && (
                              <div
                                style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 4 }}
                              >
                                {packResources.map((res) => (
                                  <div key={res.id} style={{ display: 'inline-flex', gap: 6 }}>
                                    <button
                                      type="button"
                                      className="btn btn-sm"
                                      onClick={() => setViewerResource(res)}
                                    >
                                      <Eye size={13} aria-hidden="true" />
                                      <span>Preview {res.title}</span>
                                    </button>
                                    <a
                                      href={getDriveDownloadUrl(res.url)}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="btn btn-sm btn-ghost"
                                      aria-label={`Download ${res.title}`}
                                      title="Download PDF"
                                    >
                                      <Download size={13} aria-hidden="true" />
                                    </a>
                                  </div>
                                ))}
                              </div>
                            )}

                            <details style={{ marginTop: 4 }}>
                              <summary
                                className="small muted"
                                style={{ cursor: 'pointer', fontSize: '0.8rem' }}
                              >
                                Purchase details
                              </summary>
                              <div
                                className="mono small muted"
                                style={{ marginTop: 6, fontSize: '0.78rem' }}
                              >
                                Purchased {formatBoughtDate(ent.granted_at)} · Receipt{' '}
                                {ent.source_order_id}
                              </div>
                            </details>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </section>

              <section className="surface-card" style={{ padding: 22 }}>
                <div className="eyebrow" style={{ marginBottom: 4 }}>
                  Open study kit
                </div>
                <h2 className="section-title" style={{ marginBottom: 16 }}>
                  Free printable PDFs ({freeResources.length})
                </h2>

                <div className="grid-3">
                  {freeResources.map((res) => (
                    <div key={res.id} className="surface-paper pdf-resource-card">
                      <div className="pdf-resource-card-top">
                        <span className="pill pill-emerald" style={{ fontSize: '0.76rem' }}>
                          Free PDF
                        </span>
                        <a
                          href={getDriveDownloadUrl(res.url)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn btn-ghost btn-sm"
                          aria-label={`Download ${res.title}`}
                          title="Direct PDF download"
                          style={{ padding: 6 }}
                        >
                          <Download size={14} aria-hidden="true" />
                        </a>
                      </div>

                      <button
                        type="button"
                        className="pdf-resource-card-trigger"
                        onClick={() => setViewerResource(res)}
                      >
                        <div>
                          <div style={{ fontWeight: 700, fontSize: '0.96rem' }}>{res.title}</div>
                          <div className="small muted" style={{ marginTop: 4 }}>
                            {res.subtitle}
                          </div>
                        </div>
                        <div className="pdf-resource-card-foot">
                          <span
                            className="mono"
                            style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}
                          >
                            {res.pages_label}
                          </span>
                          <span
                            style={{
                              fontSize: '0.82rem',
                              color: 'var(--accent-primary)',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 4,
                              fontWeight: 600,
                            }}
                          >
                            <Eye size={13} aria-hidden="true" />
                            <span>Preview</span>
                          </span>
                        </div>
                      </button>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}

          {/* Tab 3: Settings & Minor Privacy */}
          {activeTab === 'settings' && (
            <div
              id="account-panel-settings"
              role="tabpanel"
              aria-labelledby="account-tab-settings"
              tabIndex={0}
              style={{ display: 'grid', gap: 20 }}
            >
              <section className="surface-card" style={{ padding: 22, display: 'grid', gap: 18 }}>
                <div>
                  <div className="eyebrow">Preferences &amp; account</div>
                  <h2 className="section-title" style={{ marginTop: 4 }}>
                    Study plan &amp; appearance
                  </h2>
                </div>

                {/* Study plan row */}
                <div
                  className="surface-paper"
                  style={{
                    padding: 16,
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: 14,
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.96rem' }}>Study plan</div>
                    {studyPlan ? (
                      <div className="small muted" style={{ marginTop: 4 }}>
                        Class {studyPlan.classGrade} · {studyPlan.board} · Goal:{' '}
                        {studyPlan.examGoal} · Exam month: {studyPlan.examMonth}
                      </div>
                    ) : (
                      <div className="small muted" style={{ marginTop: 4 }}>
                        No study plan saved yet. Set your class, board, exam goal, and exam month.
                      </div>
                    )}
                  </div>
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => setOnboardingOpen(true)}
                  >
                    <SlidersHorizontal size={14} aria-hidden="true" />
                    <span>{studyPlan ? 'Edit study plan' : 'Set study plan'}</span>
                  </button>
                </div>

                {/* Theme preference row */}
                <div
                  className="surface-paper"
                  style={{
                    padding: 16,
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: 14,
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.96rem' }}>Appearance</div>
                    <div className="small muted" style={{ marginTop: 4 }}>
                      Choose Day, Night, Paper (grid), or follow your System setting.
                    </div>
                  </div>
                  <div className="segmented" role="group" aria-label="Appearance theme" style={{ flexWrap: 'wrap', maxWidth: '100%' }}>
                    {(
                      [
                        ['light', 'Day'],
                        ['dark', 'Night'],
                        ['paper', 'Paper'],
                        ['light dark', 'System'],
                      ] as [ColorSchemePref, string][]
                    ).map(([val, label]) => (
                      <button
                        key={val}
                        type="button"
                        aria-pressed={colorScheme === val}
                        onClick={() => setExplicitTheme(val)}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Video Playback Defaults (Speed & Quality) */}
                <div
                  className="surface-paper"
                  style={{
                    padding: 16,
                    display: 'grid',
                    gap: 14,
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.96rem' }}>Video playback defaults</div>
                    <div className="small muted" style={{ marginTop: 4 }}>
                      Choose your default lesson speed and preferred video quality for 4G data saving.
                    </div>
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: 10,
                    }}
                  >
                    <span className="small" style={{ fontWeight: 600 }}>Default speed</span>
                    <div className="segmented" role="group" aria-label="Default playback speed" style={{ flexWrap: 'wrap', maxWidth: '100%' }}>
                      {([0.75, 1, 1.25, 1.5, 1.75, 2] as const).map((rate) => (
                        <button
                          key={rate}
                          type="button"
                          aria-pressed={defaultPlaybackRate === rate}
                          onClick={() => setDefaultPlaybackRate(rate)}
                        >
                          {rate}×
                        </button>
                      ))}
                    </div>
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: 10,
                    }}
                  >
                    <span className="small" style={{ fontWeight: 600 }}>Preferred quality</span>
                    <div className="segmented" role="group" aria-label="Preferred video quality" style={{ flexWrap: 'wrap', maxWidth: '100%' }}>
                      {(
                        [
                          ['auto', 'Auto'],
                          ['medium', '360p Saver'],
                          ['large', '480p'],
                          ['hd720', '720p HD'],
                          ['hd1080', '1080p'],
                        ] as const
                      ).map(([val, label]) => (
                        <button
                          key={val}
                          type="button"
                          aria-pressed={defaultVideoQuality === val}
                          onClick={() => setDefaultVideoQuality(val)}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Account sign out / sign in row */}
                <div
                  className="surface-paper"
                  style={{
                    padding: 16,
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: 14,
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.96rem' }}>Google account</div>
                    <div className="small muted" style={{ marginTop: 4 }}>
                      {user
                        ? `Signed in as ${user.email || user.displayName || 'Google user'}.`
                        : 'Sign in with Google to sync progress across devices.'}
                    </div>
                  </div>
                  {user ? (
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() => void signOutUser()}
                    >
                      <LogOut size={14} aria-hidden="true" />
                      <span>Sign out</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="btn btn-sm btn-primary"
                      onClick={() => void signIn()}
                    >
                      Sign in with Google
                    </button>
                  )}
                </div>
              </section>

              {/* Minor Privacy: Delete account & study data */}
              <section
                className="surface-card"
                style={{
                  padding: 22,
                  borderColor: 'var(--danger)',
                }}
              >
                <div className="eyebrow" style={{ color: 'var(--danger)' }}>
                  <ShieldAlert size={14} aria-hidden="true" />
                  <span>Privacy &amp; student data control</span>
                </div>
                <h2 className="section-title" style={{ marginTop: 4 }}>
                  Delete my account &amp; study data
                </h2>
                <p className="small muted" style={{ margin: '8px 0 14px', maxWidth: 640 }}>
                  You can erase all saved study records at any time. This permanently deletes your
                  synced Firestore study progress, unlocked pack entitlements, test attempt reports,
                  and all local timestamp notes, study plan, and watch history on this device
                  {user ? ', then signs you out' : ''}.
                </p>

                {!confirmDeleteOpen ? (
                  <button
                    type="button"
                    className="btn btn-sm"
                    style={{
                      borderColor: 'var(--danger)',
                      color: 'var(--danger)',
                      background: 'var(--danger-soft)',
                    }}
                    onClick={() => setConfirmDeleteOpen(true)}
                  >
                    <Trash2 size={14} aria-hidden="true" />
                    <span>Delete my data</span>
                  </button>
                ) : (
                  <div
                    className="surface-paper"
                    style={{
                      padding: 14,
                      borderColor: 'var(--danger)',
                      background: 'var(--danger-soft)',
                      display: 'grid',
                      gap: 10,
                    }}
                  >
                    <div style={{ fontWeight: 700, fontSize: '0.92rem', color: 'var(--danger)' }}>
                      Confirm permanent deletion
                    </div>
                    <p className="small" style={{ margin: 0 }}>
                      This cannot be undone. All progress, test attempts, entitlements, and notes
                      will be removed immediately.
                    </p>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                      <button
                        type="button"
                        className="btn btn-sm"
                        disabled={deletingData}
                        style={{
                          background: 'var(--danger)',
                          borderColor: 'var(--danger)',
                          color: '#ffffff',
                        }}
                        onClick={() => void handleDeleteAccountData()}
                      >
                        {deletingData ? 'Deleting…' : 'Yes, permanently delete'}
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm"
                        disabled={deletingData}
                        onClick={() => setConfirmDeleteOpen(false)}
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
              </section>

              {import.meta.env.DEV && (
                <section className="surface-paper" style={{ padding: 18 }}>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      flexWrap: 'wrap',
                      gap: 10,
                    }}
                  >
                    <span className="small muted">Dev controls (hidden in production builds)</span>
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        className="btn btn-sm"
                        onClick={() => void togglePackDemo(TEST_PACKS[0].id)}
                      >
                        {isPackUnlocked(TEST_PACKS[0].id)
                          ? 'Lock Ch 1 Pack (Dev)'
                          : 'Unlock Ch 1 Pack (Dev)'}
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm"
                        onClick={() => void resetDemoState()}
                      >
                        <RotateCcw size={13} aria-hidden="true" />
                        <span>Reset Dev State</span>
                      </button>
                    </div>
                  </div>
                </section>
              )}
            </div>
          )}
        </section>

        <PdfViewerDialog
          resource={viewerResource}
          onClose={() => setViewerResource(null)}
        />
      </div>
    </main>
  );
}

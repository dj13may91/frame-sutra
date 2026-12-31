import {
  ArrowRight,
  Bell,
  BellRing,
  Check,
  ChevronRight,
  Clock,
  FileText,
  Flame,
  Moon,
  Notebook,
  Play,
  Search,
  Sparkles,
  Sun,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { PdfViewerDialog } from '../components/PdfViewerDialog';
import {
  CHAPTERS,
  COURSES,
  LESSONS,
  RESOURCES,
  formatDuration,
  getLessonBySlug,
  getLessonsForChapter,
  pad2,
} from '../data/seed';
import { useStudy } from '../state/StudyContext';
import type { Resource } from '../types/schema';
import { computeChapterProgress } from '../utils/learning';

interface HomePageProps {
  onOpenJump?: () => void;
}

export function HomePage({ onOpenJump }: HomePageProps) {
  const {
    user,
    watchHistory,
    completedLessonIds,
    studyPlan,
    setOnboardingOpen,
    streakDays,
    attempts,
    notifyChapterIds,
    toggleNotifyChapter,
    colorScheme,
  } = useStudy();

  const [selectedGrade, setSelectedGrade] = useState<9 | 10>(studyPlan?.classGrade ?? 9);
  const [selectedSubject, setSelectedSubject] = useState<'Maths' | 'Science'>('Maths');
  const [viewerResource, setViewerResource] = useState<Resource | null>(null);
  const [pdfMenuOpen, setPdfMenuOpen] = useState(false);
  const lessonsPanelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (studyPlan?.classGrade) {
      setSelectedGrade(studyPlan.classGrade);
    }
  }, [studyPlan?.classGrade]);

  const activeContinue = useMemo(() => {
    for (const entry of watchHistory) {
      const lesson = getLessonBySlug(entry.lesson_slug);
      if (!lesson) continue;
      const chapter = CHAPTERS.find((c) => c.id === lesson.chapter_id);
      return { entry, lesson, chapter };
    }
    return null;
  }, [watchHistory]);

  const activeCourse = useMemo(
    () =>
      COURSES.find((c) => c.class_grade === selectedGrade && c.subject === selectedSubject) ??
      COURSES[0],
    [selectedGrade, selectedSubject]
  );

  const courseChapters = useMemo(
    () => CHAPTERS.filter((ch) => ch.course_id === activeCourse.id),
    [activeCourse.id]
  );

  const publishedChapters = useMemo(
    () => courseChapters.filter((ch) => ch.is_published),
    [courseChapters]
  );

  const upcomingChapters = useMemo(
    () => courseChapters.filter((ch) => !ch.is_published),
    [courseChapters]
  );

  const [selectedChapterId, setSelectedChapterId] = useState<string>(
    () => activeContinue?.chapter?.id ?? publishedChapters[0]?.id ?? CHAPTERS[0].id
  );

  // Ensure selected chapter stays valid when switching Class or Subject
  useEffect(() => {
    if (publishedChapters.length === 0) return;
    if (!publishedChapters.some((ch) => ch.id === selectedChapterId)) {
      setSelectedChapterId(publishedChapters[0].id);
    }
  }, [publishedChapters, selectedChapterId]);

  const activeChapter =
    publishedChapters.find((ch) => ch.id === selectedChapterId) ?? publishedChapters[0] ?? null;

  const activeChapterLessons = useMemo(
    () => (activeChapter ? getLessonsForChapter(activeChapter.id) : []),
    [activeChapter]
  );

  const activeLiveLessons = useMemo(
    () => activeChapterLessons.filter((l) => Boolean(l.youtube_video_id)),
    [activeChapterLessons]
  );

  const avgMinutes = useMemo(() => {
    const timed = activeLiveLessons.filter((l) => l.duration_sec > 0);
    if (timed.length === 0) return 10;
    const totalSec = timed.reduce((sum, l) => sum + l.duration_sec, 0);
    return Math.max(1, Math.round(totalSec / timed.length / 60));
  }, [activeLiveLessons]);

  const activeChapterPdfs = useMemo(
    () =>
      activeChapter
        ? RESOURCES.filter((r) => r.chapter_id === activeChapter.id && r.access_tier === 'free')
        : [],
    [activeChapter]
  );

  const activeChapterProgress = useMemo(
    () =>
      activeChapter
        ? computeChapterProgress(activeChapter.id, completedLessonIds, attempts)
        : null,
    [activeChapter, completedLessonIds, attempts]
  );

  const totalLiveLessons = useMemo(
    () => LESSONS.filter((l) => Boolean(l.youtube_video_id)).length,
    []
  );

  const handleSelectChapter = (chapterId: string) => {
    setSelectedChapterId(chapterId);
    setPdfMenuOpen(false);
    if (typeof window !== 'undefined' && window.innerWidth < 768) {
      window.requestAnimationFrame(() => {
        lessonsPanelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }
  };

  const firstName = user?.displayName?.split(/\s+/)[0];
  const themeLabel =
    colorScheme === 'dark' ? 'Slate' : colorScheme === 'paper' ? 'Paper' : 'Daylight';
  const ThemeIcon =
    colorScheme === 'dark' ? Moon : colorScheme === 'paper' ? Notebook : Sun;

  return (
    <main className="page">
      <div className="container" style={{ display: 'grid', gap: 18 }}>
        {/* 1. Compact Study Launcher Header */}
        <section
          className="surface-card"
          aria-label="Study launcher header"
          style={{
            padding: '18px 22px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 14,
          }}
        >
          <div style={{ display: 'grid', gap: 6, flex: '1 1 360px', minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <span className="pill pill-emerald" style={{ fontWeight: 700 }}>
                Free Forever · NCERT 2026
              </span>
              <span className="pill pill-accent">
                {publishedChapters.length} Live Chapters · {totalLiveLessons} Quick Lessons
              </span>
              {streakDays > 0 && (
                <span className="pill pill-amber">
                  <Flame size={12} aria-hidden="true" />
                  <span>{streakDays}-day streak</span>
                </span>
              )}
            </div>
            <h1
              className="page-title"
              style={{ margin: 0, fontSize: 'clamp(1.35rem, 2.4vw, 1.75rem)', lineHeight: 1.2 }}
            >
              {firstName
                ? `Welcome back, ${firstName}. Pick a quick lesson to start.`
                : 'Visual NCERT Maths & Science, Zero Ratta.'}
            </h1>
            <p className="small muted" style={{ margin: 0 }}>
              Quick ~10-min classroom lessons targeting <strong>one topic at a time</strong> — no 2-hour marathons.
              Play any lesson in 1–2 clicks with free auto-synced PDFs.
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            {activeContinue && (
              <Link
                to={`/watch/${activeContinue.entry.lesson_slug}?t=${Math.floor(activeContinue.entry.time_sec)}&autoplay=1`}
                className="btn btn-primary"
              >
                <Play size={15} aria-hidden="true" />
                <span>
                  Resume {activeContinue.lesson.code} · {formatDuration(activeContinue.entry.time_sec)}
                </span>
              </Link>
            )}
            {onOpenJump && (
              <button
                type="button"
                className="btn btn-sm"
                onClick={onOpenJump}
                aria-label="Search lessons, topics, and PDFs"
              >
                <Search size={14} aria-hidden="true" />
                <span>Search</span>
                <kbd className="mono" style={{ fontSize: '0.72rem', opacity: 0.75 }}>
                  ⌘K
                </kbd>
              </button>
            )}
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => setOnboardingOpen(true)}
              style={{
                borderColor: 'var(--accent-primary)',
                background: 'var(--accent-primary-soft)',
                color: 'var(--accent-primary-ink)',
                fontWeight: 600,
              }}
            >
              <ThemeIcon size={14} aria-hidden="true" />
              <span>Theme: {themeLabel} · Plan</span>
            </button>
          </div>
        </section>

        {/* 2. Step 1 & 2: Class -> Subject Selector Bar */}
        <section
          aria-label="Select class and subject"
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 12,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span className="eyebrow">1. Class</span>
              <div className="segmented" role="group" aria-label="Choose class">
                <button
                  type="button"
                  aria-pressed={selectedGrade === 9}
                  onClick={() => setSelectedGrade(9)}
                >
                  Class 9
                </button>
                <button
                  type="button"
                  aria-pressed={selectedGrade === 10}
                  onClick={() => setSelectedGrade(10)}
                >
                  Class 10
                </button>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span className="eyebrow">2. Subject</span>
              <div className="segmented" role="group" aria-label="Choose subject">
                <button
                  type="button"
                  aria-pressed={selectedSubject === 'Maths'}
                  onClick={() => setSelectedSubject('Maths')}
                >
                  Maths
                </button>
                <button
                  type="button"
                  aria-pressed={selectedSubject === 'Science'}
                  onClick={() => setSelectedSubject('Science')}
                >
                  Science
                </button>
              </div>
            </div>
          </div>

          <Link to="/classes" className="btn btn-sm btn-ghost">
            <span>All chapters</span>
            <ArrowRight size={14} aria-hidden="true" />
          </Link>
        </section>

        {/* 3. Step 3 & 4: Master-Detail Chapters -> Sticky Always-Expanded Lessons */}
        {publishedChapters.length === 0 ? (
          <section className="surface-card" style={{ padding: 24, display: 'grid', gap: 12 }}>
            <span className="pill">Coming Soon</span>
            <h2 className="section-title" style={{ margin: 0 }}>
              Class {selectedGrade} {selectedSubject} — In Production
            </h2>
            <p className="small muted" style={{ margin: 0, maxWidth: '60ch' }}>
              Class 9 Mathematics ({CHAPTERS.filter((c) => c.is_published).length} live chapters) is live now with
              short, single-topic Hinglish lessons and free Drive PDFs. Class {selectedGrade} {selectedSubject} is next.
            </p>
            <div>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => {
                  setSelectedGrade(9);
                  setSelectedSubject('Maths');
                }}
              >
                Switch to Class 9 Maths
              </button>
            </div>
          </section>
        ) : (
          <section
            aria-label="Chapters and lessons"
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))',
              gap: 20,
              alignItems: 'start',
            }}
          >
            {/* Left Column: 3. Chapters List */}
            <div className="surface-card" style={{ padding: 16, display: 'grid', gap: 10 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                <span className="eyebrow">3. Pick a Chapter ({publishedChapters.length} Live)</span>
                <span className="small muted">{activeCourse.board_edition}</span>
              </div>

              <div style={{ display: 'grid', gap: 8 }} role="listbox" aria-label="Choose chapter">
                {publishedChapters.map((ch) => {
                  const isSelected = activeChapter?.id === ch.id;
                  const chLiveLessons = getLessonsForChapter(ch.id).filter((l) => Boolean(l.youtube_video_id));
                  const chProg = computeChapterProgress(ch.id, completedLessonIds, attempts);
                  const hasOneShot = chLiveLessons.some((l) => l.kind === 'revision');
                  const liveCount = chLiveLessons.length;
                  const avgChMin = (() => {
                    const timed = chLiveLessons.filter((l) => l.duration_sec > 0);
                    if (timed.length === 0) return 10;
                    return Math.max(1, Math.round(timed.reduce((s, l) => s + l.duration_sec, 0) / timed.length / 60));
                  })();

                  return (
                    <button
                      key={ch.id}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      onClick={() => handleSelectChapter(ch.id)}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 10,
                        padding: '11px 12px',
                        borderRadius: 'var(--radius-sm)',
                        border: `1.5px solid ${isSelected ? 'var(--accent-primary)' : 'var(--border-hairline)'}`,
                        background: isSelected ? 'var(--accent-primary-soft)' : 'var(--bg-paper)',
                        textAlign: 'left',
                        cursor: 'pointer',
                      }}
                    >
                      <div style={{ minWidth: 0 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                          <span className="mono small" style={{ fontWeight: 700, color: 'var(--accent-primary)' }}>
                            Ch {pad2(ch.number)}
                          </span>
                          <span className="small muted">
                            · {liveCount} {liveCount === 1 ? 'quick video' : `quick topics (~${avgChMin}m each)`}
                          </span>
                          {hasOneShot && (
                            <span
                              className="mono"
                              style={{
                                fontSize: '0.68rem',
                                fontWeight: 700,
                                color: '#ffffff',
                                background: 'var(--express-purple)',
                                padding: '2px 7px',
                                borderRadius: 999,
                              }}
                            >
                              One-Shot
                            </span>
                          )}
                        </div>
                        <div style={{ fontWeight: 600, fontSize: '0.95rem', marginTop: 2 }}>
                          {ch.title}
                        </div>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                        <span className="mono small" style={{ color: 'var(--track-emerald)', fontWeight: 700 }}>
                          {chProg.watchedCount}/{chProg.totalLiveCount}
                        </span>
                        <ChevronRight
                          size={16}
                          aria-hidden="true"
                          style={{
                            color: isSelected ? 'var(--accent-primary)' : 'var(--ink-muted)',
                            opacity: isSelected ? 1 : 0.45,
                          }}
                        />
                      </div>
                    </button>
                  );
                })}
              </div>

              {upcomingChapters.length > 0 && (
                <div style={{ paddingTop: 10, borderTop: '1px solid var(--border-hairline)', display: 'grid', gap: 6 }}>
                  <span className="small muted" style={{ fontWeight: 600 }}>
                    Upcoming chapters
                  </span>
                  {upcomingChapters.map((ch) => {
                    const notified = notifyChapterIds.includes(ch.id);
                    return (
                      <div
                        key={ch.id}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: 8,
                          padding: '6px 0',
                        }}
                      >
                        <span className="small muted">
                          <strong className="mono">Ch {pad2(ch.number)}</strong> · {ch.title}
                        </span>
                        <button
                          type="button"
                          className={`btn btn-sm ${notified ? 'btn-emerald' : 'btn-ghost'}`}
                          onClick={() => toggleNotifyChapter(ch.id)}
                          aria-pressed={notified}
                        >
                          {notified ? <BellRing size={13} aria-hidden="true" /> : <Bell size={13} aria-hidden="true" />}
                          <span>{notified ? 'Notified' : 'Notify'}</span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Right Column: 4. Sticky Anchored Lessons Panel + Clean Unified PDF Kit */}
            {activeChapter && (
              <div
                ref={lessonsPanelRef}
                className="surface-card paper-notebook"
                style={{
                  padding: 20,
                  display: 'grid',
                  gap: 14,
                  position: 'sticky',
                  top: 80,
                  borderLeft: '4px solid var(--accent-primary)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap' }}>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <span className="pill pill-accent mono" style={{ fontWeight: 700, fontSize: '0.74rem' }}>
                        4. Lessons for Ch {pad2(activeChapter.number)}
                      </span>
                      <span
                        className="mono"
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 4,
                          fontSize: '0.74rem',
                          fontWeight: 700,
                          color: '#ffffff',
                          background: 'var(--express-purple)',
                          padding: '3px 9px',
                          borderRadius: 999,
                        }}
                      >
                        <Clock size={12} aria-hidden="true" />
                        <span>Quick ~{avgMinutes}-min lessons · 1 topic at a time</span>
                      </span>
                    </div>
                    <h2 className="section-title" style={{ marginTop: 8, fontSize: '1.22rem' }}>
                      {activeChapter.title}
                    </h2>
                    <p className="small muted" style={{ margin: '4px 0 0' }}>
                      {activeChapter.summary}
                    </p>
                  </div>
                  {activeChapterProgress && (
                    <span className="pill pill-emerald mono" style={{ fontWeight: 700 }}>
                      {activeChapterProgress.watchedCount}/{activeChapterProgress.totalLiveCount} Done
                    </span>
                  )}
                </div>

                {/* Single Unified Free Study Kit Row (zero multi-button clutter) */}
                {activeChapterPdfs.length > 0 && (
                  <div
                    className="surface-paper"
                    style={{
                      padding: '10px 12px',
                      display: 'grid',
                      gap: 8,
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        flexWrap: 'wrap',
                        gap: 8,
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <FileText size={15} color="var(--track-emerald)" aria-hidden="true" />
                        <span className="small" style={{ fontWeight: 600 }}>
                          Free Chapter PDFs (Auto-synced)
                        </span>
                      </div>
                      {activeChapterPdfs.length === 1 ? (
                        <button
                          type="button"
                          className="btn btn-sm btn-emerald"
                          onClick={() => setViewerResource(activeChapterPdfs[0])}
                        >
                          <span>Free Study Kit (All PDFs)</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="btn btn-sm btn-emerald"
                          aria-expanded={pdfMenuOpen}
                          onClick={() => setPdfMenuOpen((o) => !o)}
                        >
                          <span>Free Study Kit ({activeChapterPdfs.length} PDFs)</span>
                        </button>
                      )}
                    </div>

                    {activeChapterPdfs.length > 1 && pdfMenuOpen && (
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', paddingTop: 4 }}>
                        {activeChapterPdfs.map((pdf) => (
                          <button
                            key={pdf.id}
                            type="button"
                            className="btn btn-sm"
                            onClick={() => setViewerResource(pdf)}
                          >
                            <FileText size={13} aria-hidden="true" />
                            <span>{pdf.title.replace(/^Chapter \d+\s*·?\s*/i, '')}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Always-Expanded Live Lesson List — 1 Click to Play */}
                <div style={{ display: 'grid', gap: 8 }} aria-label={`Lessons in ${activeChapter.title}`}>
                  {activeLiveLessons.map((lesson) => {
                    const done = completedLessonIds.includes(lesson.id);
                    const isOneShot = lesson.kind === 'revision';

                    return (
                      <Link
                        key={lesson.id}
                        to={`/watch/${lesson.slug}?autoplay=1`}
                        className="surface-paper"
                        style={{
                          padding: '11px 13px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 12,
                          border: `1px solid ${isOneShot ? 'var(--express-purple)' : 'var(--border-hairline)'}`,
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                          <span
                            className="mono"
                            style={{
                              minWidth: 34,
                              height: 28,
                              padding: '0 8px',
                              borderRadius: 8,
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontSize: '0.76rem',
                              fontWeight: 700,
                              background: done
                                ? 'var(--track-emerald-soft)'
                                : isOneShot
                                  ? 'var(--express-purple-soft)'
                                  : 'var(--accent-primary-soft)',
                              color: done
                                ? 'var(--track-emerald)'
                                : isOneShot
                                  ? 'var(--express-purple)'
                                  : 'var(--accent-primary-ink)',
                              flexShrink: 0,
                            }}
                          >
                            {done ? <Check size={14} strokeWidth={2.8} /> : lesson.code}
                          </span>
                          <div style={{ minWidth: 0 }}>
                            <div style={{ fontWeight: 600, fontSize: '0.94rem' }}>{lesson.title}</div>
                            <div className="mono small muted" style={{ fontSize: '0.76rem' }}>
                              {formatDuration(lesson.duration_sec)}
                              {lesson.chapters_json.length > 0
                                ? ` · ${lesson.chapters_json.length} timestamps`
                                : ''}
                            </div>
                          </div>
                        </div>

                        <span className="btn btn-sm btn-primary" style={{ flexShrink: 0 }}>
                          <Play size={13} aria-hidden="true" />
                          <span>Play</span>
                        </span>
                      </Link>
                    );
                  })}
                </div>

                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: 10,
                    paddingTop: 8,
                    borderTop: '1px solid var(--border-hairline)',
                  }}
                >
                  <Link to={`/chapter/${activeChapter.slug}`} className="btn btn-sm">
                    <span>Open full chapter hub &amp; test</span>
                    <ArrowRight size={14} aria-hidden="true" />
                  </Link>
                  <Link to="/parents" className="btn btn-sm btn-ghost">
                    <Sparkles size={13} aria-hidden="true" />
                    <span>For parents &amp; free promise</span>
                  </Link>
                </div>
              </div>
            )}
          </section>
        )}

        <PdfViewerDialog resource={viewerResource} onClose={() => setViewerResource(null)} />
      </div>
    </main>
  );
}

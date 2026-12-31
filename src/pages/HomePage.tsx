import {
  ArrowRight,
  Check,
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
import { useEffect, useMemo, useState } from 'react';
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

type HubView = 'chapters' | 'oneshots';

export function HomePage({ onOpenJump }: HomePageProps) {
  const {
    user,
    watchHistory,
    completedLessonIds,
    studyPlan,
    setOnboardingOpen,
    streakDays,
    attempts,
    colorScheme,
  } = useStudy();

  const [selectedGrade, setSelectedGrade] = useState<9 | 10>(studyPlan?.classGrade ?? 9);
  const [selectedSubject, setSelectedSubject] = useState<'Maths' | 'Science'>('Maths');
  const [hubView, setHubView] = useState<HubView>('chapters');
  const [viewerResource, setViewerResource] = useState<Resource | null>(null);
  const [pdfMenuOpen, setPdfMenuOpen] = useState(false);

  useEffect(() => {
    if (studyPlan?.classGrade) {
      setSelectedGrade(studyPlan.classGrade);
    }
  }, [studyPlan?.classGrade]);

  const activeContinue = useMemo(() => {
    for (const entry of watchHistory) {
      const lesson = getLessonBySlug(entry.lesson_slug);
      if (!lesson || !lesson.youtube_video_id) continue;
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

  const publishedChapters = useMemo(
    () => CHAPTERS.filter((ch) => ch.course_id === activeCourse.id && ch.is_published),
    [activeCourse.id]
  );

  // Full multi-lesson chapters (2+ live lessons) vs single-video One-Shot revision chapters
  const fullChapters = useMemo(
    () =>
      publishedChapters.filter(
        (ch) => getLessonsForChapter(ch.id).filter((l) => Boolean(l.youtube_video_id)).length > 1
      ),
    [publishedChapters]
  );

  // All live One-Shot videos across published chapters for the active course
  const oneShotItems = useMemo(() => {
    return publishedChapters
      .map((ch) => {
        const live = getLessonsForChapter(ch.id).filter((l) => Boolean(l.youtube_video_id));
        const oneShot =
          live.find((l) => l.kind === 'revision' || /one[\s-]*shot/i.test(l.title)) ??
          (live.length === 1 ? live[0] : null);
        if (!oneShot) return null;
        const pdfs = RESOURCES.filter((r) => r.chapter_id === ch.id && r.access_tier === 'free');
        return { chapter: ch, lesson: oneShot, pdfs };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null);
  }, [publishedChapters]);

  const [selectedChapterId, setSelectedChapterId] = useState<string>(
    () => activeContinue?.chapter?.id ?? fullChapters[0]?.id ?? publishedChapters[0]?.id ?? CHAPTERS[0].id
  );

  useEffect(() => {
    const pool = fullChapters.length > 0 ? fullChapters : publishedChapters;
    if (pool.length === 0) return;
    if (!pool.some((ch) => ch.id === selectedChapterId)) {
      setSelectedChapterId(pool[0].id);
    }
  }, [fullChapters, publishedChapters, selectedChapterId]);

  const activeChapter =
    fullChapters.find((ch) => ch.id === selectedChapterId) ??
    fullChapters[0] ??
    publishedChapters[0] ??
    null;

  const activeLiveLessons = useMemo(
    () =>
      activeChapter
        ? getLessonsForChapter(activeChapter.id).filter((l) => Boolean(l.youtube_video_id))
        : [],
    [activeChapter]
  );

  const avgMinutes = useMemo(() => {
    const timed = activeLiveLessons.filter((l) => l.duration_sec > 0);
    if (timed.length === 0) return 10;
    return Math.max(
      1,
      Math.round(timed.reduce((sum, l) => sum + l.duration_sec, 0) / timed.length / 60)
    );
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

  // Hero media card: Continue Watching (returning) OR Start Ch 01 L01 (new visitor)
  const heroLesson =
    activeContinue?.lesson ??
    LESSONS.find((l) => l.chapter_id === 'ch-01' && Boolean(l.youtube_video_id)) ??
    LESSONS[0];
  const heroChapter =
    activeContinue?.chapter ?? CHAPTERS.find((c) => c.id === heroLesson.chapter_id) ?? CHAPTERS[0];
  const heroChapterProgress = computeChapterProgress(heroChapter.id, completedLessonIds, attempts);
  const heroPct =
    heroChapterProgress.totalLiveCount > 0
      ? Math.round((heroChapterProgress.watchedCount / heroChapterProgress.totalLiveCount) * 100)
      : 0;
  const heroWatchUrl = activeContinue
    ? `/watch/${activeContinue.entry.lesson_slug}?t=${Math.floor(activeContinue.entry.time_sec)}&autoplay=1`
    : `/watch/${heroLesson.slug}?autoplay=1`;

  const firstName = user?.displayName?.split(/\s+/)[0];
  const themeLabel =
    colorScheme === 'dark' ? 'Slate' : colorScheme === 'paper' ? 'Paper' : 'Daylight';
  const ThemeIcon =
    colorScheme === 'dark' ? Moon : colorScheme === 'paper' ? Notebook : Sun;

  return (
    <main className="page">
      <div className="container" style={{ display: 'grid', gap: 28 }}>
        {/* 1. Brand + Continue Watching Hero */}
        <section className="fs-hero-grid" aria-label="Frame Sutra welcome and continue watching">
          {/* Left: Brand Identity & Calm Promise */}
          <div
            className="surface-card fs-hero-card"
            style={{ justifyContent: 'space-between', gap: 18 }}
          >
            <div style={{ display: 'grid', gap: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <img
                  src="/brand/frame-sutra-icon.webp"
                  alt=""
                  width={34}
                  height={34}
                  style={{ borderRadius: 8 }}
                />
                <span style={{ fontWeight: 800, fontSize: '1.05rem', letterSpacing: '-0.02em' }}>
                  Frame Sutra
                </span>
                <span className="pill pill-emerald" style={{ fontWeight: 700, fontSize: '0.76rem' }}>
                  Free Forever · NCERT 2026
                </span>
                {streakDays > 0 && (
                  <span className="pill pill-amber" style={{ fontSize: '0.76rem' }}>
                    <Flame size={12} aria-hidden="true" />
                    <span>{streakDays}-day streak</span>
                  </span>
                )}
              </div>

              <h1 className="hero-display" style={{ margin: 0 }}>
                {firstName
                  ? `Welcome back, ${firstName}.`
                  : 'Visual NCERT Maths, Zero Ratta.'}
              </h1>

              <p className="muted" style={{ margin: 0, maxWidth: '48ch', fontSize: '0.98rem', lineHeight: 1.55 }}>
                Short ~10-minute Hinglish classroom lessons — one topic at a time — paired with free
                auto-synced chapter PDFs and exact NCERT exercise timestamps.
              </p>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              {onOpenJump && (
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={onOpenJump}
                  aria-label="Search lessons, topics, and PDFs"
                >
                  <Search size={14} aria-hidden="true" />
                  <span>Search topics…</span>
                  <kbd className="mono" style={{ fontSize: '0.72rem', opacity: 0.7 }}>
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
              <Link to="/parents" className="btn btn-sm btn-ghost">
                <Sparkles size={13} aria-hidden="true" />
                <span>For parents</span>
              </Link>
            </div>
          </div>

          {/* Right: Prominent Continue Watching / Start Learning Media Card */}
          <div className="surface-card fs-hero-card" style={{ gap: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
              <span className="eyebrow" style={{ color: 'var(--accent-primary)' }}>
                {activeContinue ? 'Continue Watching' : `Start Here · Ch ${pad2(heroChapter.number)}`}
              </span>
              <span className="mono small" style={{ color: 'var(--track-emerald)', fontWeight: 700 }}>
                {heroChapterProgress.watchedCount}/{heroChapterProgress.totalLiveCount} Done · {heroPct}%
              </span>
            </div>

            <Link to={heroWatchUrl} className="fs-thumb-frame" aria-label={`Play ${heroLesson.title}`}>
              <img
                src={`https://i.ytimg.com/vi/${heroLesson.youtube_video_id}/hqdefault.jpg`}
                alt={heroLesson.title}
                loading="eager"
              />
              <div className="fs-thumb-scrim">
                <span className="mono" style={{ color: '#ffffff', fontSize: '0.78rem', fontWeight: 700 }}>
                  Ch {pad2(heroChapter.number)} · {heroLesson.code}
                </span>
                <span className="mono fs-thumb-duration">
                  {formatDuration(heroLesson.duration_sec)}
                </span>
              </div>
            </Link>

            <div style={{ display: 'grid', gap: 8 }}>
              <div>
                <h2 className="section-title" style={{ margin: 0, fontSize: '1.08rem' }}>
                  {heroLesson.title}
                </h2>
                <div className="small muted" style={{ marginTop: 2 }}>
                  {activeContinue
                    ? `Paused at ${formatDuration(activeContinue.entry.time_sec)} · ${heroChapter.title}`
                    : `${heroChapter.title} · ${heroLesson.chapters_json.length} clickable timestamps`}
                </div>
              </div>

              <div className="fs-progress-track" aria-label="Chapter progress">
                <div className="fs-progress-fill" style={{ width: `${heroPct}%` }} />
              </div>

              <Link to={heroWatchUrl} className="btn btn-primary" style={{ width: '100%' }}>
                <Play size={15} aria-hidden="true" />
                <span>
                  {activeContinue
                    ? `Resume ${heroLesson.code} · ${formatDuration(activeContinue.entry.time_sec)}`
                    : `Start ${heroLesson.code} Free`}
                </span>
              </Link>
            </div>
          </div>
        </section>

        {/* 2. Calm Tabbed Curriculum Hub (No Step Numbers, No 11-Row Spreadsheet) */}
        <section aria-label="Curriculum hub" style={{ display: 'grid', gap: 16 }}>
          {/* Single Clean Controls Row */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 12,
            }}
          >
            <div className="segmented" role="tablist" aria-label="Browse mode">
              <button
                type="button"
                role="tab"
                aria-selected={hubView === 'chapters'}
                onClick={() => setHubView('chapters')}
              >
                Full Chapters ({fullChapters.length})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={hubView === 'oneshots'}
                onClick={() => setHubView('oneshots')}
              >
                One-Shot Revisions ({oneShotItems.length})
              </button>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <div className="segmented" role="group" aria-label="Class">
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

              <div className="segmented" role="group" aria-label="Subject">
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

          {publishedChapters.length === 0 ? (
            <div className="surface-card" style={{ padding: 28, display: 'grid', gap: 12 }}>
              <span className="pill">Coming Soon</span>
              <h2 className="section-title" style={{ margin: 0 }}>
                Class {selectedGrade} {selectedSubject} is in production
              </h2>
              <p className="small muted" style={{ margin: 0, maxWidth: '58ch' }}>
                Class 9 Mathematics is live now with {fullChapters.length} full multi-lesson chapters and{' '}
                {oneShotItems.length} One-Shot revisions.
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
                  Explore Class 9 Maths
                </button>
              </div>
            </div>
          ) : hubView === 'chapters' ? (
            <div style={{ display: 'grid', gap: 16 }}>
              {/* Clean Horizontal Chapter Selector Strip (3 Live Full Chapters) */}
              <div className="fs-chapter-strip" role="listbox" aria-label="Full chapters">
                {fullChapters.map((ch) => {
                  const selected = activeChapter?.id === ch.id;
                  const chProg = computeChapterProgress(ch.id, completedLessonIds, attempts);
                  return (
                    <button
                      key={ch.id}
                      type="button"
                      role="option"
                      aria-selected={selected}
                      className="fs-chapter-chip"
                      onClick={() => {
                        setSelectedChapterId(ch.id);
                        setPdfMenuOpen(false);
                      }}
                    >
                      <div style={{ minWidth: 0 }}>
                        <div className="mono small" style={{ color: 'var(--accent-primary)', fontWeight: 700 }}>
                          Ch {pad2(ch.number)} · {chProg.totalLiveCount} topics
                        </div>
                        <div style={{ fontWeight: 700, fontSize: '0.96rem', marginTop: 2 }}>
                          {ch.title}
                        </div>
                      </div>
                      <span className="mono small" style={{ color: 'var(--track-emerald)', fontWeight: 700, flexShrink: 0 }}>
                        {chProg.watchedCount}/{chProg.totalLiveCount}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Single Calm Surface for Always-Expanded Lessons (No Nested Card Boxes) */}
              {activeChapter && (
                <div className="surface-card paper-notebook" style={{ padding: '22px 24px', display: 'grid', gap: 16 }}>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'flex-start',
                      flexWrap: 'wrap',
                      gap: 14,
                      paddingBottom: 14,
                      borderBottom: '1px solid var(--border-hairline)',
                    }}
                  >
                    <div style={{ display: 'grid', gap: 4, flex: '1 1 320px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                        <span className="mono small" style={{ color: 'var(--accent-primary)', fontWeight: 700 }}>
                          Chapter {pad2(activeChapter.number)}
                        </span>
                        <span className="small muted">·</span>
                        <span className="small muted" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          <Clock size={13} aria-hidden="true" />
                          <span>Quick ~{avgMinutes}-min lessons · 1 topic at a time</span>
                        </span>
                      </div>
                      <h2 className="section-title" style={{ margin: 0, fontSize: '1.28rem' }}>
                        {activeChapter.title}
                      </h2>
                      <p className="small muted" style={{ margin: 0, maxWidth: '68ch' }}>
                        {activeChapter.summary}
                      </p>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      {activeChapterPdfs.length === 1 && (
                        <button
                          type="button"
                          className="btn btn-sm btn-emerald"
                          onClick={() => setViewerResource(activeChapterPdfs[0])}
                        >
                          <FileText size={14} aria-hidden="true" />
                          <span>Free Study Kit (PDFs)</span>
                        </button>
                      )}
                      {activeChapterPdfs.length > 1 && (
                        <button
                          type="button"
                          className="btn btn-sm btn-emerald"
                          aria-expanded={pdfMenuOpen}
                          onClick={() => setPdfMenuOpen((o) => !o)}
                        >
                          <FileText size={14} aria-hidden="true" />
                          <span>Free Study Kit ({activeChapterPdfs.length} PDFs)</span>
                        </button>
                      )}
                      <Link to={`/chapter/${activeChapter.slug}`} className="btn btn-sm">
                        <span>Chapter hub &amp; test</span>
                        <ArrowRight size={14} aria-hidden="true" />
                      </Link>
                    </div>
                  </div>

                  {activeChapterPdfs.length > 1 && pdfMenuOpen && (
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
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

                  {/* Clean Hairline Lesson Rows — Hover-Activated Play Trigger */}
                  <div role="list" aria-label={`Lessons in ${activeChapter.title}`}>
                    {activeLiveLessons.map((lesson) => {
                      const done = completedLessonIds.includes(lesson.id);
                      const isOneShot = lesson.kind === 'revision';
                      return (
                        <Link
                          key={lesson.id}
                          role="listitem"
                          to={`/watch/${lesson.slug}?autoplay=1`}
                          className="fs-lesson-row"
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
                            <span
                              className="mono"
                              style={{
                                minWidth: 36,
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
                                    : 'var(--bg-subtle)',
                                color: done
                                  ? 'var(--track-emerald)'
                                  : isOneShot
                                    ? 'var(--express-purple)'
                                    : 'var(--ink-secondary)',
                                flexShrink: 0,
                              }}
                            >
                              {done ? <Check size={14} strokeWidth={2.8} /> : lesson.code}
                            </span>
                            <div style={{ minWidth: 0 }}>
                              <div style={{ fontWeight: 600, fontSize: '0.96rem' }}>{lesson.title}</div>
                              <div className="mono small muted" style={{ fontSize: '0.78rem', marginTop: 1 }}>
                                {formatDuration(lesson.duration_sec)}
                                {lesson.chapters_json.length > 0
                                  ? ` · ${lesson.chapters_json.length} timestamps`
                                  : ''}
                                {isOneShot ? ' · Full Chapter Revision' : ''}
                              </div>
                            </div>
                          </div>

                          <span className="fs-lesson-play">
                            <Play size={13} aria-hidden="true" />
                            <span>{done ? 'Rewatch' : 'Play'}</span>
                          </span>
                        </Link>
                      );
                    })}
                  </div>

                  {activeChapterProgress && (
                    <div
                      className="small muted"
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: 8,
                        paddingTop: 10,
                        borderTop: '1px solid var(--border-hairline)',
                      }}
                    >
                      <span>
                        Progress: <strong className="mono">{activeChapterProgress.watchedCount}/{activeChapterProgress.totalLiveCount}</strong> lessons watched
                      </span>
                      <Link to="/classes" style={{ fontWeight: 600, color: 'var(--accent-primary)' }}>
                        View all {publishedChapters.length} live &amp; upcoming chapters →
                      </Link>
                    </div>
                  )}
                </div>
              )}
            </div>
          ) : (
            /* Tab B: Clean Visual One-Shot Revisions Grid with Real Thumbnails */
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(275px, 1fr))',
                gap: 16,
              }}
            >
              {oneShotItems.map(({ chapter, lesson, pdfs }) => (
                <article
                  key={lesson.id}
                  className="surface-card"
                  style={{ padding: 14, display: 'grid', gap: 10, alignContent: 'space-between' }}
                >
                  <div style={{ display: 'grid', gap: 10 }}>
                    <Link to={`/watch/${lesson.slug}?autoplay=1`} className="fs-thumb-frame">
                      <img
                        src={`https://i.ytimg.com/vi/${lesson.youtube_video_id}/hqdefault.jpg`}
                        alt={lesson.title}
                        loading="lazy"
                      />
                      <div className="fs-thumb-scrim">
                        <span className="mono" style={{ color: '#ffffff', fontSize: '0.76rem', fontWeight: 700 }}>
                          Ch {pad2(chapter.number)} · One-Shot
                        </span>
                        <span className="mono fs-thumb-duration">
                          {formatDuration(lesson.duration_sec)}
                        </span>
                      </div>
                    </Link>

                    <div>
                      <h3 style={{ margin: 0, fontSize: '0.98rem', fontWeight: 700, lineHeight: 1.3 }}>
                        {chapter.title}
                      </h3>
                      <div className="small muted" style={{ marginTop: 3 }}>
                        {lesson.chapters_json.length > 0
                          ? `${lesson.chapters_json.length} clickable timestamps`
                          : 'Complete chapter revision'}
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: 8, alignItems: 'center', justifyContent: 'space-between' }}>
                    <Link to={`/watch/${lesson.slug}?autoplay=1`} className="btn btn-sm btn-primary" style={{ flex: 1 }}>
                      <Play size={13} aria-hidden="true" />
                      <span>Watch One-Shot</span>
                    </Link>
                    {pdfs.length > 0 && (
                      <button
                        type="button"
                        className="btn btn-sm"
                        onClick={() => setViewerResource(pdfs[0])}
                        title="Open free chapter PDFs"
                      >
                        <FileText size={13} aria-hidden="true" />
                        <span>PDFs</span>
                      </button>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        <PdfViewerDialog resource={viewerResource} onClose={() => setViewerResource(null)} />
      </div>
    </main>
  );
}

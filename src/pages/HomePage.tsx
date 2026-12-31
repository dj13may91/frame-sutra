import {
  ArrowRight,
  Bell,
  BellRing,
  Brain,
  Check,
  CheckCircle2,
  FileText,
  Flame,
  Moon,
  Notebook,
  Play,
  Search,
  Share2,
  ShieldCheck,
  Sun,
  Target,
  Zap,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { OttRail } from '../components/OttRail';
import { PdfViewerDialog } from '../components/PdfViewerDialog';
import {
  CHAPTERS,
  COURSES,
  LESSONS,
  RESOURCES,
  TEST_PACKS,
  formatDuration,
  getLessonBySlug,
  getLessonsForChapter,
  pad2,
} from '../data/seed';
import { useStudy } from '../state/StudyContext';
import type { Resource, SubjectName } from '../types/schema';
import { computeChapterProgress } from '../utils/learning';

interface HomePageProps {
  onOpenJump?: () => void;
}

const ALL_SUBJECTS: readonly SubjectName[] = ['Maths', 'Science', 'SST', 'English'];
const MINDMAP_CHAPTER_IDS = new Set(['ch-01', 'ch-02']);

export function HomePage({ onOpenJump }: HomePageProps) {
  const {
    user,
    watchHistory,
    completedLessonIds,
    weakTopics,
    studyPlan,
    setOnboardingOpen,
    streakDays,
    attempts,
    notifyChapterIds,
    toggleNotifyChapter,
    colorScheme,
  } = useStudy();

  const [selectedGrade, setSelectedGrade] = useState<9 | 10>(studyPlan?.classGrade ?? 9);
  const [selectedSubject, setSelectedSubject] = useState<SubjectName>('Maths');
  const [viewerResource, setViewerResource] = useState<Resource | null>(null);
  const [copiedChapterId, setCopiedChapterId] = useState<string | null>(null);

  const handleShareChapter = async (chId: string, chSlug: string) => {
    const shareUrl = `${window.location.origin}/chapter/${chSlug}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedChapterId(chId);
      window.setTimeout(() => {
        setCopiedChapterId((prev) => (prev === chId ? null : prev));
      }, 2200);
    } catch {
      // Clipboard unavailable in restricted context
    }
  };

  useEffect(() => {
    if (studyPlan?.classGrade) {
      setSelectedGrade(studyPlan.classGrade);
    }
  }, [studyPlan?.classGrade]);

  // Single Source of Truth for Continue Watching (left-right horizontal OTT carousel on Home ONLY)
  const continueItems = useMemo(() => {
    return watchHistory
      .map((entry) => {
        const lesson = getLessonBySlug(entry.lesson_slug);
        if (!lesson || !lesson.youtube_video_id) return null;
        const chapter = CHAPTERS.find((c) => c.id === lesson.chapter_id);
        const course = chapter ? COURSES.find((c) => c.id === chapter.course_id) : null;
        const isDone = completedLessonIds.includes(lesson.id);
        const pct = isDone
          ? 100
          : lesson.duration_sec > 0
            ? Math.min(96, Math.max(8, Math.round((entry.time_sec / lesson.duration_sec) * 100)))
            : 10;
        const remainingSec = Math.max(0, lesson.duration_sec - entry.time_sec);
        return { entry, lesson, chapter, course, isDone, pct, remainingSec };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null)
      .slice(0, 12);
  }, [watchHistory, completedLessonIds]);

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

  // Full multi-lesson chapters vs single-video One-Shot revisions
  const fullChapters = useMemo(
    () =>
      publishedChapters.filter(
        (ch) => getLessonsForChapter(ch.id).filter((l) => Boolean(l.youtube_video_id)).length > 1
      ),
    [publishedChapters]
  );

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

  // Diagnostic quick-launchers for Targeted Revision Spotlight
  const diagnosticTests = useMemo(() => {
    return TEST_PACKS.map((pack) => {
      const chapter = CHAPTERS.find((c) => c.id === pack.chapter_id);
      if (!chapter || !chapter.is_published) return null;
      return { pack, chapter };
    })
      .filter((x): x is NonNullable<typeof x> => x !== null)
      .slice(0, 3);
  }, []);

  // Featured Hero Lesson:
  // If user has Continue Watching items, Hero spotlights the next unstarted chapter/lesson (zero duplication!)
  // If user is brand new, Hero spotlights Ch 01 L01 as the 1-click starter.
  const heroStarterLesson = useMemo(() => {
    const ch1First = LESSONS.find((l) => l.chapter_id === 'ch-01' && Boolean(l.youtube_video_id));
    if (continueItems.length === 0) return ch1First ?? LESSONS[0];
    const watchedSlugs = new Set(continueItems.map((c) => c.lesson.slug));
    const nextFresh = LESSONS.find(
      (l) => Boolean(l.youtube_video_id) && !watchedSlugs.has(l.slug) && !completedLessonIds.includes(l.id)
    );
    return nextFresh ?? ch1First ?? LESSONS[0];
  }, [continueItems, completedLessonIds]);

  const heroChapter =
    CHAPTERS.find((c) => c.id === heroStarterLesson.chapter_id) ?? CHAPTERS[0];

  const firstName = user?.displayName?.split(/\s+/)[0];
  const themeLabel =
    colorScheme === 'dark' ? 'Slate' : colorScheme === 'paper' ? 'Paper' : 'Daylight';
  const ThemeIcon =
    colorScheme === 'dark' ? Moon : colorScheme === 'paper' ? Notebook : Sun;

  return (
    <main className="page">
      <div className="container" style={{ display: 'grid', gap: 30 }}>
        {/* 1. Calm OTT Hero Billboard (Single Focus — Zero Duplicate Continue Watching) */}
        <section className="ott-hero-billboard" aria-label="Frame Sutra featured spotlight">
          <div style={{ display: 'grid', gap: 14 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <span className="pill pill-emerald" style={{ fontWeight: 700, fontSize: '0.75rem' }}>
                <CheckCircle2 size={12} aria-hidden="true" />
                <span>Free Forever · No Login Needed · NCERT 2026</span>
              </span>
              {streakDays > 0 && (
                <span className="pill pill-amber" style={{ fontSize: '0.75rem' }}>
                  <Flame size={12} aria-hidden="true" />
                  <span>{streakDays}-day streak</span>
                </span>
              )}
            </div>

            <div style={{ display: 'grid', gap: 8 }}>
              <h1 className="hero-display" style={{ margin: 0 }}>
                {firstName
                  ? `Welcome back, ${firstName}.`
                  : 'Visual NCERT Maths, Zero Ratta.'}
              </h1>
              <p className="muted" style={{ margin: 0, maxWidth: '50ch', fontSize: '0.96rem', lineHeight: 1.55 }}>
                Short ~10-minute Hinglish classroom episodes, interactive Mind Maps, free chapter
                PDFs, and 1-click Targeted Revision straight to exact video timestamps.
              </p>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginTop: 2 }}>
              <Link
                to={`/watch/${heroStarterLesson.slug}?autoplay=1`}
                className="btn btn-primary"
              >
                <Play size={15} aria-hidden="true" />
                <span>
                  {continueItems.length > 0
                    ? `Watch Next · Ch ${pad2(heroChapter.number)} ${heroStarterLesson.code}`
                    : `Start Ch ${pad2(heroChapter.number)} Free`}
                </span>
              </Link>
              {onOpenJump && (
                <button
                  type="button"
                  className="btn"
                  onClick={onOpenJump}
                  aria-label="Search lessons, topics, and PDFs"
                >
                  <Search size={14} aria-hidden="true" />
                  <span>Search</span>
                  <kbd className="mono" style={{ fontSize: '0.72rem', opacity: 0.7 }}>
                    ⌘K
                  </kbd>
                </button>
              )}
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => setOnboardingOpen(true)}
                aria-label="Change theme or study plan"
              >
                <ThemeIcon size={14} aria-hidden="true" />
                <span>{themeLabel}</span>
              </button>
            </div>
          </div>

          {/* Right: Clean 16:9 Featured Episode Poster (Never duplicates Continue Watching) */}
          <Link
            to={`/watch/${heroStarterLesson.slug}?autoplay=1`}
            className="fs-thumb-frame"
            style={{ borderRadius: 'var(--radius-md)' }}
            aria-label={`Play ${heroStarterLesson.title}`}
          >
            <img
              src={`https://i.ytimg.com/vi/${heroStarterLesson.youtube_video_id}/hqdefault.jpg`}
              alt={heroStarterLesson.title}
              loading="eager"
            />
            <div className="fs-thumb-scrim">
              <div style={{ display: 'grid', gap: 2 }}>
                <span className="mono" style={{ color: '#d1fae5', fontSize: '0.74rem', fontWeight: 700 }}>
                  {continueItems.length > 0 ? 'UP NEXT FOR YOU' : 'FEATURED LESSON'} · Ch {pad2(heroChapter.number)} · {heroStarterLesson.code}
                </span>
                <span style={{ color: '#ffffff', fontWeight: 700, fontSize: '0.96rem', lineHeight: 1.25 }}>
                  {heroStarterLesson.title}
                </span>
              </div>
              <span className="mono fs-thumb-duration">
                {formatDuration(heroStarterLesson.duration_sec)}
              </span>
            </div>
          </Link>
        </section>

        {/* 2. Continue Watching — Exclusive Horizontal Left-Right OTT Carousel (No Separate Page) */}
        {continueItems.length > 0 && (
          <section aria-label="Continue watching" style={{ display: 'grid', gap: 12 }}>
            <div className="ott-section-head">
              <h2 className="ott-section-title">Continue Watching</h2>
              <span className="small muted">Swipe or scroll to pick up right where you stopped</span>
            </div>

            <OttRail ariaLabel="Continue watching lessons">
              {continueItems.map(({ entry, lesson, chapter, course, pct, remainingSec }) => (
                <Link
                  key={entry.lesson_slug}
                  to={`/watch/${entry.lesson_slug}?t=${Math.floor(entry.time_sec)}&autoplay=1`}
                  className="ott-card"
                >
                  <div className="ott-card-thumb">
                    <img
                      src={`https://i.ytimg.com/vi/${lesson.youtube_video_id}/hqdefault.jpg`}
                      alt={lesson.title}
                      loading="lazy"
                    />
                    <div className="ott-card-play-badge" aria-hidden="true">
                      <span className="ott-card-play-circle">
                        <Play size={18} fill="currentColor" />
                      </span>
                    </div>
                    <div className="fs-thumb-scrim" style={{ padding: '6px 10px 10px' }}>
                      <span className="mono" style={{ color: '#ffffff', fontSize: '0.72rem', fontWeight: 700 }}>
                        {course?.subject ?? 'Maths'} · Ch {pad2(chapter?.number ?? 1)} · {lesson.code}
                      </span>
                      <span className="mono fs-thumb-duration">
                        {remainingSec > 30 ? `${Math.ceil(remainingSec / 60)}m left` : 'Almost done'}
                      </span>
                    </div>
                    <div className="ott-card-progress" aria-hidden="true">
                      <div className="ott-card-progress-fill" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                  <div className="ott-card-body">
                    <h3 className="ott-card-title">{lesson.title}</h3>
                    <div className="mono small muted" style={{ fontSize: '0.74rem' }}>
                      Paused at {formatDuration(entry.time_sec)} / {formatDuration(lesson.duration_sec)}
                    </div>
                  </div>
                </Link>
              ))}
            </OttRail>
          </section>
        )}

        {/* 3. Targeted Revision Spotlight — Core Signature Feature Front & Center */}
        <section className="ott-spotlight" aria-label="Targeted revision spotlight">
          <div className="ott-section-head">
            <div style={{ display: 'grid', gap: 4 }}>
              <div className="eyebrow" style={{ color: 'var(--express-amber)' }}>
                <Target size={14} aria-hidden="true" />
                <span>Targeted Revision · Signature Feature</span>
              </div>
              <h2 className="ott-section-title" style={{ fontSize: '1.22rem' }}>
                {weakTopics.length > 0
                  ? `${weakTopics.length} weak concept${weakTopics.length === 1 ? '' : 's'} ready for 2-minute timestamp fixes`
                  : 'Don’t rewatch whole chapters — jump straight to the exact second you missed'}
              </h2>
              <p className="small muted" style={{ margin: 0, maxWidth: '68ch' }}>
                {weakTopics.length > 0
                  ? 'Based on your recent test answers, jump directly to the exact video timestamp that fixes each weak spot.'
                  : 'Take a quick 5-minute NCERT chapter check. Frame Sutra pinpoints your exact weak concepts and drops you at the exact video second to fix them.'}
              </p>
            </div>
            <Link to="/tests" className="btn btn-sm btn-primary">
              <Zap size={14} aria-hidden="true" />
              <span>{weakTopics.length > 0 ? 'All Chapter Tests' : 'Try 5-Min Diagnostic'}</span>
            </Link>
          </div>

          {weakTopics.length > 0 ? (
            <OttRail ariaLabel="Targeted revision weak topics">
              {weakTopics.map((w) => (
                <Link
                  key={w.id}
                  to={`/watch/${w.lesson_slug}?t=${Math.floor(w.time_sec)}&autoplay=1`}
                  className="ott-card"
                  style={{ flex: '0 0 272px', padding: 14, gap: 8 }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                    <span className="pill pill-amber mono" style={{ fontSize: '0.72rem' }}>
                      Missed {w.miss_count}×
                    </span>
                    <span className="mono small" style={{ color: 'var(--accent-primary)', fontWeight: 700 }}>
                      Jump @ {formatDuration(w.time_sec)}
                    </span>
                  </div>
                  <div style={{ fontWeight: 700, fontSize: '0.94rem', color: 'var(--ink-primary)' }}>
                    {w.concept_tag}
                  </div>
                  <div className="small muted" style={{ fontSize: '0.8rem' }}>
                    {w.lesson_title || w.lesson_slug}
                  </div>
                </Link>
              ))}
            </OttRail>
          ) : (
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              {diagnosticTests.map(({ pack, chapter }) => (
                <Link
                  key={pack.id}
                  to={`/test/${pack.slug}`}
                  className="btn btn-sm"
                  style={{ background: 'var(--bg-card)' }}
                >
                  <Target size={13} color="var(--express-amber)" aria-hidden="true" />
                  <span>
                    Ch {pad2(chapter.number)} Check · {pack.question_count} Qs
                  </span>
                  <ArrowRight size={13} aria-hidden="true" />
                </Link>
              ))}
            </div>
          )}
        </section>

        {/* 4. Browse by Subject — Calm OTT Horizontal Chapter Poster Rail (No 15-Row Text Wall) */}
        <section aria-label="Browse chapters by subject" style={{ display: 'grid', gap: 14 }}>
          <div className="ott-section-head">
            <div className="fs-subject-rail" role="tablist" aria-label="Subjects">
              {ALL_SUBJECTS.map((sub) => {
                const subCourse = COURSES.find((c) => c.class_grade === selectedGrade && c.subject === sub);
                const liveChCount = subCourse
                  ? CHAPTERS.filter((ch) => ch.course_id === subCourse.id && ch.is_published).length
                  : 0;
                return (
                  <button
                    key={sub}
                    type="button"
                    role="tab"
                    aria-selected={selectedSubject === sub}
                    className="fs-subject-tab"
                    onClick={() => setSelectedSubject(sub)}
                  >
                    <span>{sub}</span>
                    <span
                      className="mono"
                      style={{
                        fontSize: '0.72rem',
                        color: liveChCount > 0 ? 'var(--track-emerald)' : 'var(--ink-muted)',
                      }}
                    >
                      {liveChCount > 0 ? `${liveChCount} Live` : 'Soon'}
                    </span>
                  </button>
                );
              })}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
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
              <Link
                to={`/class-${selectedGrade}/${selectedSubject.toLowerCase()}`}
                className="small"
                style={{ fontWeight: 700, color: 'var(--accent-primary)', whiteSpace: 'nowrap' }}
              >
                All {courseChapters.length} {selectedSubject} chapters →
              </Link>
            </div>
          </div>

          {publishedChapters.length === 0 ? (
            <OttRail ariaLabel={`Upcoming Class ${selectedGrade} ${selectedSubject} chapters`}>
              {upcomingChapters.map((ch) => {
                const notified = notifyChapterIds.includes(ch.id);
                return (
                  <article
                    key={ch.id}
                    className="ott-card"
                    style={{ padding: 16, gap: 10, justifyContent: 'space-between' }}
                  >
                    <div style={{ display: 'grid', gap: 6 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span className="mono pill pill-accent" style={{ fontSize: '0.72rem' }}>
                          Ch {pad2(ch.number)}
                        </span>
                        <span className="small muted">Coming Soon</span>
                      </div>
                      <h3 className="ott-card-title">{ch.title}</h3>
                      <p className="small muted" style={{ margin: 0, lineHeight: 1.45 }}>
                        {ch.summary}
                      </p>
                    </div>
                    <button
                      type="button"
                      className={`btn btn-sm ${notified ? 'btn-emerald' : ''}`}
                      onClick={() => toggleNotifyChapter(ch.id)}
                      aria-pressed={notified}
                      style={{ width: '100%' }}
                    >
                      {notified ? <BellRing size={13} aria-hidden="true" /> : <Bell size={13} aria-hidden="true" />}
                      <span>{notified ? 'Notified ✓' : 'Notify me on launch'}</span>
                    </button>
                  </article>
                );
              })}
            </OttRail>
          ) : (
            <OttRail ariaLabel={`Class ${selectedGrade} ${selectedSubject} full chapters`}>
              {(fullChapters.length > 0 ? fullChapters : publishedChapters).map((ch) => {
                const liveLessons = getLessonsForChapter(ch.id).filter((l) => Boolean(l.youtube_video_id));
                const posterLesson = liveLessons[0];
                const prog = computeChapterProgress(ch.id, completedLessonIds, attempts);
                const pct =
                  prog.totalLiveCount > 0
                    ? Math.round((prog.watchedCount / prog.totalLiveCount) * 100)
                    : 0;
                const chPdfs = RESOURCES.filter((r) => r.chapter_id === ch.id && r.access_tier === 'free');
                const hasMindMap = MINDMAP_CHAPTER_IDS.has(ch.id);

                return (
                  <article key={ch.id} className="ott-card ott-card-wide">
                    <Link to={`/chapter/${ch.slug}`} className="ott-card-thumb" aria-label={`Open ${ch.title}`}>
                      {posterLesson?.youtube_video_id && (
                        <img
                          src={`https://i.ytimg.com/vi/${posterLesson.youtube_video_id}/hqdefault.jpg`}
                          alt={ch.title}
                          loading="lazy"
                        />
                      )}
                      <div className="ott-card-play-badge" aria-hidden="true">
                        <span className="ott-card-play-circle">
                          <Play size={18} fill="currentColor" />
                        </span>
                      </div>
                      <div className="fs-thumb-scrim" style={{ padding: '6px 10px 10px' }}>
                        <span className="mono" style={{ color: '#ffffff', fontSize: '0.74rem', fontWeight: 700 }}>
                          Chapter {pad2(ch.number)} · {liveLessons.length} lessons
                        </span>
                        <span className="mono fs-thumb-duration">
                          {prog.watchedCount}/{prog.totalLiveCount} done
                        </span>
                      </div>
                      {pct > 0 && (
                        <div className="ott-card-progress" aria-hidden="true">
                          <div className="ott-card-progress-fill" style={{ width: `${pct}%` }} />
                        </div>
                      )}
                    </Link>

                    <div className="ott-card-body" style={{ gap: 10 }}>
                      <Link to={`/chapter/${ch.slug}`} style={{ textDecoration: 'none', color: 'inherit' }}>
                        <h3 className="ott-card-title">{ch.title}</h3>
                        <div className="small muted" style={{ marginTop: 3, fontSize: '0.8rem' }}>
                          Quick ~10-min lessons · 1 topic at a time
                        </div>
                      </Link>

                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 'auto' }}>
                        <Link to={`/chapter/${ch.slug}`} className="btn btn-sm btn-primary" style={{ flex: 1 }}>
                          <Play size={12} aria-hidden="true" />
                          <span>Open Chapter</span>
                        </Link>
                        {hasMindMap && (
                          <Link
                            to={`/chapter/${ch.slug}?tab=mindmap`}
                            className="btn btn-sm"
                            title="Interactive Mind Map"
                            style={{
                              borderColor: 'var(--express-purple)',
                              color: 'var(--express-purple)',
                              background: 'var(--express-purple-soft)',
                            }}
                          >
                            <Brain size={13} aria-hidden="true" />
                            <span>Map</span>
                          </Link>
                        )}
                        {chPdfs.length > 0 && (
                          <button
                            type="button"
                            className="btn btn-sm"
                            title="Free Study Kit PDFs"
                            onClick={() => setViewerResource(chPdfs[0])}
                          >
                            <FileText size={13} aria-hidden="true" />
                            <span>PDF</span>
                          </button>
                        )}
                        <button
                          type="button"
                          className="btn btn-sm"
                          title="Copy chapter link for WhatsApp or class sharing"
                          aria-label={`Copy link for ${ch.title}`}
                          onClick={() => void handleShareChapter(ch.id, ch.slug)}
                        >
                          {copiedChapterId === ch.id ? (
                            <Check size={13} color="var(--track-emerald)" aria-hidden="true" />
                          ) : (
                            <Share2 size={13} aria-hidden="true" />
                          )}
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </OttRail>
          )}
        </section>

        {/* 5. One-Shot Express Revisions — Horizontal OTT Carousel */}
        {oneShotItems.length > 0 && (
          <section aria-label="One-shot express revisions" style={{ display: 'grid', gap: 12 }}>
            <div className="ott-section-head">
              <div>
                <h2 className="ott-section-title">One-Shot Express Revisions</h2>
                <span className="small muted">Full NCERT chapter revision in a single ~12-min video</span>
              </div>
              <Link
                to={`/class-${selectedGrade}/${selectedSubject.toLowerCase()}`}
                className="small"
                style={{ fontWeight: 700, color: 'var(--accent-primary)' }}
              >
                See all →
              </Link>
            </div>

            <OttRail ariaLabel="One-shot chapter revisions">
              {oneShotItems.map(({ chapter, lesson }) => (
                <Link
                  key={lesson.id}
                  to={`/watch/${lesson.slug}?autoplay=1`}
                  className="ott-card"
                >
                  <div className="ott-card-thumb">
                    <img
                      src={`https://i.ytimg.com/vi/${lesson.youtube_video_id}/hqdefault.jpg`}
                      alt={chapter.title}
                      loading="lazy"
                    />
                    <div className="ott-card-play-badge" aria-hidden="true">
                      <span className="ott-card-play-circle">
                        <Play size={18} fill="currentColor" />
                      </span>
                    </div>
                    <div className="fs-thumb-scrim" style={{ padding: '6px 10px 10px' }}>
                      <span className="mono" style={{ color: '#ffffff', fontSize: '0.72rem', fontWeight: 700 }}>
                        Ch {pad2(chapter.number)} · One-Shot
                      </span>
                      <span className="mono fs-thumb-duration">
                        {formatDuration(lesson.duration_sec)}
                      </span>
                    </div>
                  </div>
                  <div className="ott-card-body">
                    <h3 className="ott-card-title">{chapter.title}</h3>
                    <div className="small muted" style={{ fontSize: '0.78rem' }}>
                      {lesson.chapters_json.length > 0
                        ? `${lesson.chapters_json.length} clickable timestamps`
                        : 'Complete chapter revision'}
                    </div>
                  </div>
                </Link>
              ))}
            </OttRail>
          </section>
        )}

        {/* 6. Highlighted For Parents Trust Strip */}
        <section
          className="surface-card"
          aria-label="For parents overview"
          style={{
            padding: '18px 24px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 14,
            background: 'color-mix(in srgb, var(--accent-primary-soft) 40%, var(--bg-card))',
            borderColor: 'color-mix(in srgb, var(--accent-primary) 28%, var(--border-hairline))',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, flex: '1 1 320px' }}>
            <ShieldCheck size={24} color="var(--track-emerald)" aria-hidden="true" style={{ flexShrink: 0 }} />
            <div>
              <div style={{ fontWeight: 700, fontSize: '0.96rem', color: 'var(--ink-primary)' }}>
                Built for calm, distraction-free Indian Class 9 &amp; 10 study
              </div>
              <div className="small muted">
                Zero ads · Zero sales calls · Exact 2026 NCERT alignment · 30-second Weekly Parent Summary
              </div>
            </div>
          </div>
          <Link to="/parents" className="btn btn-sm btn-primary">
            <ShieldCheck size={14} aria-hidden="true" />
            <span>For Parents →</span>
          </Link>
        </section>

        <PdfViewerDialog resource={viewerResource} onClose={() => setViewerResource(null)} />
      </div>
    </main>
  );
}

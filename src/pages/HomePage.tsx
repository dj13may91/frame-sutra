import {
  ArrowRight,
  Bell,
  BellRing,
  BookOpen,
  Brain,
  Check,
  CheckCircle2,
  Clock,
  FileText,
  Flame,
  Play,
  Search,
  Share2,
  ShieldCheck,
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
    streakDays,
    attempts,
    notifyChapterIds,
    toggleNotifyChapter,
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

  // Thumbnail-free, instant-loading Continue Watching rail (ONLY on Home, left-right scroll)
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
        return { chapter: ch, lesson: oneShot };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null);
  }, [publishedChapters]);

  const diagnosticTests = useMemo(() => {
    return TEST_PACKS.map((pack) => {
      const chapter = CHAPTERS.find((c) => c.id === pack.chapter_id);
      if (!chapter || !chapter.is_published) return null;
      return { pack, chapter };
    })
      .filter((x): x is NonNullable<typeof x> => x !== null)
      .slice(0, 3);
  }, []);

  const firstLiveLesson = useMemo(
    () => LESSONS.find((l) => l.chapter_id === 'ch-01' && Boolean(l.youtube_video_id)) ?? LESSONS[0],
    []
  );

  const firstName = user?.displayName?.split(/\s+/)[0];

  return (
    <main className="page">
      <div className="container" style={{ display: 'grid', gap: 28 }}>
        {/* 1. Zero-Thumbnail, 3-Second Stranger Clarity Hero + Subtle Monochrome Graphic Zine SVG */}
        <section
          className="surface-card hero-zine-shell"
          aria-label="Welcome to Frame Sutra"
          style={{
            padding: '28px 30px',
            display: 'grid',
            gap: 22,
          }}
        >
          {/* Minimal Monochrome Graphic Zine Line-Art (currentColor — adapts to Day, Paper & Night, 0 KB network cost) */}
          <svg
            className="hero-zine-art"
            viewBox="0 0 320 210"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
          >
            {/* Subtle coordinate grid */}
            <g stroke="currentColor" strokeWidth="0.75" strokeDasharray="3 4" opacity="0.55">
              <line x1="40" y1="20" x2="40" y2="190" />
              <line x1="90" y1="20" x2="90" y2="190" />
              <line x1="140" y1="20" x2="140" y2="190" />
              <line x1="190" y1="20" x2="190" y2="190" />
              <line x1="240" y1="20" x2="240" y2="190" />
              <line x1="290" y1="20" x2="290" y2="190" />
              <line x1="20" y1="45" x2="305" y2="45" />
              <line x1="20" y1="95" x2="305" y2="95" />
              <line x1="20" y1="145" x2="305" y2="145" />
            </g>
            {/* Main Cartesian Axes */}
            <g stroke="currentColor" strokeWidth="1.4" strokeLinecap="round">
              <line x1="24" y1="145" x2="302" y2="145" />
              <path d="M296 140 L303 145 L296 150" />
              <line x1="90" y1="192" x2="90" y2="20" />
              <path d="M85 26 L90 19 L95 26" />
            </g>
            {/* Linear & Quadratic Zine Curves + Compass Arc */}
            <path
              d="M42 178 L272 36"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
            <path
              d="M112 172 Q195 22 288 128"
              stroke="currentColor"
              strokeWidth="1.3"
              strokeDasharray="6 4"
              strokeLinecap="round"
            />
            <circle cx="190" cy="86" r="34" stroke="currentColor" strokeWidth="1.1" strokeDasharray="4 4" />
            <circle cx="190" cy="86" r="4" fill="currentColor" />
            <circle cx="140" cy="117" r="3.5" fill="currentColor" />
            <circle cx="240" cy="56" r="3.5" fill="currentColor" />
            {/* Editorial Zine labels */}
            <text x="292" y="160" fill="currentColor" fontSize="11" fontFamily="monospace">x</text>
            <text x="76" y="28" fill="currentColor" fontSize="11" fontFamily="monospace">y</text>
            <text x="198" y="82" fill="currentColor" fontSize="10" fontFamily="monospace">P(x, y)</text>
            <text x="206" y="42" fill="currentColor" fontSize="10" fontFamily="monospace">y = ax + b</text>
          </svg>

          <div style={{ display: 'grid', gap: 12, maxWidth: 740, position: 'relative', zIndex: 1 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <span className="pill pill-accent" style={{ fontWeight: 700, fontSize: '0.75rem' }}>
                Class 9 &amp; 10 CBSE · NCERT 2026
              </span>
              <span className="pill pill-emerald" style={{ fontWeight: 600, fontSize: '0.75rem' }}>
                <CheckCircle2 size={12} aria-hidden="true" />
                <span>100% Free · No Login Required</span>
              </span>
              {streakDays > 0 && (
                <span className="pill pill-amber" style={{ fontSize: '0.75rem' }}>
                  <Flame size={12} aria-hidden="true" />
                  <span>{streakDays}-day streak</span>
                </span>
              )}
            </div>

            <h1 className="hero-display" style={{ margin: 0 }}>
              {firstName
                ? `Welcome back, ${firstName}. Pick up your next concept.`
                : 'Master Class 9 Maths. Zero Ratta.'}
            </h1>

            <p className="muted" style={{ margin: 0, fontSize: '1.02rem', lineHeight: 1.55, maxWidth: '62ch' }}>
              Stop hunting through messy YouTube playlists. Watch crisp ~10-minute Hinglish lessons
              aligned chapter-by-chapter with NCERT 2026, test weak spots, and download free chapter PDFs.
            </p>

            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginTop: 4 }}>
              <Link to={`/watch/${firstLiveLesson.slug}?autoplay=1`} className="btn btn-primary">
                <Play size={15} aria-hidden="true" />
                <span>Start Chapter 1 Free</span>
              </Link>
              <Link to={`/class-${selectedGrade}/${selectedSubject.toLowerCase()}`} className="btn">
                <BookOpen size={15} aria-hidden="true" />
                <span>Browse All Chapters</span>
              </Link>
              {onOpenJump && (
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={onOpenJump}
                  aria-label="Search lessons, topics, and PDFs"
                >
                  <Search size={14} aria-hidden="true" />
                  <span>Search topic…</span>
                  <kbd className="mono" style={{ fontSize: '0.72rem', opacity: 0.7 }}>
                    ⌘K
                  </kbd>
                </button>
              )}
            </div>
          </div>

          {/* Clickable 3-Step Interactive Sample Strip (Zero extra pages — direct live deep-links) */}
          <div
            className="grid-3"
            style={{
              paddingTop: 18,
              borderTop: '1px solid var(--border-hairline)',
              gap: 12,
              position: 'relative',
              zIndex: 1,
            }}
          >
            <Link to={`/watch/${firstLiveLesson.slug}?autoplay=1`} className="hero-step-link">
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                <span
                  className="mono"
                  style={{
                    width: 26,
                    height: 26,
                    borderRadius: 8,
                    background: 'var(--accent-primary-soft)',
                    color: 'var(--accent-primary-ink)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontWeight: 700,
                    fontSize: '0.78rem',
                    flexShrink: 0,
                  }}
                >
                  1
                </span>
                <div>
                  <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>10-Min Topic Lessons</div>
                  <div className="small muted">Try Lesson 1 live with clickable NCERT timestamps.</div>
                </div>
              </div>
              <ArrowRight size={15} className="hero-step-arrow" aria-hidden="true" />
            </Link>

            <Link to="/test/ch01-coordinates-pack" className="hero-step-link">
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                <span
                  className="mono"
                  style={{
                    width: 26,
                    height: 26,
                    borderRadius: 8,
                    background: 'var(--express-amber-soft)',
                    color: 'var(--express-amber)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontWeight: 700,
                    fontSize: '0.78rem',
                    flexShrink: 0,
                  }}
                >
                  2
                </span>
                <div>
                  <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>Targeted Revision</div>
                  <div className="small muted">Try a 5-min check &amp; jump to exact missed seconds.</div>
                </div>
              </div>
              <ArrowRight size={15} className="hero-step-arrow" aria-hidden="true" />
            </Link>

            <Link
              to="/chapter/orienting-yourself-the-use-of-coordinates?tab=mindmap"
              className="hero-step-link"
            >
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                <span
                  className="mono"
                  style={{
                    width: 26,
                    height: 26,
                    borderRadius: 8,
                    background: 'var(--express-purple-soft)',
                    color: 'var(--express-purple)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontWeight: 700,
                    fontSize: '0.78rem',
                    flexShrink: 0,
                  }}
                >
                  3
                </span>
                <div>
                  <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>Mind Maps &amp; Free PDFs</div>
                  <div className="small muted">Open Chapter 1’s interactive recall map &amp; study kit.</div>
                </div>
              </div>
              <ArrowRight size={15} className="hero-step-arrow" aria-hidden="true" />
            </Link>
          </div>
        </section>

        {/* 2. Fast, Thumbnail-Free Continue Watching Horizontal Carousel (Only when active) */}
        {continueItems.length > 0 && (
          <section aria-label="Continue watching" style={{ display: 'grid', gap: 12 }}>
            <div className="ott-section-head">
              <h2 className="ott-section-title">Continue Watching</h2>
              <span className="small muted">Scroll left or right to resume any lesson</span>
            </div>

            <OttRail ariaLabel="Continue watching lessons">
              {continueItems.map(({ entry, lesson, chapter, course, pct, remainingSec }) => (
                <Link
                  key={entry.lesson_slug}
                  to={`/watch/${entry.lesson_slug}?t=${Math.floor(entry.time_sec)}&autoplay=1`}
                  className="ott-card"
                  style={{ padding: 16, gap: 10, justifyContent: 'space-between' }}
                >
                  <div style={{ display: 'grid', gap: 8 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                      <span className="mono pill pill-accent" style={{ fontSize: '0.72rem' }}>
                        {course?.subject ?? 'Maths'} · Ch {pad2(chapter?.number ?? 1)} · {lesson.code}
                      </span>
                      <span className="mono small muted" style={{ fontSize: '0.74rem' }}>
                        {remainingSec > 30 ? `${Math.ceil(remainingSec / 60)}m left` : 'Almost done'}
                      </span>
                    </div>
                    <h3 className="ott-card-title">{lesson.title}</h3>
                  </div>

                  <div style={{ display: 'grid', gap: 8 }}>
                    <div
                      style={{
                        height: 5,
                        borderRadius: 999,
                        background: 'var(--bg-subtle)',
                        overflow: 'hidden',
                      }}
                    >
                      <div style={{ width: `${pct}%`, height: '100%', background: 'var(--track-emerald)' }} />
                    </div>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        fontSize: '0.78rem',
                      }}
                    >
                      <span className="mono muted">Paused @ {formatDuration(entry.time_sec)}</span>
                      <span style={{ color: 'var(--accent-primary)', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                        <Play size={12} aria-hidden="true" />
                        <span>Resume</span>
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </OttRail>
          </section>
        )}

        {/* 3. Pick Your Chapter — Instant-Loading Typographic Chapter Cards (Zero Thumbnail Wall) */}
        <section aria-label="Pick your chapter" style={{ display: 'grid', gap: 14 }}>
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
            <div className="grid-3">
              {upcomingChapters.map((ch) => {
                const notified = notifyChapterIds.includes(ch.id);
                return (
                  <article
                    key={ch.id}
                    className="surface-card"
                    style={{ padding: 18, display: 'grid', gap: 12, alignContent: 'space-between' }}
                  >
                    <div style={{ display: 'grid', gap: 6 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span className="mono pill pill-accent" style={{ fontSize: '0.72rem' }}>
                          Ch {pad2(ch.number)}
                        </span>
                        <span className="small muted">Coming Soon</span>
                      </div>
                      <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 700 }}>{ch.title}</h3>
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
            </div>
          ) : (
            <div className="grid-3">
              {(fullChapters.length > 0 ? fullChapters : publishedChapters).map((ch) => {
                const liveLessons = getLessonsForChapter(ch.id).filter((l) => Boolean(l.youtube_video_id));
                const prog = computeChapterProgress(ch.id, completedLessonIds, attempts);
                const pct =
                  prog.totalLiveCount > 0
                    ? Math.round((prog.watchedCount / prog.totalLiveCount) * 100)
                    : 0;
                const chPdfs = RESOURCES.filter((r) => r.chapter_id === ch.id && r.access_tier === 'free');
                const hasMindMap = MINDMAP_CHAPTER_IDS.has(ch.id);

                return (
                  <article
                    key={ch.id}
                    className="surface-card"
                    style={{
                      padding: 20,
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      gap: 16,
                    }}
                  >
                    <div style={{ display: 'grid', gap: 10 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                        <span className="mono pill pill-accent" style={{ fontSize: '0.74rem', fontWeight: 700 }}>
                          Chapter {pad2(ch.number)}
                        </span>
                        <span className="mono small muted" style={{ fontSize: '0.76rem' }}>
                          {liveLessons.length} lessons · {prog.watchedCount}/{prog.totalLiveCount} done
                        </span>
                      </div>

                      <Link to={`/chapter/${ch.slug}`} style={{ textDecoration: 'none', color: 'inherit' }}>
                        <h3 style={{ margin: 0, fontSize: '1.08rem', fontWeight: 800, lineHeight: 1.3 }}>
                          {ch.title}
                        </h3>
                        <p className="small muted" style={{ margin: '6px 0 0', lineHeight: 1.48 }}>
                          {ch.summary}
                        </p>
                      </Link>

                      <div
                        style={{
                          height: 5,
                          borderRadius: 999,
                          background: 'var(--bg-subtle)',
                          overflow: 'hidden',
                        }}
                      >
                        <div style={{ width: `${pct}%`, height: '100%', background: 'var(--track-emerald)' }} />
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      <Link to={`/chapter/${ch.slug}`} className="btn btn-sm btn-primary" style={{ flex: 1 }}>
                        <Play size={12} aria-hidden="true" />
                        <span>Open Chapter</span>
                      </Link>
                      {hasMindMap && (
                        <Link
                          to={`/chapter/${ch.slug}?tab=mindmap`}
                          className="btn btn-sm"
                          title="Interactive Mind Map"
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
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* 4. Targeted Revision Spotlight — Core Signature Feature */}
        <section className="ott-spotlight" aria-label="Targeted revision spotlight">
          <div className="ott-section-head">
            <div style={{ display: 'grid', gap: 4 }}>
              <div className="eyebrow" style={{ color: 'var(--express-amber)' }}>
                <Target size={14} aria-hidden="true" />
                <span>Targeted Revision · Signature Feature</span>
              </div>
              <h2 className="ott-section-title" style={{ fontSize: '1.18rem' }}>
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

        {/* 5. One-Shot Express Revisions — Fast, Zero-Thumbnail Horizontal Carousel (Instant 4G Load) */}
        {oneShotItems.length > 0 && (
          <section aria-label="One-shot express revisions" style={{ display: 'grid', gap: 12 }}>
            <div className="ott-section-head">
              <div>
                <h2 className="ott-section-title">One-Shot Express Revisions</h2>
                <span className="small muted">Full NCERT chapter revision in one ~12-min video — instant load on slow 4G</span>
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
                  style={{ flex: '0 0 268px', padding: 16, gap: 12, justifyContent: 'space-between' }}
                >
                  <div style={{ display: 'grid', gap: 8 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                      <span className="mono pill pill-purple" style={{ fontSize: '0.72rem' }}>
                        Ch {pad2(chapter.number)} · One-Shot
                      </span>
                      <span className="mono small muted" style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: '0.75rem' }}>
                        <Clock size={12} aria-hidden="true" />
                        <span>{formatDuration(lesson.duration_sec)}</span>
                      </span>
                    </div>
                    <h3 className="ott-card-title">{chapter.title}</h3>
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      paddingTop: 10,
                      borderTop: '1px solid var(--border-hairline)',
                      fontSize: '0.78rem',
                    }}
                  >
                    <span className="muted">
                      {lesson.chapters_json.length > 0
                        ? `${lesson.chapters_json.length} timestamps`
                        : 'Full chapter'}
                    </span>
                    <span style={{ color: 'var(--accent-primary)', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      <Play size={12} aria-hidden="true" />
                      <span>Watch</span>
                    </span>
                  </div>
                </Link>
              ))}
            </OttRail>
          </section>
        )}

        {/* 6. Calm Parent Trust Strip */}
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
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, flex: '1 1 320px' }}>
            <ShieldCheck size={22} color="var(--accent-primary)" aria-hidden="true" style={{ flexShrink: 0 }} />
            <div>
              <div style={{ fontWeight: 700, fontSize: '0.95rem', color: 'var(--ink-primary)' }}>
                Are you a parent? Verify Frame Sutra in 30 seconds
              </div>
              <div className="small muted">
                Zero ads · Zero sales calls · Exact 2026 NCERT alignment · Free weekly progress summaries
              </div>
            </div>
          </div>
          <Link to="/parents" className="btn btn-sm">
            <span>For Parents</span>
            <ArrowRight size={14} aria-hidden="true" />
          </Link>
        </section>

        <PdfViewerDialog resource={viewerResource} onClose={() => setViewerResource(null)} />
      </div>
    </main>
  );
}

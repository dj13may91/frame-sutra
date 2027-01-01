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
  Info,
  Play,
  Search,
  Share2,
  ShieldCheck,
  Target,
  X,
  Zap,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { getSearchShortcutLabel } from '../components/Header';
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
    signIn,
    setOnboardingOpen,
    watchHistory,
    completedLessonIds,
    weakTopics,
    studyPlan,
    saveStudyPlan,
    streakDays,
    attempts,
    notifyChapterIds,
    toggleNotifyChapter,
  } = useStudy();

  const [selectedGrade, setSelectedGrade] = useState<9 | 10>(studyPlan?.classGrade ?? 9);
  const [selectedSubject, setSelectedSubject] = useState<SubjectName>('Maths');
  const [viewerResource, setViewerResource] = useState<Resource | null>(null);
  const [copiedChapterId, setCopiedChapterId] = useState<string | null>(null);
  const [notifyToast, setNotifyToast] = useState<string | null>(null);
  const [freeInfoOpen, setFreeInfoOpen] = useState(false);
  const freeInfoRef = useRef<HTMLDivElement>(null);
  const notifyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (notifyTimerRef.current !== null) {
        window.clearTimeout(notifyTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!freeInfoOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (freeInfoRef.current && !freeInfoRef.current.contains(e.target as Node)) {
        setFreeInfoOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setFreeInfoOpen(false);
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [freeInfoOpen]);

  const handleToggleNotify = (id: string, label: string) => {
    const alreadySaved = notifyChapterIds.includes(id);
    toggleNotifyChapter(id);
    setNotifyToast(
      alreadySaved
        ? `Removed bookmark for ${label}.`
        : user
          ? `Bookmarked ✓ — saved to your account for ${label}.`
          : `Bookmarked ✓ — saved on this device for ${label}.`
    );
    if (notifyTimerRef.current !== null) {
      window.clearTimeout(notifyTimerRef.current);
    }
    notifyTimerRef.current = window.setTimeout(() => {
      setNotifyToast(null);
    }, 3200);
  };

  const handleSelectGrade = (grade: 9 | 10) => {
    setSelectedGrade(grade);
    saveStudyPlan({
      classGrade: grade,
      board: studyPlan?.board ?? 'CBSE',
      subjects: studyPlan?.subjects ?? ['Maths'],
      examGoal: studyPlan?.examGoal ?? 'Annual / Board',
      examMonth: studyPlan?.examMonth ?? 'Mar 2027',
      language: studyPlan?.language ?? 'Hinglish',
    });
  };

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

  // Strict class-scoped course IDs so Class 9 never leaks into Class 10 (and vice versa)
  const gradeCourseIds = useMemo(
    () => new Set(COURSES.filter((c) => c.class_grade === selectedGrade).map((c) => c.id)),
    [selectedGrade]
  );

  // Thumbnail-free, instant-loading Continue Watching rail — strictly scoped to selectedGrade
  const continueItems = useMemo(() => {
    return watchHistory
      .map((entry) => {
        const lesson = getLessonBySlug(entry.lesson_slug);
        if (!lesson || !lesson.youtube_video_id) return null;
        const chapter = CHAPTERS.find((c) => c.id === lesson.chapter_id);
        if (!chapter || !gradeCourseIds.has(chapter.course_id)) return null;
        const course = COURSES.find((c) => c.id === chapter.course_id) ?? null;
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
  }, [watchHistory, completedLessonIds, gradeCourseIds]);

  const activeCourse = useMemo(
    () =>
      COURSES.find((c) => c.class_grade === selectedGrade && c.subject === selectedSubject) ?? null,
    [selectedGrade, selectedSubject]
  );

  const courseChapters = useMemo(
    () => (activeCourse ? CHAPTERS.filter((ch) => ch.course_id === activeCourse.id) : []),
    [activeCourse]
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

  // Targeted Revision — strictly scoped to selectedGrade
  const gradeWeakTopics = useMemo(() => {
    return weakTopics.filter((w) => {
      const ch = CHAPTERS.find((c) => c.slug === w.chapter_slug);
      return ch ? gradeCourseIds.has(ch.course_id) : false;
    });
  }, [weakTopics, gradeCourseIds]);

  const diagnosticTests = useMemo(() => {
    return TEST_PACKS.map((pack) => {
      const chapter = CHAPTERS.find((c) => c.id === pack.chapter_id);
      if (!chapter || !chapter.is_published || !gradeCourseIds.has(chapter.course_id)) return null;
      return { pack, chapter };
    })
      .filter((x): x is NonNullable<typeof x> => x !== null)
      .slice(0, 3);
  }, [gradeCourseIds]);

  // First live lesson for the currently selected class (null if class is coming soon)
  const firstLiveLessonForGrade = useMemo(() => {
    const gradePublishedChapterIds = new Set(
      CHAPTERS.filter((ch) => gradeCourseIds.has(ch.course_id) && ch.is_published).map((ch) => ch.id)
    );
    return (
      LESSONS.find(
        (l) => gradePublishedChapterIds.has(l.chapter_id) && Boolean(l.youtube_video_id)
      ) ?? null
    );
  }, [gradeCourseIds]);

  const firstMindMapChapterForGrade = useMemo(
    () =>
      CHAPTERS.find(
        (ch) => gradeCourseIds.has(ch.course_id) && ch.is_published && MINDMAP_CHAPTER_IDS.has(ch.id)
      ) ?? null,
    [gradeCourseIds]
  );

  const firstName = user?.displayName?.split(/\s+/)[0];

  return (
    <main className="page">
      <div
        className="container"
        style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', minWidth: 0, gap: 28 }}
      >
        {/* 1. Zero-Thumbnail, 3-Second Stranger Clarity Hero + Clear Class Selector + Graphic Zine SVG */}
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
            <div ref={freeInfoRef} style={{ display: 'grid', gap: 8 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="pill pill-accent"
                  onClick={() => setOnboardingOpen(true)}
                  title="Change class or study plan"
                  style={{
                    fontWeight: 700,
                    fontSize: '0.75rem',
                    border: 'none',
                    cursor: 'pointer',
                  }}
                >
                  Class {selectedGrade} · CBSE 2026-27
                </button>

                <button
                  type="button"
                  className="pill pill-emerald"
                  onClick={() => setFreeInfoOpen((prev) => !prev)}
                  aria-expanded={freeInfoOpen}
                  title="No login required — sign in anytime to sync progress across devices"
                  style={{
                    fontWeight: 600,
                    fontSize: '0.75rem',
                    border: 'none',
                    cursor: 'pointer',
                  }}
                >
                  <CheckCircle2 size={12} aria-hidden="true" />
                  <span>100% Free</span>
                  <Info size={12} aria-hidden="true" style={{ opacity: 0.8 }} />
                </button>

                {streakDays > 0 && (
                  <span className="pill pill-amber" style={{ fontSize: '0.75rem', fontWeight: 600 }}>
                    <Flame size={12} aria-hidden="true" />
                    <span>{streakDays}-day streak</span>
                  </span>
                )}
              </div>

              {freeInfoOpen && (
                <div
                  className="surface-paper small"
                  role="note"
                  style={{
                    padding: '8px 12px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: 10,
                    maxWidth: 560,
                    fontSize: '0.8rem',
                  }}
                >
                  <span className="muted">
                    All lessons &amp; PDFs work without login. Progress is saved locally on this device.
                  </span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    {!user && (
                      <button
                        type="button"
                        className="btn btn-sm btn-ghost"
                        onClick={() => void signIn()}
                        style={{ padding: '2px 8px', fontSize: '0.76rem', fontWeight: 700 }}
                      >
                        Sign in to sync →
                      </button>
                    )}
                    <button
                      type="button"
                      className="btn btn-sm btn-ghost"
                      onClick={() => setFreeInfoOpen(false)}
                      aria-label="Close free info note"
                      style={{ padding: 4 }}
                    >
                      <X size={14} aria-hidden="true" />
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div style={{ display: 'grid', gap: 4 }}>
              {firstName && (
                <div className="eyebrow" style={{ fontSize: '0.82rem', color: 'var(--ink-secondary)' }}>
                  Welcome back, {firstName}
                </div>
              )}
              <h1 className="hero-display" style={{ margin: 0 }}>
                Don’t mug it. Frame it.
              </h1>
            </div>

            <p className="muted" style={{ margin: 0, fontSize: '1.02rem', lineHeight: 1.55, maxWidth: '62ch' }}>
              Visual animated Class {selectedGrade} CBSE lessons in Hinglish — built from scratch on
              the latest 2026-27 New NCERT books with free chapter PDFs, interactive Mind Maps, and
              Targeted Revision.
            </p>

            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginTop: 4 }}>
              {firstLiveLessonForGrade ? (
                <>
                  <Link
                    to={`/watch/${firstLiveLessonForGrade.slug}?autoplay=1`}
                    className="btn btn-primary"
                  >
                    <Play size={15} aria-hidden="true" />
                    <span>Start Class {selectedGrade} Ch 01 Free</span>
                  </Link>
                  <Link to={`/class-${selectedGrade}/${selectedSubject.toLowerCase()}`} className="btn">
                    <BookOpen size={15} aria-hidden="true" />
                    <span>Browse Class {selectedGrade} Chapters</span>
                  </Link>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    className={`btn ${notifyChapterIds.includes(`course-c${selectedGrade}-maths`) ? 'btn-emerald' : 'btn-primary'}`}
                    onClick={() =>
                      handleToggleNotify(
                        `course-c${selectedGrade}-maths`,
                        `Class ${selectedGrade} Maths`
                      )
                    }
                  >
                    {notifyChapterIds.includes(`course-c${selectedGrade}-maths`) ? (
                      <BellRing size={15} aria-hidden="true" />
                    ) : (
                      <Bell size={15} aria-hidden="true" />
                    )}
                    <span>
                      {notifyChapterIds.includes(`course-c${selectedGrade}-maths`)
                        ? `Class ${selectedGrade} Bookmarked ✓`
                        : `Bookmark Class ${selectedGrade} Launch`}
                    </span>
                  </button>
                  <button
                    type="button"
                    className="btn"
                    onClick={() => handleSelectGrade(9)}
                  >
                    <span>Explore Class 9 (11 Live Chapters)</span>
                  </button>
                </>
              )}
              {onOpenJump && (
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={onOpenJump}
                  aria-label="Search lessons, topics, and PDFs"
                >
                  <Search size={14} aria-hidden="true" />
                  <span>Search topic…</span>
                  <kbd className="mono header-jump-kbd" style={{ fontSize: '0.72rem', opacity: 0.7 }}>
                    {getSearchShortcutLabel()}
                  </kbd>
                </button>
              )}
            </div>
          </div>

          {/* Clickable 3-Step Interactive Sample Strip (Shown when selected class has live content) */}
          {firstLiveLessonForGrade && (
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
              <Link to={`/watch/${firstLiveLessonForGrade.slug}?autoplay=1`} className="hero-step-link">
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

              {diagnosticTests[0] && (
                <Link to={`/test/${diagnosticTests[0].pack.slug}`} className="hero-step-link">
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
              )}

              {firstMindMapChapterForGrade && (
                <Link
                  to={`/chapter/${firstMindMapChapterForGrade.slug}?tab=mindmap`}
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
              )}
            </div>
          )}
        </section>

        {/* 2. Compact OTT Continue Watching Rail (112x63 lazy mqdefault.jpg ~12 KB, zero CLS) */}
        {continueItems.length > 0 && (
          <section
            aria-label="Continue watching"
            style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', minWidth: 0, gap: 12 }}
          >
            <div className="ott-section-head">
              <h2 className="ott-section-title">Continue Watching</h2>
              <span className="small muted">Scroll left or right to resume any lesson</span>
            </div>

            <OttRail ariaLabel="Continue watching lessons">
              {continueItems.map(({ entry, lesson, chapter, course, pct, remainingSec }) => (
                <Link
                  key={entry.lesson_slug}
                  to={`/watch/${entry.lesson_slug}?t=${Math.floor(entry.time_sec)}&autoplay=1`}
                  aria-label={`Resume ${lesson.title}${chapter ? ` from Chapter ${pad2(chapter.number)} ${chapter.title}` : ''}`}
                  className="ott-card"
                  style={{
                    position: 'relative',
                    overflow: 'hidden',
                    flex: '0 0 min(356px, 84vw)',
                    padding: '14px 14px 17px',
                    flexDirection: 'row',
                    alignItems: 'stretch',
                    gap: 13,
                  }}
                >
                  <div
                    style={{
                      display: 'grid',
                      gap: 7,
                      flexShrink: 0,
                      width: 112,
                      justifyItems: 'start',
                    }}
                  >
                    <div
                      style={{
                        position: 'relative',
                        width: 112,
                        height: 63,
                        borderRadius: 6,
                        overflow: 'hidden',
                        border: '1px solid var(--border-hairline)',
                        background:
                          'linear-gradient(135deg, var(--bg-subtle) 0%, var(--bg-inset) 100%)',
                      }}
                    >
                      <img
                        src={`https://i.ytimg.com/vi/${lesson.youtube_video_id}/mqdefault.jpg`}
                        alt=""
                        width={112}
                        height={63}
                        loading="lazy"
                        decoding="async"
                        style={{
                          width: '100%',
                          height: '100%',
                          objectFit: 'cover',
                          display: 'block',
                        }}
                      />
                      <span
                        aria-hidden="true"
                        style={{
                          position: 'absolute',
                          inset: 0,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          background: 'rgba(9, 13, 22, 0.22)',
                        }}
                      >
                        <span
                          style={{
                            width: 28,
                            height: 28,
                            borderRadius: '50%',
                            background: 'rgba(9, 13, 22, 0.78)',
                            color: '#ffffff',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            border: '1px solid rgba(255, 255, 255, 0.3)',
                          }}
                        >
                          <Play size={13} fill="currentColor" style={{ marginLeft: 1 }} />
                        </span>
                      </span>
                    </div>

                    <span
                      className="pill pill-accent"
                      style={{
                        fontSize: '0.75rem',
                        padding: '2px 7px',
                        fontWeight: 600,
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {course?.subject ?? 'Maths'} · Ch {pad2(chapter?.number ?? 1)}
                    </span>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 4, minWidth: 0, flex: 1 }}>
                    <h3
                      className="ott-card-title"
                      style={{
                        fontSize: '0.92rem',
                        lineHeight: 1.28,
                        textWrap: 'wrap',
                        display: '-webkit-box',
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: 'vertical',
                        overflow: 'hidden',
                      }}
                    >
                      {lesson.title}
                    </h3>
                    <div
                      className="small muted"
                      style={{
                        fontSize: '0.78rem',
                        lineHeight: 1.32,
                        display: '-webkit-box',
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: 'vertical',
                        overflow: 'hidden',
                      }}
                    >
                      {chapter?.title ?? `Chapter ${pad2(chapter?.number ?? 1)}`}
                    </div>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'flex-end',
                        alignItems: 'center',
                        marginTop: 'auto',
                        paddingTop: 4,
                      }}
                    >
                      <span className="mono small muted" style={{ fontSize: '0.75rem', whiteSpace: 'nowrap' }}>
                        {remainingSec > 30 ? `${Math.ceil(remainingSec / 60)}m left` : 'Almost done'}
                      </span>
                    </div>
                  </div>

                  {/* Minimal edge-to-edge OTT blue progress bar at very bottom of card */}
                  <span
                    aria-hidden="true"
                    style={{
                      position: 'absolute',
                      bottom: 0,
                      left: 0,
                      right: 0,
                      height: 3,
                      background: 'var(--bg-subtle)',
                    }}
                  >
                    <span
                      style={{
                        display: 'block',
                        width: `${pct}%`,
                        height: '100%',
                        background: 'var(--accent-primary)',
                      }}
                    />
                  </span>
                </Link>
              ))}
            </OttRail>
          </section>
        )}

        {/* 3. Pick Your Chapter — Instant-Loading Typographic Chapter Cards (Zero Thumbnail Wall) */}
        <section
          aria-label="Pick your chapter"
          style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', minWidth: 0, gap: 14 }}
        >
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

            {courseChapters.length > 0 && (
              <Link
                to={`/class-${selectedGrade}/${selectedSubject.toLowerCase()}`}
                className="small"
                style={{ fontWeight: 700, color: 'var(--accent-primary)', whiteSpace: 'nowrap' }}
              >
                All {courseChapters.length} Class {selectedGrade} {selectedSubject} chapters →
              </Link>
            )}
          </div>

          {publishedChapters.length === 0 ? (
            upcomingChapters.length > 0 ? (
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
                        onClick={() => handleToggleNotify(ch.id, ch.title)}
                        aria-pressed={notified}
                        style={{ width: '100%' }}
                      >
                        {notified ? <BellRing size={13} aria-hidden="true" /> : <Bell size={13} aria-hidden="true" />}
                        <span>{notified ? 'Bookmarked ✓' : 'Bookmark chapter'}</span>
                      </button>
                    </article>
                  );
                })}
              </div>
            ) : (
              <div
                className="surface-card"
                style={{
                  padding: '26px 28px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: 16,
                }}
              >
                <div style={{ display: 'grid', gap: 6, maxWidth: 600 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <span className="mono pill pill-accent" style={{ fontSize: '0.74rem' }}>
                      Class {selectedGrade} · {selectedSubject}
                    </span>
                    <span className="pill pill-amber mono" style={{ fontSize: '0.72rem' }}>
                      Target Release: Term 1 (2026-27)
                    </span>
                    <span className="small muted">New NCERT</span>
                  </div>
                  <h3 style={{ margin: 0, fontSize: '1.12rem', fontWeight: 800 }}>
                    Class {selectedGrade} {selectedSubject} visual lessons are in production
                  </h3>
                  <p className="small muted" style={{ margin: 0, lineHeight: 1.5 }}>
                    {activeCourse?.subtitle ??
                      `Animated Hinglish lessons, chapter PDFs, and targeted diagnostics for Class ${selectedGrade} ${selectedSubject}.`}
                  </p>
                </div>

                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                  {activeCourse && (
                    <button
                      type="button"
                      className={`btn btn-sm ${notifyChapterIds.includes(activeCourse.id) ? 'btn-emerald' : 'btn-primary'}`}
                      onClick={() =>
                        handleToggleNotify(activeCourse.id, `Class ${selectedGrade} ${selectedSubject}`)
                      }
                      aria-pressed={notifyChapterIds.includes(activeCourse.id)}
                    >
                      {notifyChapterIds.includes(activeCourse.id) ? (
                        <BellRing size={14} aria-hidden="true" />
                      ) : (
                        <Bell size={14} aria-hidden="true" />
                      )}
                      <span>
                        {notifyChapterIds.includes(activeCourse.id)
                          ? user
                            ? 'Bookmarked to account ✓'
                            : 'Bookmarked on this device ✓'
                          : `Bookmark Class ${selectedGrade} ${selectedSubject}`}
                      </span>
                    </button>
                  )}
                  {selectedGrade === 10 && (
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() => {
                        handleSelectGrade(9);
                        setSelectedSubject('Maths');
                      }}
                    >
                      <span>Switch to Class 9 Live</span>
                      <ArrowRight size={13} aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>
            )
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

        {/* 4. Targeted Revision Spotlight — Strictly scoped to selectedGrade */}
        {(gradeWeakTopics.length > 0 || diagnosticTests.length > 0) && (
          <section className="ott-spotlight" aria-label="Targeted revision spotlight">
            <div className="ott-section-head">
              <div style={{ display: 'grid', gap: 4 }}>
                <div className="eyebrow" style={{ color: 'var(--express-amber)' }}>
                  <Target size={14} aria-hidden="true" />
                  <span>Class {selectedGrade} Targeted Revision · Signature Feature</span>
                </div>
                <h2 className="ott-section-title" style={{ fontSize: '1.18rem' }}>
                  {gradeWeakTopics.length > 0
                    ? `${gradeWeakTopics.length} weak concept${gradeWeakTopics.length === 1 ? '' : 's'} ready for 2-minute timestamp fixes`
                    : 'Don’t rewatch whole chapters — jump straight to the exact second you missed'}
                </h2>
                <p className="small muted" style={{ margin: 0, maxWidth: '68ch' }}>
                  {gradeWeakTopics.length > 0
                    ? 'Based on your recent test answers, jump directly to the exact video timestamp that fixes each weak spot.'
                    : `Take a quick 5-minute Class ${selectedGrade} NCERT chapter check. Frame Sutra pinpoints your exact weak concepts and drops you at the exact video second to fix them.`}
                </p>
              </div>
              <Link to="/tests" className="btn btn-sm btn-primary">
                <Zap size={14} aria-hidden="true" />
                <span>{gradeWeakTopics.length > 0 ? `Class ${selectedGrade} Tests` : 'Try 5-Min Diagnostic'}</span>
              </Link>
            </div>

            {gradeWeakTopics.length > 0 ? (
              <OttRail ariaLabel="Targeted revision weak topics">
                {gradeWeakTopics.map((w) => (
                  <Link
                    key={w.id}
                    to={`/watch/${w.lesson_slug}?t=${Math.floor(w.time_sec)}&autoplay=1`}
                    className="ott-card"
                    style={{ flex: '0 0 min(272px, 78vw)', padding: 14, gap: 8 }}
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
        )}

        {/* 5. One-Shot Express Revisions — Compact OTT Thumbnail Rail (112x63 lazy mqdefault.jpg, zero CLS) */}
        {oneShotItems.length > 0 && (
          <section
            aria-label="One-shot express revisions"
            style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', minWidth: 0, gap: 12 }}
          >
            <div className="ott-section-head">
              <div>
                <h2 className="ott-section-title">One-Shot Express Revisions</h2>
                <span className="small muted">Full NCERT chapter revision in one ~12-min video</span>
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
                  aria-label={`Watch One-Shot revision for ${chapter.title}`}
                  className="ott-card"
                  style={{
                    flex: '0 0 min(328px, 82vw)',
                    padding: 12,
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 12,
                  }}
                >
                  <div
                    style={{
                      position: 'relative',
                      width: 112,
                      height: 63,
                      borderRadius: 6,
                      overflow: 'hidden',
                      flexShrink: 0,
                      border: '1px solid var(--border-hairline)',
                      background:
                        'linear-gradient(135deg, var(--bg-subtle) 0%, var(--bg-inset) 100%)',
                    }}
                  >
                    <img
                      src={`https://i.ytimg.com/vi/${lesson.youtube_video_id}/mqdefault.jpg`}
                      alt=""
                      width={112}
                      height={63}
                      loading="lazy"
                      decoding="async"
                      style={{
                        width: '100%',
                        height: '100%',
                        objectFit: 'cover',
                        display: 'block',
                      }}
                    />
                    <span
                      aria-hidden="true"
                      style={{
                        position: 'absolute',
                        inset: 0,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        background: 'rgba(9, 13, 22, 0.22)',
                      }}
                    >
                      <span
                        style={{
                          width: 28,
                          height: 28,
                          borderRadius: '50%',
                          background: 'rgba(9, 13, 22, 0.78)',
                          color: '#ffffff',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          border: '1px solid rgba(255, 255, 255, 0.3)',
                        }}
                      >
                        <Play size={13} fill="currentColor" style={{ marginLeft: 1 }} />
                      </span>
                    </span>
                    <span
                      className="mono"
                      style={{
                        position: 'absolute',
                        bottom: 4,
                        right: 4,
                        padding: '1px 5px',
                        borderRadius: 4,
                        background: 'rgba(9, 13, 22, 0.82)',
                        color: '#f8fafc',
                        fontSize: '0.75rem',
                        fontWeight: 600,
                        lineHeight: 1.35,
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 3,
                      }}
                    >
                      <Clock size={9} aria-hidden="true" />
                      <span>{formatDuration(lesson.duration_sec)}</span>
                    </span>
                  </div>

                  <div style={{ display: 'grid', gap: 3, minWidth: 0, flex: 1 }}>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 6,
                      }}
                    >
                      <span
                        className="pill pill-purple"
                        style={{ fontSize: '0.75rem', padding: '2px 7px', fontWeight: 600 }}
                      >
                        {selectedSubject} · Class {selectedGrade}
                      </span>
                      <span className="small muted" style={{ fontSize: '0.72rem', whiteSpace: 'nowrap' }}>
                        One-Shot
                      </span>
                    </div>
                    <h3
                      className="ott-card-title"
                      style={{
                        fontSize: '0.92rem',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      {chapter.title}
                    </h3>
                    <div
                      className="small muted"
                      style={{
                        fontSize: '0.75rem',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      {lesson.chapters_json.length > 0
                        ? `${lesson.chapters_json.length} key concepts`
                        : 'Full chapter revision'}
                    </div>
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

        {notifyToast && (
          <div
            role="status"
            aria-live="polite"
            style={{
              position: 'fixed',
              bottom: 'calc(var(--mobile-nav-height, 64px) + 18px)',
              right: 20,
              zIndex: 60,
              padding: '10px 16px',
              borderRadius: 'var(--radius-pill)',
              background: 'var(--ink-primary)',
              color: 'var(--bg-card)',
              fontSize: '0.84rem',
              fontWeight: 600,
              boxShadow: 'var(--shadow-card-hover)',
              maxWidth: 'calc(100vw - 40px)',
            }}
          >
            {notifyToast}
          </div>
        )}

        <PdfViewerDialog resource={viewerResource} onClose={() => setViewerResource(null)} />
      </div>
    </main>
  );
}

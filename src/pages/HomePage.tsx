import {
  ArrowRight,
  Bell,
  BellRing,
  Calendar,
  FileText,
  Flame,
  FlaskConical,
  Mail,
  Play,
  ShieldCheck,
  SlidersHorizontal,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { MathText } from '../components/MathText';
import { PdfViewerDialog } from '../components/PdfViewerDialog';
import { DeskAvatar } from '../components/avatars/AvatarRegistry';
import { SubwaySpine, type PacingLens } from '../components/SubwaySpine';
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
import {
  buildTodayPlan,
  computeChapterProgress,
  computeExamCountdown,
} from '../utils/learning';

const FAQ_ITEMS = [
  {
    q: 'Can Frame Sutra replace monthly tuition?',
    a: 'Not on its own for every student. It covers videos, notes and chapter tests for the chapters that are live, but there is no live teacher for doubts. Use it for self-study or alongside tuition.',
  },
  {
    q: 'Are all lesson videos and notes really free?',
    a: 'Yes. Every concept video, one-shot revision, NCERT practice video, and chapter Mind Map / Worksheet PDF is free with no sign-up wall. Optional auto-scored chapter test packs cost ₹79 one-time.',
  },
  {
    q: 'Are the teachers real faculty or animated guides?',
    a: 'Lessons are presented by animated guides (like Varsha Ma’am for Maths) so visuals stay calm and distraction-free. Every script, diagram, worked solution, and answer key is written and checked by our team.',
  },
  {
    q: 'Does this match the new 2025–26 NCERT books?',
    a: 'Yes. Class 9 Mathematics is built chapter by chapter on the new NCERT Ganita Manjari (Part 1, 2025–26) textbook, with exact section and exercise references.',
  },
  {
    q: 'Is there any monthly subscription or auto-renewal?',
    a: 'No. Chapter test packs are a one-time ₹79 purchase valid for the full academic year, backed by a 7-day fair refund policy.',
  },
  {
    q: 'Do students need to create an account to start?',
    a: 'No. Students can watch videos and open free PDFs immediately. Signing in with Google is only needed to sync progress, test reports, and unlocked packs across devices.',
  },
];

export function HomePage() {
  const [lens, setLens] = useState<PacingLens>('learn');
  const {
    user,
    lastStudied,
    watchHistory,
    completedLessonIds,
    studyPlan,
    setOnboardingOpen,
    streakDays,
    weakTopics,
    attempts,
    notifyChapterIds,
    toggleNotifyChapter,
  } = useStudy();
  const [activeSubject, setActiveSubject] = useState<'Maths' | 'Science'>(
    studyPlan?.subjects[0] ?? 'Maths'
  );
  const [browseGrade, setBrowseGrade] = useState<9 | 10>(studyPlan?.classGrade ?? 9);

  const [audience, setAudience] = useState<'student' | 'parent'>('student');
  const [sampleOpen, setSampleOpen] = useState(false);

  // Live 10-second inline demo question state (for new/logged-out visitors)
  const demoQuestion = TEST_PACKS[0].specimen_question;
  const [demoSelected, setDemoSelected] = useState<number | null>(null);
  const [demoChecked, setDemoChecked] = useState(false);
  const demoCorrect = demoSelected === demoQuestion.correct_index;

  useEffect(() => {
    if (studyPlan) {
      setBrowseGrade(studyPlan.classGrade);
      if (studyPlan.subjects[0]) setActiveSubject(studyPlan.subjects[0]);
    }
  }, [studyPlan]);

  const activeGrade: 9 | 10 = studyPlan?.classGrade ?? browseGrade;
  const activeCourse = COURSES.find(
    (c) => c.class_grade === activeGrade && c.subject === activeSubject
  );
  const activeChapters = activeCourse
    ? CHAPTERS.filter((ch) => ch.course_id === activeCourse.id && ch.is_published)
    : [];
  const featuredChapter = activeChapters[0] ?? null;
  const featuredLessons = featuredChapter ? getLessonsForChapter(featuredChapter.id) : [];
  const firstLiveLesson = featuredLessons.find((l) => Boolean(l.youtube_video_id)) ?? null;
  const liveVideoCount = LESSONS.filter((l) => Boolean(l.youtube_video_id)).length;

  const sampleWorksheet = featuredChapter
    ? RESOURCES.find(
        (r) => r.chapter_id === featuredChapter.id && r.type === 'worksheet' && r.access_tier === 'free'
      ) ?? null
    : null;

  // Strictly show ONLY the selected class's subjects (never a cluttered multi-class wall)
  const visibleCourses = COURSES.filter((c) => c.class_grade === activeGrade);

  const continueItems = watchHistory
    .map((entry) => {
      const lesson = getLessonBySlug(entry.lesson_slug);
      if (!lesson) return null;
      const chapter = CHAPTERS.find((c) => c.id === lesson.chapter_id);
      const isDone = completedLessonIds.includes(lesson.id);
      const pct = isDone
        ? 100
        : lesson.duration_sec > 0
        ? Math.min(96, Math.max(8, Math.round((entry.time_sec / lesson.duration_sec) * 100)))
        : 10;
      return { entry, lesson, chapter, isDone, pct };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null);

  const isReturning = Boolean(user || continueItems.length > 0);
  const firstName = user?.displayName?.split(/\s+/)[0];
  const countdown = studyPlan?.examMonth ? computeExamCountdown(studyPlan.examMonth) : null;
  const todayPlan = buildTodayPlan({
    grade: activeGrade,
    completedLessonIds,
    lastStudied,
    weakTopics,
    attempts,
  });
  const topWeakTopics = weakTopics.slice(0, 4);
  const chapterProgress = featuredChapter
    ? computeChapterProgress(featuredChapter.id, completedLessonIds, attempts)
    : null;

  /* =========================================================================
     STATE B — Returning / Signed-In Student Study Home
     ========================================================================= */
  if (isReturning) {
    return (
      <main className="page">
        <div className="container">
          {/* Compact Returning Student Header */}
          <section
            className="surface-card paper-notebook"
            style={{
              padding: 24,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 18,
              marginBottom: 24,
            }}
          >
            <div style={{ minWidth: 0, flex: '1 1 320px' }}>
              <div className="eyebrow">
                <span>{studyPlan ? `${studyPlan.board} Class ${studyPlan.classGrade}` : `Class ${activeGrade}`}</span>
                <span>·</span>
                <span>{studyPlan?.language ?? 'Hinglish'}</span>
                {studyPlan?.examGoal && (
                  <>
                    <span>·</span>
                    <span>{studyPlan.examGoal}</span>
                  </>
                )}
              </div>
              <h1 className="page-title" style={{ marginTop: 6 }}>
                {firstName ? `Welcome back, ${firstName}` : 'Your study desk'}
              </h1>

              {/* Streak + Exam countdown + subtle goal/class adjust */}
              <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>
                <span className="pill pill-amber tabular" style={{ fontWeight: 600 }}>
                  <Flame size={13} color="var(--express-amber)" aria-hidden="true" />
                  <span>{streakDays} day streak</span>
                </span>

                {countdown ? (
                  <span className="pill pill-accent tabular" style={{ fontWeight: 600 }}>
                    <Calendar size={13} aria-hidden="true" />
                    <span>
                      {studyPlan?.examMonth} · {countdown.label}
                    </span>
                  </span>
                ) : studyPlan?.examMonth ? (
                  <span className="pill tabular">
                    <Calendar size={13} aria-hidden="true" />
                    <span>Target: {studyPlan.examMonth}</span>
                  </span>
                ) : null}

                <button
                  type="button"
                  className="btn btn-sm btn-ghost"
                  onClick={() => setOnboardingOpen(true)}
                  aria-label="Adjust exam goal and class"
                  style={{ padding: '4px 10px' }}
                >
                  <SlidersHorizontal size={13} aria-hidden="true" />
                  <span>Adjust goal</span>
                </button>
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 14 }}>
                {lastStudied ? (
                  <Link
                    to={`/watch/${lastStudied.lesson_slug}?t=${lastStudied.time_sec}`}
                    className="btn btn-primary"
                  >
                    <Play size={15} aria-hidden="true" />
                    <span>
                      Resume {lastStudied.code} · {formatDuration(lastStudied.time_sec)}
                    </span>
                  </Link>
                ) : firstLiveLesson ? (
                  <Link to={`/watch/${firstLiveLesson.slug}`} className="btn btn-primary">
                    <Play size={15} aria-hidden="true" />
                    <span>Start Chapter 1</span>
                  </Link>
                ) : null}
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 8 }}>
              <span className="small muted">Active subject</span>
              <div className="segmented" role="tablist" aria-label="Switch subject">
                {(['Maths', 'Science'] as const).map((sub) => (
                  <button
                    key={sub}
                    type="button"
                    role="tab"
                    aria-selected={activeSubject === sub}
                    onClick={() => setActiveSubject(sub)}
                  >
                    {sub}
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* OTT-style Continue Here rail */}
          {continueItems.length > 0 && (
            <section aria-label="Continue watching" style={{ marginBottom: 28 }}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'baseline',
                  gap: 12,
                  marginBottom: 12,
                }}
              >
                <div>
                  <h2 className="section-title">Continue here</h2>
                  <p className="small muted" style={{ margin: '2px 0 0' }}>
                    Your last {continueItems.length} watched {continueItems.length === 1 ? 'lesson' : 'lessons'}.
                  </p>
                </div>
                <Link to="/account" className="small" style={{ color: 'var(--accent-primary)', fontWeight: 600 }}>
                  All progress →
                </Link>
              </div>

              <div className="continue-rail" role="region" aria-label="Recently watched lessons" tabIndex={0}>
                {continueItems.map(({ entry, lesson, chapter, isDone, pct }) => (
                  <Link
                    key={entry.lesson_slug}
                    to={`/watch/${lesson.slug}?t=${entry.time_sec}`}
                    className="continue-tile"
                  >
                    <div className="continue-tile-thumb">
                      {lesson.youtube_video_id ? (
                        <img
                          src={`https://i.ytimg.com/vi/${lesson.youtube_video_id}/hqdefault.jpg`}
                          alt={`${lesson.code}: ${lesson.title}`}
                          width={320}
                          height={180}
                          loading="lazy"
                        />
                      ) : null}
                      <span className="continue-tile-time mono">
                        {isDone ? 'Done' : formatDuration(entry.time_sec)} / {formatDuration(lesson.duration_sec)}
                      </span>
                      <span className="continue-tile-play" aria-hidden="true">
                        <Play size={15} fill="currentColor" />
                      </span>
                    </div>
                    <div className="continue-tile-bar" aria-hidden="true">
                      <div className="continue-tile-bar-fill" style={{ width: `${pct}%` }} />
                    </div>
                    <div className="continue-tile-body">
                      <div className="mono" style={{ fontSize: '0.76rem', color: 'var(--ink-muted)' }}>
                        Ch {pad2(chapter?.number ?? 1)} · {lesson.code}
                      </div>
                      <div style={{ fontWeight: 600, fontSize: '0.94rem', lineHeight: 1.32 }}>
                        {lesson.title}
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {/* Today's Plan (1-3 actionable cards) */}
          {todayPlan.length > 0 && (
            <section aria-label="Today's plan" style={{ marginBottom: 28 }}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'baseline',
                  flexWrap: 'wrap',
                  gap: 10,
                  marginBottom: 12,
                }}
              >
                <div>
                  <h2 className="section-title">Today&apos;s plan</h2>
                  <p className="small muted" style={{ margin: '2px 0 0' }}>
                    Next steps for today&apos;s session.
                  </p>
                </div>
                <span className="mono small muted">
                  {todayPlan.length} {todayPlan.length === 1 ? 'step' : 'steps'}
                </span>
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
                  gap: 14,
                }}
              >
                {todayPlan.map((item) => {
                  const pillClass =
                    item.kind === 'weak_spot'
                      ? 'pill-amber'
                      : item.kind === 'test'
                      ? 'pill-emerald'
                      : 'pill-accent';
                  const kindLabel =
                    item.kind === 'weak_spot'
                      ? 'Fix weak spot'
                      : item.kind === 'test'
                      ? 'Chapter test'
                      : 'Next lesson';

                  return (
                    <Link
                      key={item.id}
                      to={item.to}
                      className="surface-card"
                      style={{
                        padding: 18,
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        gap: 14,
                      }}
                    >
                      <div>
                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            gap: 8,
                            marginBottom: 10,
                          }}
                        >
                          <span className={`pill ${pillClass}`}>{kindLabel}</span>
                          <span className="mono" style={{ fontSize: '0.76rem', color: 'var(--ink-muted)' }}>
                            {item.durationLabel}
                          </span>
                        </div>
                        <div style={{ fontWeight: 700, fontSize: '0.96rem', lineHeight: 1.35 }}>
                          {item.title}
                        </div>
                        <p className="small muted" style={{ margin: '4px 0 0' }}>
                          {item.subtitle}
                        </p>
                      </div>

                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          paddingTop: 10,
                          borderTop: '1px solid var(--border-hairline)',
                          fontSize: '0.84rem',
                          fontWeight: 600,
                          color: 'var(--accent-primary)',
                        }}
                      >
                        <span>{item.ctaLabel}</span>
                        <ArrowRight size={14} aria-hidden="true" />
                      </div>
                    </Link>
                  );
                })}
              </div>
            </section>
          )}

          {/* Weak spots to fix */}
          <section aria-label="Weak spots to fix" style={{ marginBottom: 28 }}>
            {topWeakTopics.length > 0 ? (
              <>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'baseline',
                    flexWrap: 'wrap',
                    gap: 10,
                    marginBottom: 12,
                  }}
                >
                  <div>
                    <h2 className="section-title">Weak spots to fix</h2>
                    <p className="small muted" style={{ margin: '2px 0 0' }}>
                      Concepts missed in your chapter tests, linked to the exact explanation.
                    </p>
                  </div>
                  {weakTopics.length > 4 && (
                    <Link to="/account" className="small" style={{ color: 'var(--accent-primary)', fontWeight: 600 }}>
                      All {weakTopics.length} topics →
                    </Link>
                  )}
                </div>

                <div className="surface-card" style={{ overflow: 'hidden' }}>
                  {topWeakTopics.map((w) => (
                    <div key={w.id} className="diff-row">
                      <div style={{ minWidth: 0, flex: '1 1 240px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                          <span style={{ fontWeight: 700, fontSize: '0.95rem' }}>{w.concept_tag}</span>
                          <span className="pill pill-amber mono" style={{ fontSize: '0.74rem' }}>
                            Missed {w.miss_count}×
                          </span>
                        </div>
                        {w.lesson_title && (
                          <div className="small muted" style={{ marginTop: 3 }}>
                            {w.lesson_code ? `${w.lesson_code} · ` : ''}
                            {w.lesson_title}
                          </div>
                        )}
                      </div>
                      <Link
                        to={`/watch/${w.lesson_slug}?t=${w.time_sec}`}
                        className="btn btn-sm"
                        style={{ borderColor: 'var(--express-amber)', flexShrink: 0 }}
                      >
                        <Play size={13} color="var(--express-amber)" aria-hidden="true" />
                        <span>
                          Rewatch {w.lesson_code ? `${w.lesson_code} · ` : ''}
                          {formatDuration(w.time_sec)} →
                        </span>
                      </Link>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <div
                className="surface-paper"
                style={{
                  padding: '12px 16px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: 10,
                }}
              >
                <p className="small muted" style={{ margin: 0 }}>
                  Take a chapter test to unlock your personalised timestamp fix list.
                </p>
                <Link to="/tests" className="small" style={{ color: 'var(--accent-primary)', fontWeight: 600 }}>
                  Browse tests →
                </Link>
              </div>
            )}
          </section>

          {/* Active Chapter Path */}
          <section aria-label="Active chapter path">
            {featuredChapter ? (
              <>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: 12,
                    marginBottom: 12,
                  }}
                >
                  <div>
                    <span className="small muted">
                      Chapter {pad2(featuredChapter.number)} · {activeCourse?.board_edition}
                    </span>
                    <h2 className="section-title" style={{ marginTop: 2 }}>
                      {featuredChapter.title}
                    </h2>
                    {chapterProgress && (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
                        <span
                          className={`pill tabular ${chapterProgress.watchedCount > 0 ? 'pill-emerald' : ''}`}
                        >
                          Watched {chapterProgress.watchedCount}/{chapterProgress.totalLiveCount}
                        </span>
                        <span
                          className={`pill tabular ${chapterProgress.practisedCount > 0 ? 'pill-emerald' : ''}`}
                        >
                          Practised {chapterProgress.practisedCount}
                        </span>
                        <span
                          className={`pill tabular ${chapterProgress.testedCount > 0 ? 'pill-emerald' : ''}`}
                        >
                          Tested {chapterProgress.testedCount}
                          {chapterProgress.bestScorePct !== null
                            ? ` · Best ${chapterProgress.bestScorePct}%`
                            : ''}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="segmented" role="group" aria-label="Study mode">
                    <button type="button" aria-pressed={lens === 'learn'} onClick={() => setLens('learn')}>
                      Learn
                    </button>
                    <button type="button" aria-pressed={lens === 'revise'} onClick={() => setLens('revise')}>
                      Revise
                    </button>
                  </div>
                </div>

                <SubwaySpine lessons={featuredLessons} lens={lens} />
              </>
            ) : (
              <div className="surface-card" style={{ padding: 24, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 14 }}>
                <div>
                  <div className="eyebrow">Class {activeGrade} {activeSubject}</div>
                  <h2 className="section-title" style={{ marginTop: 4 }}>
                    Class {activeGrade} {activeSubject} chapters are coming soon
                  </h2>
                  <p className="small muted" style={{ margin: '6px 0 0', maxWidth: 560 }}>
                    Class 9 Maths is live today. Switch subjects or update your study plan anytime.
                  </p>
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  {activeCourse && activeCourse.status === 'upcoming' && (() => {
                    const isCourseNotified = notifyChapterIds.includes(activeCourse.id);
                    return (
                      <button
                        type="button"
                        className={`btn btn-sm ${isCourseNotified ? 'btn-emerald' : ''}`}
                        aria-pressed={isCourseNotified}
                        onClick={() => toggleNotifyChapter(activeCourse.id)}
                      >
                        {isCourseNotified ? (
                          <BellRing size={14} aria-hidden="true" />
                        ) : (
                          <Bell size={14} aria-hidden="true" />
                        )}
                        <span>{isCourseNotified ? 'Notified ✓' : 'Notify me'}</span>
                      </button>
                    );
                  })()}
                  {activeSubject !== 'Maths' && (
                    <button type="button" className="btn btn-sm btn-primary" onClick={() => setActiveSubject('Maths')}>
                      Switch to Maths
                    </button>
                  )}
                  <button type="button" className="btn btn-sm" onClick={() => setOnboardingOpen(true)}>
                    Change class
                  </button>
                </div>
              </div>
            )}
          </section>

          <div className="coord-rule" />

          {/* Strictly filtered subjects for the student's selected class only */}
          <section>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap', gap: 10, marginBottom: 16 }}>
              <div>
                <div className="eyebrow">Class {activeGrade} subjects</div>
                <h2 className="section-title" style={{ marginTop: 4 }}>
                  Your Class {activeGrade} syllabus
                </h2>
              </div>
              <Link to={`/class-${activeGrade}/maths`} className="small" style={{ color: 'var(--accent-primary)', fontWeight: 600 }}>
                All Class {activeGrade} chapters →
              </Link>
            </div>

            <div className="grid-2">
              {visibleCourses.map((course) => {
                const isNotified = notifyChapterIds.includes(course.id);
                return (
                  <Link
                    key={course.id}
                    to={`/class-${course.class_grade}/${course.subject_slug}`}
                    className="surface-card"
                    style={{
                      padding: 20,
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      gap: 14,
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                      <span className="small muted" style={{ fontWeight: 600 }}>
                        Class {course.class_grade} · {course.subject}
                      </span>
                      <span className={`pill ${course.status === 'active' ? 'pill-emerald' : ''}`}>
                        {course.status === 'active' ? 'Live now' : 'Coming soon'}
                      </span>
                    </div>
                    <div>
                      <h3 style={{ margin: 0, fontSize: '1.12rem', fontWeight: 700 }}>{course.title}</h3>
                      <p className="small muted" style={{ margin: '4px 0 0' }}>
                        {course.subtitle}
                      </p>
                    </div>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 10,
                        flexWrap: 'wrap',
                        paddingTop: 12,
                        borderTop: '1px solid var(--border-hairline)',
                        fontSize: '0.86rem',
                      }}
                    >
                      <span className="muted">{course.board_edition}</span>
                      {course.status === 'upcoming' ? (
                        <button
                          type="button"
                          className={`btn btn-sm ${isNotified ? 'btn-emerald' : ''}`}
                          aria-pressed={isNotified}
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            toggleNotifyChapter(course.id);
                          }}
                        >
                          {isNotified ? (
                            <BellRing size={14} aria-hidden="true" />
                          ) : (
                            <Bell size={14} aria-hidden="true" />
                          )}
                          <span>{isNotified ? 'Notified ✓' : 'Notify me'}</span>
                        </button>
                      ) : (
                        <span style={{ fontWeight: 600, color: 'var(--accent-primary)' }}>Open →</span>
                      )}
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        </div>
      </main>
    );
  }

  /* =========================================================================
     STATE A — New / Logged-Out Visitor Landing Page (Students & Parents)
     ========================================================================= */
  return (
    <main className="page">
      <div className="container">
        {/* 1. Outcome-First Hero */}
        <section className="hero-grid">
          <div>
            <div style={{ marginBottom: 14 }}>
              <div className="segmented" role="group" aria-label="I am a">
                {(['student', 'parent'] as const).map((who) => (
                  <button key={who} type="button" aria-pressed={audience === who} onClick={() => setAudience(who)}>
                    {who === 'student' ? 'Student' : 'Parent'}
                  </button>
                ))}
              </div>
            </div>
            <div className="eyebrow">
              <span>
                CBSE Class {activeGrade} {activeSubject}
              </span>
              <span>·</span>
              <span>Videos in {studyPlan?.language ?? 'Hinglish'}</span>
            </div>
            <h1 className="hero-display">
              {audience === 'student'
                ? 'Understand the chapter. Fix the exact mistake.'
                : 'See what your child needs to revise.'}
            </h1>
            <p className="muted" style={{ margin: '12px 0 0', maxWidth: 560, fontSize: '1.05rem' }}>
              {audience === 'student'
                ? 'Learn in clear Hinglish, practise step by step, and find where you got stuck.'
                : 'Free lessons and worksheets, with chapter tests that link each wrong answer to the moment in the video that explains it.'}
            </p>
            <div className="hero-actions">
              {firstLiveLesson ? (
                <Link to={`/watch/${firstLiveLesson.slug}`} className="btn btn-primary">
                  <span>Try free chapter</span>
                  <ArrowRight size={15} aria-hidden="true" />
                </Link>
              ) : (
                <Link to="/classes" className="btn btn-primary">
                  <span>Explore chapters</span>
                  <ArrowRight size={15} aria-hidden="true" />
                </Link>
              )}
              {sampleWorksheet && (
                <button type="button" className="btn" onClick={() => setSampleOpen(true)}>
                  <FileText size={15} aria-hidden="true" />
                  <span>See sample worksheet</span>
                </button>
              )}
              {audience === 'parent' && (
                <a href="#for-parents" className="btn">
                  <span>Pricing for parents</span>
                </a>
              )}
              <button type="button" className="btn btn-ghost" onClick={() => setOnboardingOpen(true)}>
                <SlidersHorizontal size={14} aria-hidden="true" />
                <span>{studyPlan ? `Class ${studyPlan.classGrade} (Change)` : 'Pick your class'}</span>
              </button>
            </div>
            <p className="small muted" style={{ margin: '14px 0 0' }}>
              {liveVideoCount} free videos live on <strong>@motionpadhai</strong> · Matched to NCERT 2025–26{' '}
              <em>Ganita Manjari</em> · No sign-up needed
            </p>
          </div>

          {/* Subject-aware Guide Card */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
              <span className="small muted" style={{ fontWeight: 600 }}>
                Subject guide
              </span>
              <div className="segmented" role="tablist" aria-label="Choose subject guide">
                {(['Maths', 'Science'] as const).map((sub) => (
                  <button
                    key={sub}
                    type="button"
                    role="tab"
                    aria-selected={activeSubject === sub}
                    onClick={() => setActiveSubject(sub)}
                  >
                    {sub}
                  </button>
                ))}
              </div>
            </div>

            {activeSubject === 'Maths' ? (
              <DeskAvatar
                role="faculty"
                variant="vignette"
                priority
                note="Lessons are presented by animated guides. Every script, solution and test is written and checked by our team."
              />
            ) : (
              <div
                className="surface-card"
                style={{
                  padding: 20,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                  minHeight: 220,
                  justifyContent: 'center',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: 12,
                      background: 'var(--track-emerald-soft)',
                      color: 'var(--track-emerald)',
                      display: 'grid',
                      placeItems: 'center',
                      flexShrink: 0,
                    }}
                    aria-hidden="true"
                  >
                    <FlaskConical size={20} />
                  </span>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.96rem' }}>Science guide · Launching soon</div>
                    <div className="small muted">Dedicated animated presenter for Class {activeGrade} Science</div>
                  </div>
                </div>
                <p className="small muted" style={{ margin: 0 }}>
                  Each subject gets its own animated guide, lab diagrams, and team-checked NCERT notes.
                </p>
              </div>
            )}

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '0 4px',
                fontSize: '0.84rem',
              }}
            >
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  color: 'var(--track-emerald)',
                  fontWeight: 600,
                }}
              >
                <ShieldCheck size={15} aria-hidden="true" />
                Checked by our team
              </span>
              <Link to="/methodology" className="muted" style={{ textDecoration: 'underline' }}>
                How we check
              </Link>
            </div>
          </div>
        </section>

        <ol className="study-loop" aria-label="How Frame Sutra works">
          {[
            ['01', 'Watch in Hinglish', 'Short concept walkthroughs tied to NCERT sections.'],
            ['02', 'Practise on paper or app', 'Print the free worksheet, or take the chapter test in the app.'],
            ['03', 'Fix the exact second', 'A wrong test answer links to the moment that explains it.'],
          ].map(([num, title, text]) => (
            <li key={num}>
              <span className="study-loop-num" aria-hidden="true">{num}</span>
              <div>
                <h2>{title}</h2>
                <p className="small muted">{text}</p>
              </div>
            </li>
          ))}
        </ol>

        <div className="coord-rule" />

        {/* 2. Try It Now — 10-Second Interactive Demo */}
        <section id="try-it-now" aria-label="Try a live sample question">
          <div className="surface-card" style={{ padding: 24 }}>
            <div className="grid-2" style={{ alignItems: 'center', gap: 24 }}>
              <div>
                <div className="eyebrow">Try it in 10 seconds</div>
                <h2 className="section-title" style={{ marginTop: 6, fontSize: '1.35rem' }}>
                  Wrong answer? We show you the exact second to rewatch.
                </h2>
                <p className="small muted" style={{ marginTop: 8 }}>
                  Try this real Class 9 Coordinate Geometry question. Even if you pick the wrong option, you jump
                  straight to the exact moment in the video that explains it.
                </p>
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 14 }}>
                  <Link to="/chapter/orienting-yourself-coordinates" className="btn btn-sm">
                    Open Chapter 1 path
                    <ArrowRight size={14} aria-hidden="true" />
                  </Link>
                  <Link to="/tests" className="btn btn-sm btn-ghost">
                    See ₹79 chapter test packs
                  </Link>
                </div>
              </div>

              <div className="surface-paper" style={{ padding: 18 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10, gap: 8, flexWrap: 'wrap' }}>
                  <span className="pill pill-amber">Free sample question</span>
                  <span className="small muted">{demoQuestion.concept_tag}</span>
                </div>

                <p style={{ margin: '0 0 12px', fontWeight: 500 }}>
                  <MathText text={demoQuestion.prompt} />
                </p>

                <div style={{ display: 'grid', gap: 8 }}>
                  {demoQuestion.options.map((opt, idx) => {
                    const chosen = demoSelected === idx;
                    let borderColor = 'var(--border-hairline)';
                    let bg = 'var(--bg-card)';
                    if (demoChecked && idx === demoQuestion.correct_index) {
                      borderColor = 'var(--track-emerald)';
                      bg = 'var(--track-emerald-soft)';
                    } else if (demoChecked && chosen && !demoCorrect) {
                      borderColor = 'var(--danger)';
                      bg = 'var(--danger-soft)';
                    } else if (chosen) {
                      borderColor = 'var(--accent-primary)';
                      bg = 'var(--accent-primary-soft)';
                    }

                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => {
                          setDemoSelected(idx);
                          setDemoChecked(false);
                        }}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 10,
                          padding: '9px 12px',
                          borderRadius: 9,
                          border: `1px solid ${borderColor}`,
                          background: bg,
                          textAlign: 'left',
                          fontSize: '0.92rem',
                        }}
                      >
                        <span className="mono" style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--ink-muted)' }}>
                          {String.fromCharCode(65 + idx)}
                        </span>
                        <MathText text={opt} />
                      </button>
                    );
                  })}
                </div>

                <div style={{ marginTop: 12, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="btn btn-sm btn-primary"
                    disabled={demoSelected === null}
                    onClick={() => setDemoChecked(true)}
                  >
                    Check answer
                  </button>
                  {demoChecked && (
                    <span
                      className="small"
                      style={{ fontWeight: 600, color: demoCorrect ? 'var(--track-emerald)' : 'var(--danger)' }}
                    >
                      {demoCorrect ? 'Spot on!' : 'Not quite — rewatch this exact clip:'}
                    </span>
                  )}
                </div>

                {demoChecked && (
                  <div
                    style={{
                      marginTop: 12,
                      padding: 12,
                      borderRadius: 8,
                      background: 'var(--bg-card)',
                      border: '1px solid var(--border-hairline)',
                      display: 'grid',
                      gap: 10,
                    }}
                    className="small"
                  >
                    <div>
                      <MathText text={demoQuestion.explanation} />
                    </div>
                    <div>
                      <Link
                        to={`/watch/${demoQuestion.remediation_lesson_slug}?t=${demoQuestion.remediation_time_sec}`}
                        className="btn btn-sm"
                        style={{ borderColor: 'var(--express-amber)' }}
                      >
                        <Play size={13} color="var(--express-amber)" aria-hidden="true" />
                        <span>Rewatch {formatDuration(demoQuestion.remediation_time_sec)} of L03 →</span>
                      </Link>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        <div className="coord-rule" />

        {/* 3. Explore by Class (Inline switcher — shows only 1 class at a time) */}
        <section>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 14, marginBottom: 16 }}>
            <div>
              <div className="eyebrow">Explore syllabus</div>
              <h2 className="section-title" style={{ marginTop: 4 }}>
                Class {activeGrade} subjects
              </h2>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
              <div className="segmented" role="group" aria-label="Choose class to explore">
                <button
                  type="button"
                  aria-pressed={activeGrade === 9}
                  onClick={() => setBrowseGrade(9)}
                >
                  Class 9
                </button>
                <button
                  type="button"
                  aria-pressed={activeGrade === 10}
                  onClick={() => setBrowseGrade(10)}
                >
                  Class 10
                </button>
              </div>
              <Link to={`/class-${activeGrade}/maths`} className="small" style={{ color: 'var(--accent-primary)', fontWeight: 600 }}>
                All chapters →
              </Link>
            </div>
          </div>

          <div className="grid-2">
            {visibleCourses.map((course) => {
              const isNotified = notifyChapterIds.includes(course.id);
              return (
                <Link
                  key={course.id}
                  to={`/class-${course.class_grade}/${course.subject_slug}`}
                  className="surface-card"
                  style={{
                    padding: 20,
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: 14,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                    <span className="small muted" style={{ fontWeight: 600 }}>
                      Class {course.class_grade} · {course.subject}
                    </span>
                    <span className={`pill ${course.status === 'active' ? 'pill-emerald' : ''}`}>
                      {course.status === 'active' ? 'Live now' : 'Coming soon'}
                    </span>
                  </div>
                  <div>
                    <h3 style={{ margin: 0, fontSize: '1.12rem', fontWeight: 700 }}>{course.title}</h3>
                    <p className="small muted" style={{ margin: '4px 0 0' }}>
                      {course.subtitle}
                    </p>
                  </div>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 10,
                      flexWrap: 'wrap',
                      paddingTop: 12,
                      borderTop: '1px solid var(--border-hairline)',
                      fontSize: '0.86rem',
                    }}
                  >
                    <span className="muted">{course.board_edition}</span>
                    {course.status === 'upcoming' ? (
                      <button
                        type="button"
                        className={`btn btn-sm ${isNotified ? 'btn-emerald' : ''}`}
                        aria-pressed={isNotified}
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          toggleNotifyChapter(course.id);
                        }}
                      >
                        {isNotified ? (
                          <BellRing size={14} aria-hidden="true" />
                        ) : (
                          <Bell size={14} aria-hidden="true" />
                        )}
                        <span>{isNotified ? 'Notified ✓' : 'Notify me'}</span>
                      </button>
                    ) : (
                      <span style={{ fontWeight: 600, color: 'var(--accent-primary)' }}>Open →</span>
                    )}
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        <div className="coord-rule" />

        {/* 5. Why Frame Sutra Is Different (Verifiable Proof Rows) */}
        <section aria-label="Why Frame Sutra is different">
          <div className="eyebrow">Why Frame Sutra is different</div>
          <h2 className="section-title" style={{ marginTop: 4, marginBottom: 14 }}>
            Calm, verifiable study tools—zero coaching hype
          </h2>

          <div className="surface-card" style={{ overflow: 'hidden' }}>
            <div className="diff-row">
              <div>
                <div style={{ fontWeight: 700 }}>Wrong answer? We show you the exact second to rewatch.</div>
                <div className="small muted">Every test question links directly to the moment in the lesson that explains it.</div>
              </div>
              <span className="pill pill-amber mono">Q3 wrong → L03 · 02:32</span>
            </div>

            <div className="diff-row">
              <div>
                <div style={{ fontWeight: 700 }}>Built on the new NCERT books.</div>
                <div className="small muted">Chapter by chapter on <em>Ganita Manjari</em> (2025–26), not old videos re-labelled.</div>
              </div>
              <span className="pill pill-accent">NCERT 2025–26</span>
            </div>

            <div className="diff-row">
              <div>
                <div style={{ fontWeight: 700 }}>Free to learn. Pay only for tests.</div>
                <div className="small muted">All videos and chapter PDFs are free. Optional test packs are ₹79 one-time, no subscription.</div>
              </div>
              <span className="pill pill-emerald">Free vs ₹79 one-time</span>
            </div>

            <div className="diff-row">
              <div>
                <div style={{ fontWeight: 700 }}>Animated lessons, checked by people.</div>
                <div className="small muted">Calm animated guides with no ads or noise. Every script and answer key is checked by our team.</div>
              </div>
              <span className="pill pill-emerald">Team reviewed</span>
            </div>
          </div>
        </section>

        <div className="coord-rule" />

        {/* 6. For Parents — Transparent Pricing, Weekly Report Preview & Trust */}
        <section id="for-parents" aria-label="For parents">
          <div className="surface-card paper-notebook parent-band">
            <div style={{ marginBottom: 18 }}>
              <div className="eyebrow">
                <ShieldCheck size={14} color="var(--track-emerald)" aria-hidden="true" />
                <span>For parents</span>
              </div>
              <h2 className="section-title" style={{ marginTop: 4, fontSize: '1.35rem' }}>
                Honest pricing, real progress, zero distractions
              </h2>
              <p className="small muted" style={{ margin: '6px 0 0', maxWidth: 640 }}>
                No pushy sales calls, no monthly auto-debits, and no noisy leaderboards. Know what your child watched,
                how they scored, and what to revise in 30 seconds.
              </p>
            </div>

            <div className="grid-2" style={{ gap: 20, alignItems: 'start' }}>
              {/* Free vs ₹79 Comparison */}
              <div className="surface-paper" style={{ padding: 18 }}>
                <div style={{ fontWeight: 700, marginBottom: 10 }}>What is free vs ₹79</div>
                <table className="compare-table">
                  <thead>
                    <tr>
                      <th>Feature</th>
                      <th>Free</th>
                      <th>₹79 / ch</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td>All Hinglish video lessons</td>
                      <td className="compare-yes">Included</td>
                      <td className="compare-yes">Included</td>
                    </tr>
                    <tr>
                      <td>Mind Map &amp; Worksheet PDFs</td>
                      <td className="compare-yes">Included</td>
                      <td className="compare-yes">Included</td>
                    </tr>
                    <tr>
                      <td>Auto-scored chapter test</td>
                      <td className="muted">1 sample Q</td>
                      <td className="compare-yes">Full test</td>
                    </tr>
                    <tr>
                      <td>Worked solutions + rewatch links</td>
                      <td className="muted">—</td>
                      <td className="compare-yes">Included</td>
                    </tr>
                  </tbody>
                </table>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 14 }}>
                  <Link to="/about" className="btn btn-sm">
                    Who makes Frame Sutra
                  </Link>
                  <Link to="/legal/terms" className="btn btn-sm btn-ghost">
                    7-day refund policy
                  </Link>
                  <a href="mailto:support@framesutra.in" className="btn btn-sm btn-ghost">
                    <Mail size={14} aria-hidden="true" />
                    <span>support@framesutra.in</span>
                  </a>
                </div>
              </div>

              {/* Sample 30-second Weekly Parent Report Preview */}
              <div className="surface-paper" style={{ padding: 18, display: 'grid', gap: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <span style={{ fontWeight: 700 }}>Sample weekly parent snapshot</span>
                  <span className="pill">Example</span>
                </div>
                <div className="small muted">
                  Class 9 Maths · Chapter 1 (Coordinates)
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
                  <div className="surface-card" style={{ padding: 10 }}>
                    <div className="mono" style={{ fontWeight: 700 }}>5 / 8</div>
                    <div style={{ fontSize: '0.74rem', color: 'var(--ink-muted)' }}>Lessons watched</div>
                  </div>
                  <div className="surface-card" style={{ padding: 10 }}>
                    <div className="mono" style={{ fontWeight: 700, color: 'var(--track-emerald)' }}>80%</div>
                    <div style={{ fontSize: '0.74rem', color: 'var(--ink-muted)' }}>Last test score</div>
                  </div>
                  <div className="surface-card" style={{ padding: 10 }}>
                    <div className="mono" style={{ fontWeight: 700, color: 'var(--express-amber)' }}>1 topic</div>
                    <div style={{ fontSize: '0.74rem', color: 'var(--ink-muted)' }}>Needs rewatch</div>
                  </div>
                </div>
                <div className="surface-card" style={{ padding: '10px 12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                  <span className="small">
                    <strong>Revise next:</strong> Quadrant sign rules
                  </span>
                  <span className="mono small" style={{ color: 'var(--accent-primary)', fontWeight: 600 }}>
                    L03 · 02:32
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        <div className="coord-rule" />

        {/* 7. FAQ (<details>) */}
        <section aria-label="Frequently asked questions">
          <div className="eyebrow">Questions from parents &amp; students</div>
          <h2 className="section-title" style={{ marginTop: 4, marginBottom: 14 }}>
            Frequently asked questions
          </h2>

          <div className="faq-list">
            {FAQ_ITEMS.map((item) => (
              <details key={item.q} className="faq-item surface-card">
                <summary className="faq-summary">{item.q}</summary>
                <p className="small muted faq-answer">{item.a}</p>
              </details>
            ))}
          </div>
        </section>

        <PdfViewerDialog resource={sampleOpen ? sampleWorksheet : null} onClose={() => setSampleOpen(false)} />
      </div>
    </main>
  );
}

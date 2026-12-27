import {
  ArrowRight,
  Bell,
  BellRing,
  Calendar,
  Flame,
  Play,
  ShieldCheck,
  SlidersHorizontal,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { MathText } from '../components/MathText';
import { SubwaySpine, type PacingLens } from '../components/SubwaySpine';
import {
  CHAPTERS,
  COURSES,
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

          {/* Weak spots to fix (hidden until there is test data) */}
          {topWeakTopics.length > 0 && (
            <section aria-label="Weak spots to fix" style={{ marginBottom: 28 }}>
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
            </section>
          )}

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
     STATE A — New / Logged-Out Visitor Landing Page
     ========================================================================= */
  return (
    <main className="page">
      <div className="container">
        {/* 1. Focused Hero */}
        <section style={{ maxWidth: 680, paddingTop: 8, paddingBottom: 22 }}>
          <div className="eyebrow">
            <span>
              CBSE Class {activeGrade} Maths
            </span>
            <span>·</span>
            <span>Videos in Hinglish</span>
          </div>
          <h1 className="hero-display" style={{ marginTop: 8 }}>
            Understand the chapter. Fix the exact mistake.
          </h1>
          <p className="muted" style={{ margin: '12px 0 0', maxWidth: 560, fontSize: '1.04rem' }}>
            Learn in clear Hinglish, try a chapter test, and jump to the exact video moment for any wrong answer.
          </p>
          <div className="hero-actions" style={{ marginTop: 18 }}>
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
            <button type="button" className="btn btn-ghost" onClick={() => setOnboardingOpen(true)}>
              <SlidersHorizontal size={14} aria-hidden="true" />
              <span>{studyPlan ? `Class ${studyPlan.classGrade}` : 'Pick your class'}</span>
            </button>
          </div>

          {/* Compact Price & Trust Strip */}
          <div
            className="small"
            style={{
              marginTop: 18,
              paddingTop: 14,
              borderTop: '1px solid var(--border-hairline)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '8px 16px',
              color: 'var(--ink-muted)',
            }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <ShieldCheck size={14} color="var(--track-emerald)" aria-hidden="true" />
              <span>Videos free (plus free mind maps &amp; worksheets where published) · Optional ₹79 chapter tests · NCERT Ganita Manjari (2026)</span>
            </span>
            <Link to="/parents" style={{ color: 'var(--accent-primary)', fontWeight: 600 }}>
              For parents →
            </Link>
          </div>
        </section>

        {/* 2. Try It Now — 10-Second Interactive Sample Question */}
        <section id="try-it-now" aria-label="Try a live sample question" style={{ marginBottom: 28 }}>
          <div className="surface-card" style={{ padding: 20 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10, gap: 8, flexWrap: 'wrap' }}>
              <span className="eyebrow">Try a sample question</span>
              <span className="small muted">{demoQuestion.concept_tag}</span>
            </div>

            <p style={{ margin: '0 0 12px', fontWeight: 500 }}>
              <MathText text={demoQuestion.prompt} />
            </p>

            <div style={{ display: 'grid', gap: 8 }}>
              {demoQuestion.options.map((opt, idx) => {
                const chosen = demoSelected === idx;
                let borderColor = 'var(--border-hairline)';
                let bg = 'var(--bg-paper)';
                if (demoChecked && idx === demoQuestion.correct_index) {
                  borderColor = 'var(--track-emerald)';
                  bg = 'var(--track-emerald-soft)';
                } else if (demoChecked && chosen && !demoCorrect) {
                  borderColor = 'var(--danger)';
                  bg = 'var(--danger-soft)';
                } else if (chosen) {
                  borderColor = 'var(--ink-primary)';
                  bg = 'var(--bg-subtle)';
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
                className="btn btn-sm"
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
                  paddingTop: 12,
                  borderTop: '1px solid var(--border-hairline)',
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
                    <span>
                      Rewatch {formatDuration(demoQuestion.remediation_time_sec)} of{' '}
                      {getLessonBySlug(demoQuestion.remediation_lesson_slug)?.code ?? 'lesson'} →
                    </span>
                  </Link>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* 3. Explore by Class (Inline switcher — shows only 1 class at a time) */}
        <section>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 14, marginBottom: 14 }}>
            <h2 className="section-title">Class {activeGrade}</h2>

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
                    padding: 18,
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: 12,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                    <span style={{ fontWeight: 700, fontSize: '1.04rem' }}>{course.title}</span>
                    <span className={`pill ${course.status === 'active' ? 'pill-emerald' : ''}`}>
                      {course.status === 'active' ? 'Live now' : 'Coming soon'}
                    </span>
                  </div>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 10,
                      flexWrap: 'wrap',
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

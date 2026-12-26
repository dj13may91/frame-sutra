import { ArrowRight, BookOpen, CheckCircle2, FileText, FlaskConical, Play, ShieldCheck, SlidersHorizontal } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { DeskAvatar } from '../components/avatars/AvatarRegistry';
import { SubwaySpine, type PacingLens } from '../components/SubwaySpine';
import {
  CHAPTERS,
  COURSES,
  LESSONS,
  formatDuration,
  getLessonBySlug,
  getLessonsForChapter,
  pad2,
} from '../data/seed';
import { useStudy } from '../state/StudyContext';

export function HomePage() {
  const [lens, setLens] = useState<PacingLens>('learn');
  const { lastStudied, watchHistory, completedLessonIds, studyPlan, setOnboardingOpen } = useStudy();
  const [activeSubject, setActiveSubject] = useState<'Maths' | 'Science'>(
    studyPlan?.subjects[0] ?? 'Maths'
  );
  const [showAllClasses, setShowAllClasses] = useState(false);

  useEffect(() => {
    if (studyPlan?.subjects[0]) {
      setActiveSubject(studyPlan.subjects[0]);
      setShowAllClasses(false);
    }
  }, [studyPlan]);

  const activeGrade: 9 | 10 = studyPlan?.classGrade ?? 9;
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

  // Strictly filter out other classes once a class is chosen (unless user opts to show all)
  const visibleCourses =
    studyPlan && !showAllClasses
      ? COURSES.filter((c) => c.class_grade === studyPlan.classGrade)
      : COURSES;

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

  return (
    <main className="page">
      <div className="container">
        {/* Outcome-First Hero */}
        <section className="hero-grid">
          <div>
            <div className="eyebrow">
              <span>{studyPlan ? `${studyPlan.board} Class ${studyPlan.classGrade}` : 'CBSE Class 9–10'}</span>
              <span>·</span>
              <span>Videos in {studyPlan?.language ?? 'Hinglish'}</span>
            </div>
            <h1 className="hero-display">
              Class {activeGrade} {activeSubject}, chapter by chapter.
            </h1>
            <p className="muted" style={{ margin: '12px 0 0', maxWidth: 560, fontSize: '1.04rem' }}>
              Free animated videos, printable notes, and chapter tests that show you the exact second to rewatch when
              you get a question wrong.
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 20 }}>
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
                  <span>Start Chapter 1 free</span>
                </Link>
              ) : (
                <Link to="/classes" className="btn btn-primary">
                  <span>Explore live chapters</span>
                  <ArrowRight size={15} aria-hidden="true" />
                </Link>
              )}
              <Link to="/tests" className="btn">
                <span>See a sample test</span>
                <ArrowRight size={15} aria-hidden="true" />
              </Link>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => setOnboardingOpen(true)}
              >
                <SlidersHorizontal size={14} aria-hidden="true" />
                <span>
                  {studyPlan
                    ? `Class ${studyPlan.classGrade} · ${studyPlan.examMonth} (Edit)`
                    : 'Set your class & exam goal'}
                </span>
              </button>
            </div>
            <p className="small muted" style={{ margin: '14px 0 0' }}>
              {liveVideoCount} free videos live on <strong>@motionpadhai</strong> · Matched to NCERT 2025–26{' '}
              <em>Ganita Manjari</em>
            </p>
          </div>

          {/* Subject-aware Guide Card (swaps presenter when subject changes) */}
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
                  Each subject gets its own animated guide, lab diagrams, and team-checked NCERT notes. Class{' '}
                  {activeGrade} Science is up next after Maths.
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

        {/* OTT-style Continue Here rail (shown only when real watch history exists) */}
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
                  Pick up right where you stopped.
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

        {/* Active Class + Subject Chapter Path */}
        <section aria-label="Featured chapter path">
          {featuredChapter ? (
            <>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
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
                </div>

                <div className="segmented" role="group" aria-label="Study mode">
                  <button
                    type="button"
                    aria-pressed={lens === 'learn'}
                    onClick={() => setLens('learn')}
                  >
                    Learn
                  </button>
                  <button
                    type="button"
                    aria-pressed={lens === 'revise'}
                    onClick={() => setLens('revise')}
                  >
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
                  Chapters for Class {activeGrade} {activeSubject} are coming soon
                </h2>
                <p className="small muted" style={{ margin: '6px 0 0', maxWidth: 560 }}>
                  Class 9 Maths is live today. You can switch to Maths or edit your study plan anytime.
                </p>
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {activeSubject !== 'Maths' && (
                  <button type="button" className="btn btn-sm btn-primary" onClick={() => setActiveSubject('Maths')}>
                    View Maths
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

        {/* Subjects for Selected Class (hides other classes when plan is set) */}
        <section>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap', gap: 10, marginBottom: 16 }}>
            <div>
              <div className="eyebrow">
                {studyPlan && !showAllClasses ? `Class ${studyPlan.classGrade} subjects` : 'Choose your class'}
              </div>
              <h2 className="section-title" style={{ marginTop: 4 }}>
                {studyPlan && !showAllClasses
                  ? `Your Class ${studyPlan.classGrade} subjects`
                  : 'Class 9 & 10 subjects'}
              </h2>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
              {studyPlan && (
                <button
                  type="button"
                  className="btn btn-sm btn-ghost"
                  onClick={() => setShowAllClasses((s) => !s)}
                >
                  {showAllClasses ? `Show Class ${studyPlan.classGrade} only` : 'Show all classes'}
                </button>
              )}
              <Link to="/classes" className="small" style={{ color: 'var(--accent-primary)', fontWeight: 600 }}>
                View all chapters →
              </Link>
            </div>
          </div>

          <div className="grid-2">
            {visibleCourses.map((course) => {
              const isPlanMatch =
                studyPlan &&
                course.class_grade === studyPlan.classGrade &&
                studyPlan.subjects.includes(course.subject);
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
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                    <span className="small muted" style={{ fontWeight: 600 }}>
                      Class {course.class_grade} · {course.subject}
                    </span>
                    <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                      {isPlanMatch && (
                        <span className="pill pill-accent" style={{ fontSize: '0.76rem' }}>
                          Your plan
                        </span>
                      )}
                      <span
                        className={`pill ${course.status === 'active' ? 'pill-emerald' : ''}`}
                        style={{ fontSize: '0.78rem' }}
                      >
                        {course.status === 'active' ? 'Live now' : 'Coming soon'}
                      </span>
                    </div>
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
                      paddingTop: 12,
                      borderTop: '1px solid var(--border-hairline)',
                      fontSize: '0.86rem',
                    }}
                  >
                    <span className="muted">{course.board_edition}</span>
                    <span style={{ fontWeight: 600, color: 'var(--accent-primary)' }}>
                      Open →
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        <div className="coord-rule" />

        {/* 3-Step How It Works Strip */}
        <section>
          <div className="eyebrow" style={{ marginBottom: 12 }}>How Frame Sutra works</div>
          <div className="grid-3">
            <div className="surface-paper" style={{ padding: 20 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
                <span className="pill pill-accent mono">01</span>
                <BookOpen size={16} color="var(--accent-primary)" aria-hidden="true" />
              </div>
              <h3 style={{ margin: 0, fontSize: '1rem' }}>Watch free lessons</h3>
              <p className="small muted" style={{ margin: '6px 0 0' }}>
                Every concept video (L01–L05), one-shot revision (L06), and NCERT practice video is free with exact
                timestamps.
              </p>
            </div>

            <div className="surface-paper" style={{ padding: 20 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
                <span className="pill pill-emerald mono">02</span>
                <FileText size={16} color="var(--track-emerald)" aria-hidden="true" />
              </div>
              <h3 style={{ margin: 0, fontSize: '1rem' }}>Download free notes</h3>
              <p className="small muted" style={{ margin: '6px 0 0' }}>
                Open or download the printable Mind Map, Worksheet, and Chapter Test PDF directly—no sign-up wall.
              </p>
            </div>

            <div className="surface-paper" style={{ padding: 20 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
                <span className="pill pill-amber mono">03</span>
                <CheckCircle2 size={16} color="var(--express-amber)" aria-hidden="true" />
              </div>
              <h3 style={{ margin: 0, fontSize: '1rem' }}>Practise &amp; fix weak spots</h3>
              <p className="small muted" style={{ margin: '6px 0 0' }}>
                Try a free sample question first. Optional ₹79 chapter test packs score your answers and link every
                mistake to the exact second in the video.
              </p>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}

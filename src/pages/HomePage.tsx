import {
  ArrowRight,
  Bell,
  BellRing,
  Calendar,
  Check,
  Flame,
  Play,
  Search,
  SlidersHorizontal,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CoordinatePlotPreview } from '../components/CoordinatePlotPreview';
import { MathText } from '../components/MathText';
import { PriceTag, TEST_PACK_LIST_PRICE_INR } from '../components/PriceTag';
import {
  CHAPTERS,
  COURSES,
  LESSONS,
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

interface HomePageProps {
  onOpenJump?: () => void;
}

export function HomePage({ onOpenJump }: HomePageProps) {
  const {
    user,
    lastStudied,
    watchHistory,
    completedLessonIds,
    studyPlan,
    setOnboardingOpen,
    streakDays,
    graceDaysLeft,
    weakTopics,
    attempts,
    notifyChapterIds,
    toggleNotifyChapter,
  } = useStudy();

  const [browseGrade, setBrowseGrade] = useState<9 | 10>(studyPlan?.classGrade ?? 9);

  // Live 10-second Quick Concept Check state
  const demoQuestion = TEST_PACKS[0].specimen_question;
  const [demoSelected, setDemoSelected] = useState<number | null>(null);
  const [demoChecked, setDemoChecked] = useState(false);
  const demoCorrect = demoSelected === demoQuestion.correct_index;

  useEffect(() => {
    if (studyPlan) {
      setBrowseGrade(studyPlan.classGrade);
    }
  }, [studyPlan]);

  const activeGrade: 9 | 10 = studyPlan?.classGrade ?? browseGrade;
  const mathsCourse = COURSES.find((c) => c.class_grade === activeGrade && c.subject === 'Maths');
  const gradeChapters = mathsCourse
    ? CHAPTERS.filter((ch) => ch.course_id === mathsCourse.id)
    : [];
  const publishedChapters = gradeChapters.filter((ch) => ch.is_published);
  const comingSoonChapters = gradeChapters.filter((ch) => !ch.is_published);
  const totalLiveLessons = LESSONS.filter((l) => Boolean(l.youtube_video_id)).length;

  const firstPublishedChapter = publishedChapters[0] ?? CHAPTERS[0];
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

  const activeContinue = continueItems[0] ?? null;
  const isReturning = Boolean(user || activeContinue);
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

  const activeContinueChapterProgress = activeContinue?.chapter
    ? computeChapterProgress(activeContinue.chapter.id, completedLessonIds, attempts)
    : null;
  const activeContinueChapterPct =
    activeContinueChapterProgress && activeContinueChapterProgress.totalLiveCount > 0
      ? Math.round(
          (activeContinueChapterProgress.watchedCount / activeContinueChapterProgress.totalLiveCount) * 100
        )
      : 0;

  return (
    <main className="page">
      <div className="container" style={{ display: 'grid', gap: 22 }}>
        {/* 1. 2-Column Gemini Bento Hero */}
        <section className="fs-hero-grid" aria-label="Introduction and study resume">
          {/* Left Hero Card */}
          <div className="surface-card fs-hero-card">
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <span className="pill pill-accent">CBSE · NCERT Ganita Manjari Pt I · Hinglish</span>
                {isReturning && streakDays > 0 && (
                  <span className="pill pill-amber">
                    <Flame size={12} aria-hidden="true" />
                    <span>
                      {streakDays}-day learning streak · {graceDaysLeft} rest days left
                    </span>
                  </span>
                )}
              </div>

              <h1 className="hero-display" style={{ marginTop: 14 }}>
                {firstName
                  ? `Welcome back, ${firstName}.`
                  : 'Visual Maths & Science, Zero Ratta.'}
              </h1>

              <p className="muted" style={{ margin: '12px 0 0', maxWidth: '54ch', fontSize: '1rem' }}>
                Animated, step-by-step Hinglish lessons on YouTube paired with free chapter PDFs and
                human-verified accuracy against the latest NCERT edition.
              </p>

              <div className="hero-actions" style={{ marginTop: 20 }}>
                {activeContinue ? (
                  <Link
                    to={`/watch/${activeContinue.entry.lesson_slug}?t=${Math.floor(activeContinue.entry.time_sec)}`}
                    className="btn btn-primary"
                  >
                    <Play size={15} aria-hidden="true" />
                    <span>
                      Resume {activeContinue.lesson.code} · {formatDuration(activeContinue.entry.time_sec)}
                    </span>
                  </Link>
                ) : (
                  <Link to={`/chapter/${firstPublishedChapter.slug}`} className="btn btn-primary">
                    <span>Start Class 9 Ch 1 Free</span>
                    <ArrowRight size={15} aria-hidden="true" />
                  </Link>
                )}

                <Link to="/classes" className="btn">
                  <span>Browse Chapters</span>
                </Link>

                {isReturning && (
                  <button
                    type="button"
                    className="btn btn-ghost"
                    onClick={() => setOnboardingOpen(true)}
                  >
                    <SlidersHorizontal size={14} aria-hidden="true" />
                    <span>Class {activeGrade}</span>
                  </button>
                )}
              </div>
            </div>

            {onOpenJump && (
              <button
                type="button"
                className="fs-hero-search"
                onClick={onOpenJump}
                aria-label="Search lessons, topics, and PDFs"
              >
                <Search size={15} aria-hidden="true" />
                <span style={{ flex: 1 }}>Try: slope, Brahmagupta, L04, one-shot…</span>
                <kbd
                  className="mono header-jump-kbd"
                  style={{
                    fontSize: '0.72rem',
                    padding: '2px 6px',
                    borderRadius: 5,
                    background: 'var(--bg-subtle)',
                    border: '1px solid var(--border-hairline)',
                  }}
                >
                  ⌘K
                </kbd>
              </button>
            )}
          </div>

          {/* Right Hero Card — Continue Learning or Live Interactive Preview */}
          <div className="surface-card fs-hero-card">
            <div style={{ display: 'grid', gap: 12 }}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 8,
                  flexWrap: 'wrap',
                }}
              >
                <span className="pill pill-accent">
                  {activeContinue ? 'Continue Learning' : 'Chapter 1 Preview'}
                </span>
                {activeContinue && activeContinueChapterProgress ? (
                  <span className="mono small" style={{ fontWeight: 600, color: 'var(--track-emerald)' }}>
                    {activeContinueChapterProgress.watchedCount}/{activeContinueChapterProgress.totalLiveCount} Done ·{' '}
                    {activeContinueChapterPct}%
                  </span>
                ) : (
                  <span className="mono small muted">{totalLiveLessons} live lessons</span>
                )}
              </div>

              <div>
                <h2 className="section-title" style={{ fontSize: '1.08rem' }}>
                  {activeContinue
                    ? `Ch ${activeContinue.chapter?.number ?? 1} · ${activeContinue.lesson.code}: ${activeContinue.lesson.title}`
                    : 'Ch 1 · L04: Distance Formula'}
                </h2>
                <div className="mono small muted" style={{ marginTop: 3 }}>
                  {activeContinue
                    ? `Paused at ${formatDuration(activeContinue.entry.time_sec)} · ${formatDuration(activeContinue.lesson.duration_sec)} total`
                    : 'Coordinate Geometry · Visual proof with Δx and Δy'}
                </div>
              </div>

              {activeContinue && (
                <div className="fs-progress-track" aria-label="Chapter watch progress">
                  <div
                    className="fs-progress-fill"
                    style={{ width: `${activeContinueChapterPct}%` }}
                  />
                </div>
              )}

              <CoordinatePlotPreview />
            </div>

            <div>
              {activeContinue ? (
                <Link
                  to={`/watch/${activeContinue.entry.lesson_slug}?t=${Math.floor(activeContinue.entry.time_sec)}`}
                  className="btn"
                  style={{ width: '100%' }}
                >
                  <span>Resume {activeContinue.lesson.code}</span>
                  <ArrowRight size={15} aria-hidden="true" />
                </Link>
              ) : (
                <Link
                  to={`/chapter/${firstPublishedChapter.slug}`}
                  className="btn"
                  style={{ width: '100%' }}
                >
                  <span>Open Chapter 1 Hub</span>
                  <ArrowRight size={15} aria-hidden="true" />
                </Link>
              )}
            </div>
          </div>
        </section>

        {/* Returning Student Compact Study Strip (only when returning & has plan/weak spots) */}
        {isReturning && (todayPlan.length > 0 || topWeakTopics.length > 0) && (
          <section className="grid-2" aria-label="Today's study focus">
            <div className="surface-card" style={{ padding: 20, display: 'grid', gap: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <h2 className="section-title" style={{ fontSize: '1.02rem' }}>Today&apos;s plan</h2>
                {countdown && (
                  <span className="pill">
                    <Calendar size={12} aria-hidden="true" />
                    <span>{countdown.label}</span>
                  </span>
                )}
              </div>
              <div style={{ display: 'grid', gap: 8 }}>
                {todayPlan.slice(0, 3).map((item) => (
                  <Link
                    key={item.id}
                    to={item.to}
                    className="surface-paper"
                    style={{
                      padding: '10px 12px',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 10,
                    }}
                  >
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{item.title}</div>
                      <div className="small muted">{item.subtitle}</div>
                    </div>
                    <ArrowRight size={14} aria-hidden="true" style={{ flexShrink: 0 }} />
                  </Link>
                ))}
              </div>
            </div>

            {topWeakTopics.length > 0 && (
              <div className="surface-card" style={{ padding: 20, display: 'grid', gap: 12 }}>
                <h2 className="section-title" style={{ fontSize: '1.02rem' }}>Weak spots to fix</h2>
                <div style={{ display: 'grid', gap: 8 }}>
                  {topWeakTopics.map((wt) => (
                    <Link
                      key={wt.id}
                      to={`/watch/${wt.lesson_slug}?t=${wt.time_sec}`}
                      className="surface-paper"
                      style={{
                        padding: '10px 12px',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 10,
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{wt.concept_tag}</div>
                        <div className="mono small muted">
                          Rewatch {wt.lesson_code} · {formatDuration(wt.time_sec)}
                        </div>
                      </div>
                      <span className="pill pill-amber">Fix</span>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </section>
        )}

        {/* 2. 3-Column Feature Strip */}
        <section className="fs-feature-strip" aria-label="How Frame Sutra works">
          <div className="surface-card fs-feature-card">
            <span className="mono small" style={{ color: 'var(--accent-primary)', fontWeight: 700 }}>
              01 · WATCH FREE
            </span>
            <h2 className="section-title" style={{ fontSize: '1.02rem' }}>Short Animated Lessons</h2>
            <p className="small muted" style={{ margin: 0 }}>
              Focused YouTube lessons in Hinglish with crisp diagrams and a quick One-Shot revision branch.
            </p>
          </div>

          <div className="surface-card fs-feature-card">
            <span className="mono small" style={{ color: 'var(--track-emerald)', fontWeight: 700 }}>
              02 · PRACTICE FREE
            </span>
            <h2 className="section-title" style={{ fontSize: '1.02rem' }}>Free Study Kit PDFs</h2>
            <p className="small muted" style={{ margin: 0 }}>
              Mind map, graded practice worksheet, and printable revision sheets — no signup required.
            </p>
          </div>

          <div className="surface-card fs-feature-card">
            <span className="mono small" style={{ color: 'var(--express-amber)', fontWeight: 700 }}>
              03 · OPTIONAL PACK
            </span>
            <h2 className="section-title" style={{ fontSize: '1.02rem' }}>
              Chapter Test Pack
            </h2>
            <div style={{ marginTop: 2 }}>
              <PriceTag priceInr={TEST_PACK_LIST_PRICE_INR} variant="inline" />
            </div>
            <p className="small muted" style={{ margin: 0 }}>
              Auto-scored interactive questions, worked solution PDF, and exact timestamp links for mistakes.
            </p>
          </div>
        </section>

        {/* 3. Explore Chapters Catalog Grid */}
        <section style={{ display: 'grid', gap: 14 }} aria-label="Chapter catalog">
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 12,
            }}
          >
            <div>
              <h2 className="section-title" style={{ fontSize: '1.3rem' }}>
                Explore Class {activeGrade} Maths Chapters
              </h2>
              <p className="small muted" style={{ margin: '2px 0 0' }}>
                {publishedChapters.length} Live Chapters · {totalLiveLessons} Live Lessons · Class 10 live next
              </p>
            </div>

            <div className="segmented" role="group" aria-label="Choose class">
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
          </div>

          <div className="fs-catalog-grid">
            {publishedChapters.map((ch) => {
              const chLessons = getLessonsForChapter(ch.id);
              const chProg = computeChapterProgress(ch.id, completedLessonIds, attempts);
              const pct =
                chProg.totalLiveCount > 0
                  ? Math.round((chProg.watchedCount / chProg.totalLiveCount) * 100)
                  : 0;
              return (
                <Link
                  key={ch.id}
                  to={`/chapter/${ch.slug}`}
                  className="surface-card"
                  style={{
                    padding: 20,
                    display: 'grid',
                    gap: 12,
                    alignContent: 'space-between',
                  }}
                >
                  <div style={{ display: 'grid', gap: 6 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                      <span className="mono small" style={{ color: 'var(--accent-primary)', fontWeight: 700 }}>
                        Ch {pad2(ch.number)} · {chLessons.length} Lessons
                      </span>
                      <span className="mono small muted">
                        {chProg.watchedCount}/{chProg.totalLiveCount}
                      </span>
                    </div>
                    <h3 className="section-title" style={{ fontSize: '1.12rem' }}>{ch.title}</h3>
                    <p className="small muted" style={{ margin: 0 }}>{ch.summary}</p>
                  </div>

                  <div style={{ display: 'grid', gap: 10 }}>
                    <div className="fs-progress-track">
                      <div className="fs-progress-fill" style={{ width: `${pct}%` }} />
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span className="pill pill-emerald">Live</span>
                      <span style={{ fontWeight: 600, fontSize: '0.88rem', color: 'var(--accent-primary)', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                        Open Chapter <ArrowRight size={14} aria-hidden="true" />
                      </span>
                    </div>
                  </div>
                </Link>
              );
            })}

            {/* Coming Soon Card */}
            <div
              className="surface-paper"
              style={{
                padding: 20,
                display: 'grid',
                gap: 12,
                alignContent: 'space-between',
              }}
            >
              <div style={{ display: 'grid', gap: 6 }}>
                <span className="pill">Coming Soon</span>
                <h3 className="section-title" style={{ fontSize: '1.08rem' }}>
                  {activeGrade === 9
                    ? 'More Class 9 Maths, Class 10 Maths & Science'
                    : 'Class 10 Maths & Science'}
                </h3>
                <p className="small muted" style={{ margin: 0 }}>
                  {comingSoonChapters.length > 0
                    ? `Next up: ${comingSoonChapters.slice(0, 2).map((c) => `Ch ${pad2(c.number)} ${c.title}`).join(' · ')}.`
                    : 'Board-aligned Class 10 chapters are currently in production.'}
                </p>
              </div>

              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {comingSoonChapters.slice(0, 1).map((ch) => {
                  const notified = notifyChapterIds.includes(ch.id);
                  return (
                    <button
                      key={ch.id}
                      type="button"
                      className="btn btn-sm"
                      onClick={() => toggleNotifyChapter(ch.id)}
                    >
                      {notified ? <BellRing size={14} aria-hidden="true" /> : <Bell size={14} aria-hidden="true" />}
                      <span>{notified ? 'Notifying you' : 'Notify Me'}</span>
                    </button>
                  );
                })}
                <Link to="/classes" className="btn btn-sm btn-ghost">
                  View all chapters
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* 4. Quick Concept Check (10-second interactive proof) */}
        <section className="surface-card" style={{ padding: 24, display: 'grid', gap: 14 }} aria-label="Quick Concept Check">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
            <div>
              <span className="pill pill-amber">Quick Concept Check · 1 min</span>
              <h2 className="section-title" style={{ marginTop: 8 }}>
                Wrong answer? We link you to the exact second to rewatch.
              </h2>
            </div>
            <span className="small muted">{demoQuestion.concept_tag}</span>
          </div>

          <p style={{ margin: 0, fontWeight: 500, fontSize: '0.98rem' }}>
            <MathText text={demoQuestion.prompt} />
          </p>

          <div className="grid-2" style={{ gap: 8 }}>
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
                    padding: '10px 12px',
                    borderRadius: 'var(--radius-sm)',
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

          <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn"
              disabled={demoSelected === null}
              onClick={() => setDemoChecked(true)}
            >
              Check answer
            </button>
            {demoChecked && (
              <div className="small" style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <span style={{ fontWeight: 600, color: demoCorrect ? 'var(--track-emerald)' : 'var(--danger)' }}>
                  {demoCorrect ? '✓ Spot on.' : '✕ Not quite — rewatch the exact moment:'}
                </span>
                <Link
                  to={`/watch/${demoQuestion.remediation_lesson_slug}?t=${demoQuestion.remediation_time_sec}`}
                  className="pill pill-accent mono"
                >
                  Rewatch {formatDuration(demoQuestion.remediation_time_sec)} →
                </Link>
              </div>
            )}
          </div>
        </section>

        {/* 5. Free Forever vs. Optional Test Pack */}
        <section style={{ display: 'grid', gap: 14 }} aria-label="Free vs Optional Test Pack">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
            <h2 className="section-title" style={{ fontSize: '1.25rem' }}>
              Free Forever vs. Optional Test Pack
            </h2>
            <Link to="/parents" className="btn btn-sm btn-ghost">
              For parents &amp; FAQ <ArrowRight size={13} aria-hidden="true" />
            </Link>
          </div>

          <div className="fs-compare-grid">
            <div className="surface-card" style={{ padding: 22, display: 'grid', gap: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h3 className="section-title">Free Forever</h3>
                <span className="pill pill-emerald mono" style={{ fontWeight: 700 }}>₹0</span>
              </div>
              <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: 8 }} className="small">
                {[
                  `All animated YouTube lessons across published chapters (${totalLiveLessons} live lessons)`,
                  'One-Shot revision videos & NCERT practice walkthroughs',
                  'Free Study Kit PDFs per chapter (mind map & practice worksheet)',
                  'Quick Concept Check & personal progress tracking',
                ].map((line) => (
                  <li key={line} style={{ display: 'flex', alignItems: 'flex-start', gap: 8 }}>
                    <Check size={15} color="var(--track-emerald)" style={{ marginTop: 3, flexShrink: 0 }} aria-hidden="true" />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="surface-paper" style={{ padding: 22, display: 'grid', gap: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                <h3 className="section-title">Optional Chapter Test Pack</h3>
                <PriceTag priceInr={TEST_PACK_LIST_PRICE_INR} variant="badge" />
              </div>
              <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: 8 }} className="small">
                {[
                  'Auto-scored interactive chapter test with instant step key',
                  'Worked solution PDF for every problem',
                  'Wrong-answer timestamp links directly back to the video',
                  'No auto-renewal · No countdown timers · No forced add-ons',
                ].map((line) => (
                  <li key={line} style={{ display: 'flex', alignItems: 'flex-start', gap: 8 }}>
                    <Check size={15} color="var(--accent-primary)" style={{ marginTop: 3, flexShrink: 0 }} aria-hidden="true" />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}

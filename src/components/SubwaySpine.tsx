import { BookOpen, Check, Clock, FileText, Play, Zap } from 'lucide-react';
import { Link } from 'react-router-dom';
import { formatDuration } from '../data/seed';
import { useStudy } from '../state/StudyContext';
import type { Lesson } from '../types/schema';

export type PacingLens = 'learn' | 'revise';

interface SubwaySpineProps {
  lessons: Lesson[];
  lens: PacingLens;
  compact?: boolean;
}

function getChapterPathTitle(chapterId?: string): string {
  if (chapterId === 'ch-01') return 'Chapter 1 · Coordinate Geometry Syllabus';
  if (chapterId === 'ch-02') return 'Chapter 2 · Linear Polynomials Syllabus';
  if (chapterId === 'ch-03') return 'Chapter 3 · The World of Numbers Syllabus';
  return 'Chapter Lesson Syllabus';
}

export function SubwaySpine({ lessons, lens }: SubwaySpineProps) {
  const { completedLessonIds, lastStudied } = useStudy();

  const coreLessons = lessons.filter((l) => l.kind !== 'revision');
  const oneShotLesson = lessons.find((l) => l.kind === 'revision');

  const clearedCoreCount = coreLessons.filter((s) => completedLessonIds.includes(s.id)).length;
  const totalCleared =
    clearedCoreCount + (oneShotLesson && completedLessonIds.includes(oneShotLesson.id) ? 1 : 0);
  const progressPct = lessons.length ? Math.round((totalCleared / lessons.length) * 100) : 0;

  const pathTitle = getChapterPathTitle(lessons[0]?.chapter_id);

  const oneShotCard = oneShotLesson ? (
    <Link
      to={oneShotLesson.youtube_video_id ? `/watch/${oneShotLesson.slug}?autoplay=1` : '#'}
      onClick={(e) => {
        if (!oneShotLesson.youtube_video_id) e.preventDefault();
      }}
      className="express-branch express-branch-link"
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: 14,
        padding: '16px 20px',
        borderRadius: 'var(--radius-md)',
        border: '1px solid color-mix(in srgb, var(--express-purple) 34%, var(--border-hairline))',
        background: 'color-mix(in srgb, var(--express-purple-soft) 55%, var(--bg-card))',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 14, flex: '1 1 280px', minWidth: 0 }}>
        <span
          style={{
            width: 40,
            height: 40,
            borderRadius: 12,
            background: 'var(--express-purple-soft)',
            color: 'var(--express-purple)',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
          }}
        >
          <Zap size={18} aria-hidden="true" />
        </span>
        <div style={{ minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <span className="pill pill-purple mono" style={{ fontSize: '0.72rem' }}>
              ONE-SHOT EXPRESS · {oneShotLesson.code}
            </span>
            <span className="mono small muted" style={{ fontSize: '0.78rem' }}>
              {formatDuration(oneShotLesson.duration_sec)}
              {oneShotLesson.chapters_json.length > 0
                ? ` · ${oneShotLesson.chapters_json.length} timestamps`
                : ''}
            </span>
          </div>
          <div style={{ fontWeight: 700, fontSize: '1rem', marginTop: 4, color: 'var(--ink-primary)' }}>
            {oneShotLesson.title}
          </div>
          <div className="small muted" style={{ marginTop: 2 }}>
            Complete chapter revision in a single fast pass — ideal before unit tests &amp; exams.
          </div>
        </div>
      </div>

      <span className="btn btn-sm btn-primary" style={{ pointerEvents: 'none', flexShrink: 0 }}>
        <Play size={13} aria-hidden="true" />
        <span>Watch One-Shot</span>
      </span>
    </Link>
  ) : null;

  return (
    <div className="surface-card" style={{ padding: '20px 22px', display: 'grid', gap: 18 }}>
      {/* Header Progress Strip */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 12,
          paddingBottom: 14,
          borderBottom: '1px solid var(--border-hairline)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <BookOpen size={16} color="var(--accent-primary)" aria-hidden="true" />
          <span style={{ fontWeight: 700, fontSize: '1rem', color: 'var(--ink-primary)' }}>
            {pathTitle}
          </span>
          <span className="small muted">· Quick ~10-min single-topic lessons</span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span className="mono small" style={{ color: 'var(--ink-muted)', fontWeight: 600 }}>
            {totalCleared}/{lessons.length} done ({progressPct}%)
          </span>
          <div
            style={{
              width: 96,
              height: 6,
              borderRadius: 999,
              background: 'var(--bg-subtle)',
              overflow: 'hidden',
            }}
            aria-hidden="true"
          >
            <div
              style={{
                width: `${progressPct}%`,
                height: '100%',
                background: 'var(--track-emerald)',
                borderRadius: 999,
              }}
            />
          </div>
        </div>
      </div>

      {/* In Quick Revise mode, surface One-Shot Express right at the top */}
      {lens === 'revise' && oneShotCard}

      {/* Full-Width Vertical Scannable Lesson Syllabus (Zero Squished Columns, Zero Dead Space) */}
      <div role="list" aria-label="Chapter lessons" style={{ display: 'grid', gap: 8 }}>
        {coreLessons.map((lesson) => {
          const done = completedLessonIds.includes(lesson.id);
          const isCurrent = lastStudied?.lesson_slug === lesson.slug;
          const isUpcoming = !lesson.youtube_video_id;
          const isShort = lesson.kind === 'short';
          const kindLabel =
            lesson.kind === 'practice'
              ? 'Practice & NCERT Solutions'
              : lesson.kind === 'short'
                ? 'Quick Study Kit Guide'
                : 'Concept Lesson';

          return (
            <Link
              key={lesson.id}
              role="listitem"
              to={isUpcoming ? '#' : `/watch/${lesson.slug}?autoplay=1`}
              onClick={(e) => {
                if (isUpcoming) e.preventDefault();
              }}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 14,
                padding: '13px 16px',
                borderRadius: 'var(--radius-sm)',
                border: isCurrent
                  ? '1.5px solid var(--accent-primary)'
                  : '1px solid var(--border-hairline)',
                background: isCurrent
                  ? 'color-mix(in srgb, var(--accent-primary-soft) 45%, var(--bg-card))'
                  : 'var(--bg-paper)',
                textDecoration: 'none',
                color: 'inherit',
                opacity: isUpcoming ? 0.62 : 1,
                cursor: isUpcoming ? 'default' : 'pointer',
                transition: 'border-color 140ms ease, background-color 140ms ease, transform 140ms ease',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 14, minWidth: 0, flex: 1 }}>
                <span
                  className="mono"
                  style={{
                    minWidth: 42,
                    height: 36,
                    padding: '0 8px',
                    borderRadius: 10,
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    flexShrink: 0,
                    background: done
                      ? 'var(--track-emerald-soft)'
                      : isCurrent
                        ? 'var(--accent-fill)'
                        : 'var(--bg-subtle)',
                    color: done
                      ? 'var(--track-emerald)'
                      : isCurrent
                        ? 'var(--on-accent)'
                        : 'var(--ink-secondary)',
                  }}
                >
                  {done ? <Check size={16} strokeWidth={2.6} /> : isShort ? <FileText size={15} /> : lesson.code}
                </span>

                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <span style={{ fontWeight: 700, fontSize: '0.96rem', color: 'var(--ink-primary)' }}>
                      {lesson.title}
                    </span>
                    {isCurrent && (
                      <span className="pill pill-accent mono" style={{ fontSize: '0.68rem' }}>
                        Resume
                      </span>
                    )}
                  </div>
                  <div
                    className="small muted"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 10,
                      flexWrap: 'wrap',
                      marginTop: 3,
                      fontSize: '0.8rem',
                    }}
                  >
                    <span>{kindLabel}</span>
                    {!isUpcoming && (
                      <span className="mono" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                        <Clock size={12} aria-hidden="true" />
                        <span>{formatDuration(lesson.duration_sec)}</span>
                      </span>
                    )}
                    {lesson.chapters_json.length > 0 && (
                      <span className="mono">{lesson.chapters_json.length} clickable timestamps</span>
                    )}
                  </div>
                </div>
              </div>

              <span
                className={`btn btn-sm ${isUpcoming ? 'btn-ghost' : isCurrent ? 'btn-primary' : ''}`}
                style={{ flexShrink: 0, pointerEvents: 'none' }}
              >
                {isUpcoming ? (
                  <span>Soon</span>
                ) : (
                  <>
                    <Play size={13} aria-hidden="true" />
                    <span>{done ? 'Rewatch' : isCurrent ? 'Resume' : 'Play'}</span>
                  </>
                )}
              </span>
            </Link>
          );
        })}
      </div>

      {/* In Learn mode, place One-Shot Express right below the core syllabus */}
      {lens === 'learn' && oneShotCard}
    </div>
  );
}

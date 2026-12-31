import { BookOpen, Check, ChevronRight, FileText, Play, Zap } from 'lucide-react';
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
  if (chapterId === 'ch-01') return 'Chapter 1 path · Coordinates';
  if (chapterId === 'ch-02') return 'Chapter 2 path · Linear polynomials';
  return 'Chapter path';
}

export function SubwaySpine({ lessons, lens, compact = false }: SubwaySpineProps) {
  const { completedLessonIds, lastStudied } = useStudy();

  // Core lessons: L01-L05, L07 (Practice), L08 (Free PDFs)
  // One-shot revision branch: L06
  const coreLessons = lessons.filter((l) => l.kind !== 'revision');
  const oneShotLesson = lessons.find((l) => l.kind === 'revision');

  const clearedCoreCount = coreLessons.filter((s) => completedLessonIds.includes(s.id)).length;
  const totalCleared =
    clearedCoreCount + (oneShotLesson && completedLessonIds.includes(oneShotLesson.id) ? 1 : 0);

  const coreProgressRatio =
    coreLessons.length > 1
      ? Math.min(1, clearedCoreCount / coreLessons.length)
      : coreLessons.length === 1 && clearedCoreCount === 1
      ? 1
      : 0;

  const pathTitle = getChapterPathTitle(lessons[0]?.chapter_id);

  const isHighlighted = (l: Lesson) => {
    if (lens === 'learn') {
      return l.kind === 'lesson' || l.kind === 'practice';
    }
    return l.kind === 'revision' || l.kind === 'short';
  };

  return (
    <div className="spine-shell">
      {/* Chapter path banner */}
      <div className="spine-transit-banner">
        <div className="spine-transit-banner-left">
          <span className="spine-line-badge">
            <BookOpen size={14} aria-hidden="true" />
            <span>{pathTitle}</span>
          </span>
          <span className="pill pill-accent mono" style={{ fontSize: '0.72rem' }}>
            {lens === 'learn' ? 'Learn: L01–L05 → L07' : 'Revise: L06 → L08 → Test'}
          </span>
        </div>
        <div className="spine-transit-banner-right mono">
          <span>
            {totalCleared}/{lessons.length} lessons done
          </span>
          <span className="spine-banner-meter" aria-hidden="true">
            <span
              className="spine-banner-meter-fill"
              style={{ width: `${lessons.length ? Math.round((totalCleared / lessons.length) * 100) : 0}%` }}
            />
          </span>
        </div>
      </div>

      {/* Main Lesson Path */}
      <div
        className="spine-desktop-rail"
        style={{
          ['--spine-cols' as string]: String(Math.max(1, Math.min(coreLessons.length, 7))),
          ['--rail-progress' as string]: String(coreProgressRatio),
        }}
      >
        <div className="spine-rail-track" aria-hidden="true">
          <div className="spine-rail-fill" />
        </div>

        {coreLessons.map((lesson, idx) => {
          const done = completedLessonIds.includes(lesson.id);
          const isCurrent = lastStudied?.lesson_slug === lesson.slug;
          const active = isHighlighted(lesson);
          const isTerminal = lesson.kind === 'short';
          const isUpcoming = !lesson.youtube_video_id;
          const hasNext = idx < coreLessons.length - 1;

          return (
            <Link
              key={lesson.id}
              to={isUpcoming ? '#' : `/watch/${lesson.slug}`}
              onClick={(e) => {
                if (isUpcoming) e.preventDefault();
              }}
              className={`spine-station ${active ? '' : 'dimmed'} ${isCurrent ? 'active-station' : ''}`.trim()}
              style={{
                ['--station-color' as string]: lesson.station_color_var,
                cursor: isUpcoming ? 'default' : 'pointer',
              }}
            >
              <div className="spine-station-node-row">
                <span
                  className={`station-node ${done ? 'completed' : ''} ${isTerminal ? 'terminal' : ''} ${isCurrent ? 'active-ring' : ''}`.trim()}
                >
                  {done ? <Check size={14} strokeWidth={2.8} /> : isTerminal ? <FileText size={14} /> : lesson.code}
                </span>

                {isCurrent && !compact && (
                  <span className="pill pill-accent mono" style={{ fontSize: '0.68rem', padding: '2px 6px' }}>
                    Next
                  </span>
                )}

                {hasNext && (
                  <ChevronRight
                    size={13}
                    aria-hidden="true"
                    className={`spine-connector-tick ${done ? 'cleared' : ''}`}
                  />
                )}
              </div>

              <div style={{ minWidth: 0, flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4, flexWrap: 'wrap' }}>
                  <span className="station-code-plaque mono">{lesson.code}</span>
                  <span className="mono" style={{ fontSize: '0.76rem', color: 'var(--ink-muted)' }}>
                    {isUpcoming ? 'Soon' : formatDuration(lesson.duration_sec)}
                  </span>
                </div>
                <div
                  style={{
                    fontSize: '0.9rem',
                    fontWeight: 600,
                    lineHeight: 1.32,
                    color: 'var(--ink-primary)',
                  }}
                >
                  {lesson.title}
                </div>
                {!compact && (
                  <div style={{ fontSize: '0.78rem', color: 'var(--ink-muted)', marginTop: 4 }}>
                    {lesson.kind === 'practice'
                      ? 'Practice lesson'
                      : lesson.kind === 'short'
                      ? 'Free PDFs'
                      : 'Core lesson'}
                  </div>
                )}
              </div>
            </Link>
          );
        })}
      </div>

      {/* One-Shot Revision Branch (L06) */}
      {oneShotLesson &&
        (oneShotLesson.youtube_video_id ? (
          <Link
            to={`/watch/${oneShotLesson.slug}?autoplay=1`}
            className="spine-express-branch express-branch-link"
            style={{
              opacity: lens === 'revise' ? 1 : 0.96,
              borderWidth: lens === 'revise' ? '1.5px' : '1px',
              borderStyle: 'dashed',
              borderColor: 'var(--express-purple)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
              <span
                className={`station-node ${completedLessonIds.includes(oneShotLesson.id) ? 'completed' : ''}`}
                style={{ ['--station-color' as string]: 'var(--express-purple)', flexShrink: 0 }}
              >
                {completedLessonIds.includes(oneShotLesson.id) ? (
                  <Check size={14} strokeWidth={2.8} />
                ) : (
                  <Zap size={14} color="var(--express-purple)" />
                )}
              </span>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <span className="pill pill-express mono" style={{ fontSize: '0.72rem' }}>
                    EXPRESS · {oneShotLesson.code}
                  </span>
                  <span className="mono" style={{ fontSize: '0.78rem', color: 'var(--ink-secondary)' }}>
                    {formatDuration(oneShotLesson.duration_sec)}
                  </span>
                </div>
                <div style={{ fontWeight: 600, fontSize: '0.96rem', marginTop: 4 }}>
                  {oneShotLesson.title}
                </div>
                <div style={{ fontSize: '0.84rem', color: 'var(--ink-secondary)' }}>
                  Covers L01–L05 in one pass for quick pre-exam revision.
                </div>
              </div>
            </div>

            <span className="btn btn-sm" style={{ pointerEvents: 'none', flexShrink: 0 }}>
              <Play size={13} aria-hidden="true" />
              <span>Watch one-shot</span>
            </span>
          </Link>
        ) : (
          <div
            className="spine-express-branch"
            style={{
              opacity: lens === 'revise' ? 1 : 0.92,
              borderWidth: lens === 'revise' ? '1.5px' : '1px',
              borderStyle: 'dashed',
              borderColor: 'var(--express-purple)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
              <span
                className="station-node"
                style={{ ['--station-color' as string]: 'var(--express-purple)', flexShrink: 0 }}
              >
                <Zap size={14} color="var(--express-purple)" />
              </span>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <span className="pill pill-express mono" style={{ fontSize: '0.72rem' }}>
                    EXPRESS · {oneShotLesson.code}
                  </span>
                  <span className="mono" style={{ fontSize: '0.78rem', color: 'var(--ink-secondary)' }}>
                    Coming soon
                  </span>
                </div>
                <div style={{ fontWeight: 600, fontSize: '0.96rem', marginTop: 4 }}>
                  {oneShotLesson.title}
                </div>
                <div style={{ fontSize: '0.84rem', color: 'var(--ink-secondary)' }}>
                  Covers L01–L05 in one pass for quick pre-exam revision.
                </div>
              </div>
            </div>

            <span className="pill" style={{ fontSize: '0.78rem' }}>
              Publishing soon
            </span>
          </div>
        ))}
    </div>
  );
}

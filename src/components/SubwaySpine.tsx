import { Check, FileText, Play, Zap } from 'lucide-react';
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

export function SubwaySpine({ lessons, lens, compact = false }: SubwaySpineProps) {
  const { completedLessonIds, lastStudied } = useStudy();

  // Core transit line: L01-L05, L07 (Practice), L08 (PDF terminal)
  // Express branch: L06 (One-Shot Revision)
  const coreStations = lessons.filter((l) => l.kind !== 'revision');
  const expressStation = lessons.find((l) => l.kind === 'revision');

  const isHighlighted = (l: Lesson) => {
    if (lens === 'learn') {
      return l.kind === 'lesson' || l.kind === 'practice';
    }
    // Revise lens emphasizes L06 Express + L08 PDF dock
    return l.kind === 'revision' || l.kind === 'short';
  };

  return (
    <div className="spine-shell">
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 12,
          marginBottom: 14,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <span className="eyebrow">Syllabus Spine · Transit Map</span>
          <span className="pill pill-accent mono" style={{ fontSize: '0.72rem' }}>
            {lens === 'learn' ? 'LEARN: L01–L05 → L07' : 'REVISE: L06 → L08 → TEST'}
          </span>
        </div>
        <div className="small muted mono">
          {coreStations.filter((s) => completedLessonIds.includes(s.id)).length +
            (expressStation && completedLessonIds.includes(expressStation.id) ? 1 : 0)}
          /{lessons.length} stations cleared
        </div>
      </div>

      {/* Main Transit Rail */}
      <div
        className="spine-desktop-rail"
        style={{
          gridTemplateColumns:
            coreStations.length > 0 ? `repeat(${Math.min(coreStations.length, 7)}, minmax(0, 1fr))` : undefined,
        }}
      >
        {coreStations.map((lesson) => {
          const done = completedLessonIds.includes(lesson.id);
          const isCurrent = lastStudied.lesson_slug === lesson.slug;
          const active = isHighlighted(lesson);
          const isTerminal = lesson.kind === 'short';
          const isUpcoming = !lesson.youtube_video_id;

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
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span
                  className={`station-node ${done ? 'completed' : ''} ${isTerminal ? 'terminal' : ''} ${isCurrent ? 'active-ring' : ''}`.trim()}
                >
                  {done ? <Check size={14} strokeWidth={2.8} /> : isTerminal ? <FileText size={14} /> : lesson.code}
                </span>
                {isCurrent && !compact && (
                  <span className="pill pill-accent mono" style={{ fontSize: '0.66rem', padding: '2px 6px' }}>
                    NEXT
                  </span>
                )}
              </div>

              <div style={{ minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 3 }}>
                  <span className="mono" style={{ fontSize: '0.72rem', fontWeight: 600, color: 'var(--ink-muted)' }}>
                    {lesson.code}
                  </span>
                  <span className="mono" style={{ fontSize: '0.7rem', color: 'var(--ink-muted)' }}>
                    {isUpcoming ? 'SOON' : formatDuration(lesson.duration_sec)}
                  </span>
                </div>
                <div
                  style={{
                    fontSize: '0.84rem',
                    fontWeight: 600,
                    lineHeight: 1.3,
                    color: 'var(--ink-primary)',
                  }}
                >
                  {lesson.title}
                </div>
                {!compact && (
                  <div style={{ fontSize: '0.74rem', color: 'var(--ink-muted)', marginTop: 4 }}>
                    {lesson.kind === 'practice'
                      ? 'Practice station'
                      : lesson.kind === 'short'
                      ? 'PDF terminal dock'
                      : 'Core station'}
                  </div>
                )}
              </div>
            </Link>
          );
        })}
      </div>

      {/* Express Branch (L06 One-Shot) */}
      {expressStation && (
        <div
          className="spine-express-branch"
          style={{
            opacity: lens === 'revise' ? 1 : 0.86,
            borderWidth: lens === 'revise' ? '1.5px' : '1px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
            <span
              className={`station-node ${completedLessonIds.includes(expressStation.id) ? 'completed' : ''}`}
              style={{ ['--station-color' as string]: 'var(--express-amber)', flexShrink: 0 }}
            >
              {completedLessonIds.includes(expressStation.id) ? (
                <Check size={14} strokeWidth={2.8} />
              ) : (
                <Zap size={14} color="var(--express-amber)" />
              )}
            </span>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <span className="mono" style={{ fontSize: '0.74rem', fontWeight: 700, color: 'var(--express-amber)' }}>
                  EXPRESS ROUTE · {expressStation.code}
                </span>
                <span className="mono" style={{ fontSize: '0.74rem', color: 'var(--ink-secondary)' }}>
                  {expressStation.youtube_video_id ? formatDuration(expressStation.duration_sec) : 'Scheduled'}
                </span>
              </div>
              <div style={{ fontWeight: 600, fontSize: '0.94rem', marginTop: 2 }}>
                {expressStation.title}
              </div>
              <div style={{ fontSize: '0.8rem', color: 'var(--ink-secondary)' }}>
                Bypasses L01–L05 for rapid pre-exam review.
              </div>
            </div>
          </div>

          {expressStation.youtube_video_id ? (
            <Link to={`/watch/${expressStation.slug}`} className="btn btn-sm">
              <Play size={13} />
              <span>Board Express</span>
            </Link>
          ) : (
            <span className="pill mono" style={{ fontSize: '0.72rem' }}>
              Publishing soon
            </span>
          )}
        </div>
      )}
    </div>
  );
}

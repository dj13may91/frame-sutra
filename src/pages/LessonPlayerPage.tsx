import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Download,
  Eye,
  FileText,
  ShieldCheck,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { PdfViewerDialog, getDriveDownloadUrl } from '../components/PdfViewerDialog';
import { DeskAvatar } from '../components/avatars/AvatarRegistry';
import {
  CHAPTERS,
  LESSONS,
  RESOURCES,
  formatDuration,
  getLessonBySlug,
  getLessonsForChapter,
} from '../data/seed';
import { useStudy } from '../state/StudyContext';
import type { Resource } from '../types/schema';

export function LessonPlayerPage() {
  const { lessonSlug } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const lesson = getLessonBySlug(lessonSlug ?? '') ?? LESSONS[0];
  const chapter = CHAPTERS.find((c) => c.id === lesson.chapter_id) ?? CHAPTERS[0];
  const chapterLessons = getLessonsForChapter(chapter.id);
  const freeResources = RESOURCES.filter((r) => r.chapter_id === chapter.id && r.access_tier === 'free');

  const initialSec = Number(searchParams.get('t') ?? 0) || 0;
  const [seekSec, setSeekSec] = useState<number>(initialSec);
  const [shouldAutoplay, setShouldAutoplay] = useState(false);
  const [activeTab, setActiveTab] = useState<'bookmarks' | 'pdfs' | 'verification'>('bookmarks');
  const [queueOpen, setQueueOpen] = useState(true);
  const [viewerResource, setViewerResource] = useState<Resource | null>(null);

  const { completedLessonIds, toggleLessonComplete, setLastStudied } = useStudy();
  const isDone = completedLessonIds.includes(lesson.id);

  // Strictly derived from lessons.order_index
  const currentIdx = chapterLessons.findIndex((l) => l.id === lesson.id);
  const prevLesson = currentIdx > 0 ? chapterLessons[currentIdx - 1] : null;
  const nextLesson =
    currentIdx >= 0 && currentIdx < chapterLessons.length - 1 ? chapterLessons[currentIdx + 1] : null;

  // Reset autoplay whenever navigating to a different lesson
  useEffect(() => {
    setShouldAutoplay(false);
  }, [lessonSlug]);

  useEffect(() => {
    const t = Number(searchParams.get('t') ?? 0) || 0;
    setSeekSec(t);
    setLastStudied({
      lesson_slug: lesson.slug,
      chapter_slug: chapter.slug,
      code: lesson.code,
      time_sec: t,
    });
  }, [lesson.slug, chapter.slug, lesson.code, searchParams]);

  const jumpToTimestamp = (sec: number) => {
    setShouldAutoplay(true);
    setSeekSec(sec);
    setSearchParams({ t: String(sec) }, { replace: true });
    setLastStudied({
      lesson_slug: lesson.slug,
      chapter_slug: chapter.slug,
      code: lesson.code,
      time_sec: sec,
    });
  };

  return (
    <main className="page" style={{ paddingTop: 24 }}>
      <div className="container">
        {/* Top breadcrumb + Prev/Next */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 12,
            marginBottom: 16,
          }}
        >
          <Link to={`/chapter/${chapter.slug}`} className="btn btn-sm btn-ghost">
            <ArrowLeft size={14} />
            <span>
              Ch 0{chapter.number} · {chapter.title}
            </span>
          </Link>

          <div style={{ display: 'flex', gap: 8 }}>
            {prevLesson && prevLesson.youtube_video_id ? (
              <Link to={`/watch/${prevLesson.slug}`} className="btn btn-sm">
                <ArrowLeft size={14} />
                <span>Prev {prevLesson.code}</span>
              </Link>
            ) : (
              <button type="button" className="btn btn-sm" disabled style={{ opacity: 0.45 }}>
                <ArrowLeft size={14} />
                <span>Prev</span>
              </button>
            )}

            {nextLesson && nextLesson.youtube_video_id ? (
              <Link to={`/watch/${nextLesson.slug}`} className="btn btn-sm btn-primary">
                <span>Next {nextLesson.code}</span>
                <ArrowRight size={14} />
              </Link>
            ) : (
              <button type="button" className="btn btn-sm" disabled style={{ opacity: 0.45 }}>
                <span>Next</span>
                <ArrowRight size={14} />
              </button>
            )}
          </div>
        </div>

        <div className="player-layout">
          {/* Left: Distraction-free 16:9 YouTube Player + Tabs */}
          <div>
            <div className="video-frame">
              {lesson.youtube_video_id ? (
                <iframe
                  key={`${lesson.youtube_video_id}-${seekSec}-${shouldAutoplay}`}
                  src={`https://www.youtube.com/embed/${lesson.youtube_video_id}?start=${seekSec}&autoplay=${shouldAutoplay ? 1 : 0}&rel=0&modestbranding=1`}
                  title={`${lesson.code} — ${lesson.title}`}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              ) : (
                <div
                  style={{
                    height: '100%',
                    display: 'grid',
                    placeItems: 'center',
                    color: '#e4e8ee',
                    padding: 24,
                    textAlign: 'center',
                  }}
                >
                  <div>
                    <div className="mono">STATION {lesson.code} · SCHEDULED</div>
                    <div style={{ marginTop: 8, fontWeight: 600 }}>{lesson.title}</div>
                  </div>
                </div>
              )}
            </div>

            {/* Lesson Title & Actions */}
            <div
              style={{
                marginTop: 18,
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
                flexWrap: 'wrap',
                gap: 14,
              }}
            >
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span className="pill pill-accent mono" style={{ fontSize: '0.72rem' }}>
                    {lesson.code}
                  </span>
                  <span className="mono small muted">{formatDuration(lesson.duration_sec)}</span>
                  <span className="pill mono" style={{ fontSize: '0.7rem' }}>
                    {lesson.kind.toUpperCase()}
                  </span>
                </div>
                <h1 style={{ margin: '8px 0 4px', fontSize: '1.45rem', fontWeight: 700, letterSpacing: '-0.02em' }}>
                  {lesson.title}
                </h1>
                <p className="small muted" style={{ margin: 0, maxWidth: 640 }}>
                  {lesson.summary}
                </p>
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
                {lesson.youtube_video_id && (
                  <a
                    href={`https://www.youtube.com/watch?v=${lesson.youtube_video_id}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn"
                  >
                    <span>Ask a doubt / Watch on YouTube</span>
                    <ArrowUpRight size={15} />
                  </a>
                )}

                <button
                  type="button"
                  className={`btn ${isDone ? 'btn-emerald' : ''}`}
                  onClick={() => toggleLessonComplete(lesson.id)}
                >
                  <CheckCircle2 size={16} />
                  <span>{isDone ? 'Station Completed' : 'Mark Complete'}</span>
                </button>
              </div>
            </div>

            {/* Tabs: Timestamps | Notes & PDFs | Verification */}
            <div style={{ marginTop: 22 }}>
              <div className="segmented" role="tablist" aria-label="Lesson details">
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'bookmarks'}
                  aria-pressed={activeTab === 'bookmarks'}
                  onClick={() => setActiveTab('bookmarks')}
                >
                  Timestamps ({lesson.chapters_json.length})
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'pdfs'}
                  aria-pressed={activeTab === 'pdfs'}
                  onClick={() => setActiveTab('pdfs')}
                >
                  Notes &amp; PDFs
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'verification'}
                  aria-pressed={activeTab === 'verification'}
                  onClick={() => setActiveTab('verification')}
                >
                  Verification
                </button>
              </div>

              <div className="surface-card" style={{ marginTop: 12, padding: 18 }}>
                {activeTab === 'bookmarks' && (
                  <div style={{ display: 'grid', gap: 8 }}>
                    {lesson.chapters_json.map((mark) => {
                      const active = seekSec === mark.time_sec;
                      return (
                        <button
                          key={`${mark.time_sec}-${mark.label}`}
                          type="button"
                          onClick={() => jumpToTimestamp(mark.time_sec)}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: 12,
                            padding: '10px 12px',
                            borderRadius: 10,
                            border: `1px solid ${active ? 'var(--accent-primary)' : 'var(--border-hairline)'}`,
                            background: active ? 'var(--accent-primary-soft)' : 'var(--bg-paper)',
                            textAlign: 'left',
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                            <Clock size={14} color="var(--accent-primary)" />
                            <span className="mono" style={{ fontSize: '0.82rem', fontWeight: 600 }}>
                              {formatDuration(mark.time_sec)}
                            </span>
                            <span className="small" style={{ fontWeight: 500 }}>
                              {mark.label}
                            </span>
                          </div>
                          {mark.exercise_ref && (
                            <span className="pill pill-emerald mono" style={{ fontSize: '0.68rem' }}>
                              Ex {mark.exercise_ref}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}

                {activeTab === 'pdfs' && (
                  <div style={{ display: 'grid', gap: 10 }}>
                    {freeResources.length > 0 ? (
                      freeResources.map((res) => (
                        <div
                          key={res.id}
                          className="surface-paper"
                          style={{
                            padding: 12,
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            gap: 10,
                          }}
                        >
                          <button
                            type="button"
                            onClick={() => setViewerResource(res)}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: 10,
                              border: 'none',
                              background: 'transparent',
                              padding: 0,
                              textAlign: 'left',
                              flex: 1,
                              minWidth: 0,
                            }}
                          >
                            <FileText size={16} color="var(--track-emerald)" style={{ flexShrink: 0 }} />
                            <div style={{ minWidth: 0 }}>
                              <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{res.title}</div>
                              <div className="small muted">{res.subtitle}</div>
                            </div>
                          </button>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                            <button
                              type="button"
                              className="btn btn-sm"
                              onClick={() => setViewerResource(res)}
                            >
                              <Eye size={14} />
                              <span>Preview</span>
                            </button>
                            <a
                              href={getDriveDownloadUrl(res.url)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="btn btn-sm btn-ghost"
                              aria-label={`Download ${res.title}`}
                              title="Download PDF"
                              style={{ padding: 6 }}
                            >
                              <Download size={14} />
                            </a>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="small muted">Chapter PDFs are being prepared for this chapter.</div>
                    )}
                  </div>
                )}

                {activeTab === 'verification' && (
                  <div style={{ display: 'grid', gap: 12 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--track-emerald)', fontWeight: 600 }}>
                      <ShieldCheck size={16} />
                      <span>Human-Verified Lesson Note</span>
                    </div>
                    <p className="small" style={{ margin: 0 }}>
                      {lesson.verified_by_note}
                    </p>
                    <p className="small muted" style={{ margin: 0 }}>
                      Edition: {chapter.edition_tag}. {chapter.diagram_note}
                    </p>
                    <div style={{ paddingTop: 10, borderTop: '1px solid var(--border-hairline)' }}>
                      <DeskAvatar role="examiner" size={38} showLabel note="Curriculum & key verified" />
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Right: Collapsible Chapter Queue */}
          <aside className="surface-card" style={{ padding: 16 }}>
            <button
              type="button"
              onClick={() => setQueueOpen((o) => !o)}
              style={{
                width: '100%',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                border: 'none',
                background: 'transparent',
                padding: 0,
              }}
            >
              <div style={{ textAlign: 'left' }}>
                <div className="eyebrow">Chapter 0{chapter.number} Queue</div>
                <div style={{ fontWeight: 700, fontSize: '0.95rem', marginTop: 2 }}>
                  {chapterLessons.length} Stations
                </div>
              </div>
              {queueOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
            </button>

            {queueOpen && (
              <div style={{ marginTop: 14, display: 'grid', gap: 6 }}>
                {chapterLessons.map((item) => {
                  const active = item.id === lesson.id;
                  const done = completedLessonIds.includes(item.id);
                  const upcoming = !item.youtube_video_id;

                  return (
                    <Link
                      key={item.id}
                      to={upcoming ? '#' : `/watch/${item.slug}`}
                      onClick={(e) => {
                        if (upcoming) e.preventDefault();
                      }}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 10,
                        padding: '9px 10px',
                        borderRadius: 10,
                        border: `1px solid ${active ? 'var(--accent-primary)' : 'transparent'}`,
                        background: active ? 'var(--accent-primary-soft)' : 'transparent',
                        opacity: upcoming ? 0.5 : 1,
                      }}
                    >
                      <span
                        className="mono"
                        style={{
                          width: 26,
                          height: 26,
                          borderRadius: '50%',
                          display: 'grid',
                          placeItems: 'center',
                          fontSize: '0.68rem',
                          fontWeight: 600,
                          flexShrink: 0,
                          background: done ? 'var(--track-emerald)' : 'var(--bg-subtle)',
                          color: done ? '#fff' : 'var(--ink-primary)',
                        }}
                      >
                        {done ? <Check size={13} strokeWidth={2.8} /> : item.code}
                      </span>
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <div
                          style={{
                            fontSize: '0.84rem',
                            fontWeight: active ? 700 : 500,
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                          }}
                        >
                          {item.title}
                        </div>
                        <div className="mono" style={{ fontSize: '0.7rem', color: 'var(--ink-muted)' }}>
                          {upcoming ? 'Scheduled' : formatDuration(item.duration_sec)}
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </aside>
        </div>

        <PdfViewerDialog
          resource={viewerResource}
          onClose={() => setViewerResource(null)}
        />
      </div>
    </main>
  );
}

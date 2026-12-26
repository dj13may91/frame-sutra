import { Download, Eye, FileText, Lock, Play, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { FoldedMindMap } from '../components/FoldedMindMap';
import { PdfViewerDialog, getDriveDownloadUrl } from '../components/PdfViewerDialog';
import { SpecimenPaywall } from '../components/SpecimenPaywall';
import { SubwaySpine, type PacingLens } from '../components/SubwaySpine';
import { VerificationDrawer } from '../components/VerificationDrawer';
import {
  CHAPTERS,
  COURSES,
  RESOURCES,
  TEST_PACKS,
  formatDuration,
  getChapterBySlug,
  getLessonsForChapter,
  pad2,
} from '../data/seed';
import { useStudy } from '../state/StudyContext';
import type { Resource } from '../types/schema';

export function ChapterHubPage() {
  const { slug } = useParams();
  const chapter = getChapterBySlug(slug ?? '') ?? CHAPTERS[0];
  const course = COURSES.find((c) => c.id === chapter.course_id);
  const lessons = getLessonsForChapter(chapter.id);
  const freeResources = RESOURCES.filter((r) => r.chapter_id === chapter.id && r.access_tier === 'free');
  const paidResources = RESOURCES.filter((r) => r.chapter_id === chapter.id && r.access_tier === 'paid');
  const pack = TEST_PACKS.find((p) => p.chapter_id === chapter.id);

  const [lens, setLens] = useState<PacingLens>('learn');
  const [receiptOpen, setReceiptOpen] = useState(false);
  const [viewerResource, setViewerResource] = useState<Resource | null>(null);

  const { completedLessonIds, lastStudied, isPackUnlocked, attempts } = useStudy();

  const resumingThisChapter =
    lastStudied !== null && lessons.some((l) => l.slug === lastStudied.lesson_slug && Boolean(l.youtube_video_id));

  const nextLesson =
    (resumingThisChapter && lastStudied
      ? lessons.find((l) => l.slug === lastStudied.lesson_slug)
      : undefined) ??
    lessons.find((l) => !completedLessonIds.includes(l.id) && l.youtube_video_id) ??
    lessons.find((l) => Boolean(l.youtube_video_id));

  const doneCount = lessons.filter((l) => completedLessonIds.includes(l.id)).length;
  const pct = lessons.length > 0 ? Math.round((doneCount / lessons.length) * 100) : 0;
  const chapterAttempts = attempts.filter((a) => a.chapter_slug === chapter.slug);
  const practiceDone = lessons.some((l) => l.kind === 'practice' && completedLessonIds.includes(l.id));

  return (
    <main className="page">
      <div className="container">
        {/* Chapter Header */}
        <section
          className="surface-card paper-notebook"
          style={{
            padding: 24,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            flexWrap: 'wrap',
            gap: 20,
            marginBottom: 24,
          }}
        >
          <div style={{ maxWidth: 660 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <span className="pill pill-accent" style={{ fontSize: '0.78rem' }}>
                Class {course?.class_grade ?? 9} {course?.subject ?? 'Maths'} · Ch {pad2(chapter.number)}
              </span>
              <button
                type="button"
                className="pill pill-emerald"
                onClick={() => setReceiptOpen(true)}
                style={{ cursor: 'pointer' }}
              >
                <ShieldCheck size={13} aria-hidden="true" />
                <span>How this was checked</span>
              </button>
            </div>

            <h1 className="page-title" style={{ marginTop: 12 }}>
              {chapter.title}
            </h1>
            <p className="muted" style={{ margin: '8px 0 0' }}>
              {chapter.summary}
            </p>

            {/* Separate Watched / Practised / Tested status */}
            {lessons.length > 0 && (
              <div style={{ marginTop: 16, maxWidth: 420 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.84rem', marginBottom: 6 }}>
                  <span className="muted">Lessons watched</span>
                  <span className="mono" style={{ fontWeight: 600 }}>
                    {doneCount}/{lessons.length} ({pct}%)
                  </span>
                </div>
                <div
                  style={{
                    height: 6,
                    borderRadius: 999,
                    background: 'var(--bg-subtle)',
                    overflow: 'hidden',
                  }}
                >
                  <div
                    style={{
                      width: `${pct}%`,
                      height: '100%',
                      background: 'var(--track-emerald)',
                      transition: 'width 200ms ease',
                    }}
                  />
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 10 }}>
                  <span className={`pill ${doneCount > 0 ? 'pill-emerald' : ''}`}>
                    Watched: {doneCount}/{lessons.length}
                  </span>
                  <span className={`pill ${practiceDone ? 'pill-emerald' : ''}`}>
                    Practised: {practiceDone ? 'Done' : 'Not yet'}
                  </span>
                  <span className={`pill ${chapterAttempts.length > 0 ? 'pill-emerald' : ''}`}>
                    Tested: {chapterAttempts.length > 0 ? `${chapterAttempts[0].score}/${chapterAttempts[0].total}` : 'Not yet'}
                  </span>
                </div>
              </div>
            )}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 12 }}>
            {nextLesson ? (
              <Link
                to={`/watch/${nextLesson.slug}${
                  resumingThisChapter && lastStudied && lastStudied.lesson_slug === nextLesson.slug
                    ? `?t=${lastStudied.time_sec}`
                    : ''
                }`}
                className="btn btn-primary"
              >
                <Play size={15} aria-hidden="true" />
                <span>
                  {resumingThisChapter && lastStudied && lastStudied.lesson_slug === nextLesson.slug
                    ? `Resume ${nextLesson.code} · ${formatDuration(lastStudied.time_sec)}`
                    : `Start ${nextLesson.code}`}
                </span>
              </Link>
            ) : (
              <span className="pill">Publishing soon</span>
            )}

            <div className="segmented" role="group" aria-label="Chapter study mode">
              <button type="button" aria-pressed={lens === 'learn'} onClick={() => setLens('learn')}>
                Learn
              </button>
              <button type="button" aria-pressed={lens === 'revise'} onClick={() => setLens('revise')}>
                Revise
              </button>
            </div>
          </div>
        </section>

        {/* Chapter Path */}
        {lessons.length > 0 ? (
          <SubwaySpine lessons={lessons} lens={lens} />
        ) : (
          <div className="surface-paper" style={{ padding: 28, textAlign: 'center' }}>
            <div style={{ fontWeight: 600 }}>Chapter {chapter.number} lessons are in progress.</div>
            <p className="small muted" style={{ marginTop: 6 }}>
              Lessons will appear here as soon as diagrams and worked solutions pass review.
            </p>
          </div>
        )}

        <div className="coord-rule" />

        {/* Interactive Folded Mind Map for Chapter 1 */}
        {chapter.id === 'ch-01' && <FoldedMindMap onOpenPdf={setViewerResource} />}

        {/* Free Study Kit PDF Shelf */}
        <section style={{ marginBottom: 28 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap', gap: 8, marginBottom: 14 }}>
            <div>
              <div className="eyebrow">Free chapter PDFs</div>
              <h2 className="section-title" style={{ marginTop: 4 }}>
                Free notes &amp; worksheets
              </h2>
            </div>
            <span className="small muted">Preview in-page or download directly · No login required</span>
          </div>

          {freeResources.length > 0 ? (
            <div className="grid-3">
              {freeResources.map((res) => (
                <div
                  key={res.id}
                  className="surface-card pdf-resource-card"
                >
                  <div className="pdf-resource-card-top">
                    <span className="pill pill-emerald" style={{ fontSize: '0.76rem' }}>
                      Free PDF
                    </span>
                    <a
                      href={getDriveDownloadUrl(res.url)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-ghost btn-sm"
                      aria-label={`Download ${res.title}`}
                      title="Direct PDF download"
                      style={{ padding: 6 }}
                    >
                      <Download size={14} aria-hidden="true" />
                    </a>
                  </div>

                  <button
                    type="button"
                    className="pdf-resource-card-trigger"
                    onClick={() => setViewerResource(res)}
                  >
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '0.98rem' }}>{res.title}</div>
                      <div className="small muted" style={{ marginTop: 4 }}>
                        {res.subtitle}
                      </div>
                    </div>
                    <div className="pdf-resource-card-foot">
                      <span className="mono" style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>
                        {res.pages_label}
                      </span>
                      <span style={{ fontSize: '0.82rem', color: 'var(--accent-primary)', display: 'inline-flex', alignItems: 'center', gap: 4, fontWeight: 600 }}>
                        <Eye size={13} aria-hidden="true" />
                        <span>Preview</span>
                      </span>
                    </div>
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <div className="surface-paper small muted" style={{ padding: 18 }}>
              Free Mind Map &amp; Worksheet PDFs for Chapter {chapter.number} are being finalized.
            </div>
          )}

          {paidResources.length > 0 && pack && (
            <div style={{ marginTop: 12 }}>
              {paidResources.map((res) => {
                const unlocked = isPackUnlocked(pack.id);
                return (
                  <div
                    key={res.id}
                    className="surface-paper"
                    style={{
                      padding: '12px 16px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 12,
                      flexWrap: 'wrap',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      {unlocked ? (
                        <FileText size={16} color="var(--track-emerald)" aria-hidden="true" />
                      ) : (
                        <Lock size={16} color="var(--express-amber)" aria-hidden="true" />
                      )}
                      <div>
                        <div style={{ fontWeight: 600, fontSize: '0.92rem' }}>{res.title}</div>
                        <div className="small muted">{res.subtitle}</div>
                      </div>
                    </div>
                    {unlocked ? (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <button
                          type="button"
                          className="btn btn-sm btn-emerald"
                          onClick={() => setViewerResource(res)}
                        >
                          <Eye size={14} aria-hidden="true" />
                          <span>Preview PDF</span>
                        </button>
                        <a
                          href={getDriveDownloadUrl(res.url)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn btn-sm"
                          aria-label={`Download ${res.title}`}
                          title="Direct PDF download"
                        >
                          <Download size={14} aria-hidden="true" />
                        </a>
                      </div>
                    ) : (
                      <span className="pill pill-amber" style={{ fontSize: '0.78rem' }}>
                        Included in test pack
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Free Sample Question & Test Pack */}
        {pack && <SpecimenPaywall pack={pack} />}

        <VerificationDrawer
          open={receiptOpen}
          onClose={() => setReceiptOpen(false)}
          chapter={chapter}
        />

        <PdfViewerDialog
          resource={viewerResource}
          onClose={() => setViewerResource(null)}
        />
      </div>
    </main>
  );
}

import { ArrowUpRight, FileText, Lock, Play, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { SpecimenPaywall } from '../components/SpecimenPaywall';
import { SubwaySpine, type PacingLens } from '../components/SubwaySpine';
import { VerificationDrawer } from '../components/VerificationDrawer';
import {
  CHAPTERS,
  RESOURCES,
  TEST_PACKS,
  formatDuration,
  getChapterBySlug,
  getLessonsForChapter,
} from '../data/seed';
import { useStudy } from '../state/StudyContext';

export function ChapterHubPage() {
  const { slug } = useParams();
  const chapter = getChapterBySlug(slug ?? '') ?? CHAPTERS[0];
  const lessons = getLessonsForChapter(chapter.id);
  const freeResources = RESOURCES.filter((r) => r.chapter_id === chapter.id && r.access_tier === 'free');
  const paidResources = RESOURCES.filter((r) => r.chapter_id === chapter.id && r.access_tier === 'paid');
  const pack = TEST_PACKS.find((p) => p.chapter_id === chapter.id);

  const [lens, setLens] = useState<PacingLens>('learn');
  const [receiptOpen, setReceiptOpen] = useState(false);

  const { completedLessonIds, lastStudied, isPackUnlocked } = useStudy();

  const nextLesson =
    lessons.find((l) => l.slug === lastStudied.lesson_slug && l.youtube_video_id) ??
    lessons.find((l) => !completedLessonIds.includes(l.id) && l.youtube_video_id) ??
    lessons.find((l) => Boolean(l.youtube_video_id));

  const doneCount = lessons.filter((l) => completedLessonIds.includes(l.id)).length;
  const pct = lessons.length > 0 ? Math.round((doneCount / lessons.length) * 100) : 0;

  return (
    <main className="page">
      <div className="container">
        {/* Chapter Header */}
        <section
          className="surface-card"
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
              <span className="mono pill pill-accent" style={{ fontSize: '0.72rem' }}>
                CLASS 09 MATHS · CH0{chapter.number}
              </span>
              <button
                type="button"
                className="pill pill-emerald"
                onClick={() => setReceiptOpen(true)}
                style={{ cursor: 'pointer' }}
              >
                <ShieldCheck size={13} />
                <span>Human-Verified · Receipt</span>
              </button>
            </div>

            <h1 className="page-title" style={{ marginTop: 12 }}>
              {chapter.title}
            </h1>
            <p className="muted" style={{ margin: '8px 0 0' }}>
              {chapter.summary}
            </p>

            {/* Chapter progress bar */}
            {lessons.length > 0 && (
              <div style={{ marginTop: 16, maxWidth: 360 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', marginBottom: 6 }}>
                  <span className="muted">Chapter progress</span>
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
              </div>
            )}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 12 }}>
            {nextLesson ? (
              <Link
                to={`/watch/${nextLesson.slug}${
                  lastStudied.lesson_slug === nextLesson.slug ? `?t=${lastStudied.time_sec}` : ''
                }`}
                className="btn btn-primary"
              >
                <Play size={15} />
                <span>
                  Resume {nextLesson.code}
                  {lastStudied.lesson_slug === nextLesson.slug
                    ? ` · ${formatDuration(lastStudied.time_sec)}`
                    : ''}
                </span>
              </Link>
            ) : (
              <span className="pill mono">Publishing soon</span>
            )}

            <div className="segmented" role="group" aria-label="Chapter pacing lens">
              <button type="button" aria-pressed={lens === 'learn'} onClick={() => setLens('learn')}>
                Learn
              </button>
              <button type="button" aria-pressed={lens === 'revise'} onClick={() => setLens('revise')}>
                Revise
              </button>
            </div>
          </div>
        </section>

        {/* Dual-Lens Subway Spine */}
        {lessons.length > 0 ? (
          <SubwaySpine lessons={lessons} lens={lens} />
        ) : (
          <div className="surface-paper" style={{ padding: 28, textAlign: 'center' }}>
            <div style={{ fontWeight: 600 }}>Chapter 3 Spine is in drafting.</div>
            <p className="small muted" style={{ marginTop: 6 }}>
              Stations will appear here as soon as diagrams and worked solutions pass human verification.
            </p>
          </div>
        )}

        <div className="coord-rule" />

        {/* Free Study Kit PDF Shelf */}
        <section style={{ marginBottom: 28 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 14 }}>
            <div>
              <div className="eyebrow">Terminal Station L08 · Open Shelf</div>
              <h2 className="section-title" style={{ marginTop: 4 }}>
                Free Study Kit PDFs
              </h2>
            </div>
            <span className="small muted">Direct Google Drive links · No login required</span>
          </div>

          {freeResources.length > 0 ? (
            <div className="grid-3">
              {freeResources.map((res) => (
                <a
                  key={res.id}
                  href={res.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="surface-card"
                  style={{
                    padding: 18,
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: 12,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span className="pill pill-emerald mono" style={{ fontSize: '0.68rem' }}>
                      FREE PDF
                    </span>
                    <ArrowUpRight size={16} color="var(--ink-muted)" />
                  </div>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.98rem' }}>{res.title}</div>
                    <div className="small muted" style={{ marginTop: 4 }}>
                      {res.subtitle}
                    </div>
                  </div>
                  <div className="mono" style={{ fontSize: '0.74rem', color: 'var(--ink-muted)' }}>
                    {res.pages_label}
                  </div>
                </a>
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
                        <FileText size={16} color="var(--track-emerald)" />
                      ) : (
                        <Lock size={16} color="var(--express-amber)" />
                      )}
                      <div>
                        <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{res.title}</div>
                        <div className="small muted">{res.subtitle}</div>
                      </div>
                    </div>
                    {unlocked ? (
                      <a
                        href={res.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-sm btn-emerald"
                      >
                        Download PDF
                        <ArrowUpRight size={14} />
                      </a>
                    ) : (
                      <span className="pill pill-amber mono" style={{ fontSize: '0.72rem' }}>
                        INCLUDED IN TEST PACK
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Specimen-First Paywall Pack */}
        {pack && <SpecimenPaywall pack={pack} />}

        <VerificationDrawer
          open={receiptOpen}
          onClose={() => setReceiptOpen(false)}
          chapter={chapter}
        />
      </div>
    </main>
  );
}

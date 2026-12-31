import { Download, Eye, FileText, Lock, Play, Printer, ShieldCheck } from 'lucide-react';
import { useRef, useState, type KeyboardEvent } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { FoldedMindMap } from '../components/FoldedMindMap';
import { HumanVerifiedBadge } from '../components/HumanVerifiedBadge';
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
import { computeChapterProgress, computeConceptMastery } from '../utils/learning';

type HubTab = 'lessons' | 'mindmap' | 'notes' | 'test';
const HUB_TABS: readonly HubTab[] = ['lessons', 'mindmap', 'notes', 'test'];

function resolveHubTab(raw: string | null): HubTab {
  if (raw === 'mindmap' || raw === 'notes' || raw === 'test') return raw;
  return 'lessons';
}

export function ChapterHubPage() {
  const { slug } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const chapter = getChapterBySlug(slug ?? '') ?? CHAPTERS[0];
  const course = COURSES.find((c) => c.id === chapter.course_id);
  const lessons = getLessonsForChapter(chapter.id);
  const freeResources = RESOURCES.filter((r) => r.chapter_id === chapter.id && r.access_tier === 'free');
  const paidResources = RESOURCES.filter((r) => r.chapter_id === chapter.id && r.access_tier === 'paid');
  const pack = TEST_PACKS.find((p) => p.chapter_id === chapter.id);

  const activeTab = resolveHubTab(searchParams.get('tab'));
  const [lens, setLens] = useState<PacingLens>('learn');
  const [receiptOpen, setReceiptOpen] = useState(false);
  const [viewerResource, setViewerResource] = useState<Resource | null>(null);
  const tabRefs = useRef<Partial<Record<HubTab, HTMLButtonElement | null>>>({});

  const { completedLessonIds, lastStudied, isPackUnlocked, attempts } = useStudy();

  const resumingThisChapter =
    lastStudied !== null && lessons.some((l) => l.slug === lastStudied.lesson_slug && Boolean(l.youtube_video_id));

  const nextLesson =
    (resumingThisChapter && lastStudied
      ? lessons.find((l) => l.slug === lastStudied.lesson_slug)
      : undefined) ??
    lessons.find((l) => !completedLessonIds.includes(l.id) && l.youtube_video_id) ??
    lessons.find((l) => Boolean(l.youtube_video_id));

  const progress = computeChapterProgress(chapter.id, completedLessonIds, attempts);
  const watchPct =
    progress.totalLiveCount > 0
      ? Math.round((progress.watchedCount / progress.totalLiveCount) * 100)
      : 0;
  const toFix = pack ? computeConceptMastery(pack, attempts).toFix : [];

  const selectTab = (next: HubTab, moveFocus = false) => {
    if (next !== activeTab) {
      const params = new URLSearchParams(searchParams);
      if (next === 'lessons') {
        params.delete('tab');
      } else {
        params.set('tab', next);
      }
      setSearchParams(params);
    }
    if (moveFocus) {
      tabRefs.current[next]?.focus();
    }
  };

  const handleTabKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const idx = HUB_TABS.indexOf(activeTab);
    if (idx === -1) return;
    let nextIdx: number | null = null;
    if (e.key === 'ArrowRight') nextIdx = (idx + 1) % HUB_TABS.length;
    else if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + HUB_TABS.length) % HUB_TABS.length;
    else if (e.key === 'Home') nextIdx = 0;
    else if (e.key === 'End') nextIdx = HUB_TABS.length - 1;
    if (nextIdx !== null) {
      e.preventDefault();
      selectTab(HUB_TABS[nextIdx], true);
    }
  };

  return (
    <main className="page">
      <div className="container">
        {/* Compact Chapter Header: title, single progress bar, single primary CTA */}
        <section
          className="surface-card paper-notebook"
          style={{
            padding: 20,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 16,
            marginBottom: 18,
          }}
        >
          <div style={{ flex: '1 1 300px', minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <span className="pill pill-accent">
                Class {course?.class_grade ?? 9} {course?.subject ?? 'Maths'} · Ch {pad2(chapter.number)}
              </span>
              <span className="pill">NCERT Ganita Manjari · Pt I · Hinglish</span>
              <HumanVerifiedBadge onOpenDetails={() => setReceiptOpen(true)} />
            </div>

            <h1 className="page-title" style={{ marginTop: 10 }}>
              {chapter.title}
            </h1>

            {lessons.length > 0 && (
              <div style={{ marginTop: 12, maxWidth: 420 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', marginBottom: 6 }}>
                  <span className="muted">Your Learning Path</span>
                  <span className="mono" style={{ fontWeight: 600, color: 'var(--track-emerald)' }}>
                    {progress.watchedCount}/{progress.totalLiveCount} Done · {watchPct}%
                  </span>
                </div>
                <div className="fs-progress-track">
                  <div className="fs-progress-fill" style={{ width: `${watchPct}%` }} />
                </div>
              </div>
            )}
          </div>

          <div
            className="no-print"
            style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 8 }}
          >
            {nextLesson ? (
              <Link
                to={`/watch/${nextLesson.slug}${
                  resumingThisChapter && lastStudied && lastStudied.lesson_slug === nextLesson.slug
                    ? `?t=${lastStudied.time_sec}`
                    : ''
                }`}
                className={activeTab === 'test' ? 'btn' : 'btn btn-primary'}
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
          </div>
        </section>

        {/* 3 URL-Synced Tabs: Lessons (default) | Notes | Test */}
        <div
          className="no-print"
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 12,
            marginBottom: 18,
          }}
        >
          <div
            className="segmented"
            role="tablist"
            aria-label="Chapter sections"
            onKeyDown={handleTabKeyDown}
          >
            <button
              ref={(el) => {
                tabRefs.current.lessons = el;
              }}
              id="chapter-tab-lessons"
              type="button"
              role="tab"
              aria-selected={activeTab === 'lessons'}
              aria-controls="chapter-panel-lessons"
              tabIndex={activeTab === 'lessons' ? 0 : -1}
              onClick={() => selectTab('lessons')}
            >
              Lessons
            </button>
            <button
              ref={(el) => {
                tabRefs.current.mindmap = el;
              }}
              id="chapter-tab-mindmap"
              type="button"
              role="tab"
              aria-selected={activeTab === 'mindmap'}
              aria-controls="chapter-panel-mindmap"
              tabIndex={activeTab === 'mindmap' ? 0 : -1}
              onClick={() => selectTab('mindmap')}
            >
              Mind Map
            </button>
            <button
              ref={(el) => {
                tabRefs.current.notes = el;
              }}
              id="chapter-tab-notes"
              type="button"
              role="tab"
              aria-selected={activeTab === 'notes'}
              aria-controls="chapter-panel-notes"
              tabIndex={activeTab === 'notes' ? 0 : -1}
              onClick={() => selectTab('notes')}
            >
              Notes
            </button>
            <button
              ref={(el) => {
                tabRefs.current.test = el;
              }}
              id="chapter-tab-test"
              type="button"
              role="tab"
              aria-selected={activeTab === 'test'}
              aria-controls="chapter-panel-test"
              tabIndex={activeTab === 'test' ? 0 : -1}
              onClick={() => selectTab('test')}
            >
              Test
            </button>
          </div>

          {activeTab === 'lessons' && lessons.length > 0 && (
            <div className="segmented" role="group" aria-label="Chapter study mode">
              <button type="button" aria-pressed={lens === 'learn'} onClick={() => setLens('learn')}>
                Learn
              </button>
              <button type="button" aria-pressed={lens === 'revise'} onClick={() => setLens('revise')}>
                Quick Revise
              </button>
            </div>
          )}

          {(activeTab === 'notes' || activeTab === 'mindmap') && (
            <button
              type="button"
              className="btn btn-sm btn-ghost no-print"
              onClick={() => window.print()}
            >
              <Printer size={14} aria-hidden="true" />
              <span>Print chapter kit</span>
            </button>
          )}
        </div>

        {/* Tab 1: Lessons (kept mounted for print) */}
        <section
          id="chapter-panel-lessons"
          role="tabpanel"
          aria-labelledby="chapter-tab-lessons"
          tabIndex={activeTab === 'lessons' ? 0 : -1}
          hidden={activeTab !== 'lessons'}
          className="print-tab-panel"
          style={{ display: activeTab === 'lessons' ? 'grid' : undefined, gap: 18 }}
        >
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

          {/* Chapter Study Toolkit — Quick Jumps to Mind Map, Free PDFs & Chapter Test */}
          <div className="grid-3 no-print">
            <button
              type="button"
              className="surface-card"
              onClick={() => selectTab('mindmap')}
              style={{
                padding: 18,
                textAlign: 'left',
                display: 'grid',
                gap: 6,
                cursor: 'pointer',
                alignContent: 'start',
              }}
            >
              <span className="eyebrow" style={{ color: 'var(--express-purple)' }}>Active Recall</span>
              <strong style={{ fontSize: '0.98rem', color: 'var(--ink-primary)' }}>Interactive Mind Map</strong>
              <span className="small muted">
                Hide formulas to test yourself and jump straight to any concept timestamp.
              </span>
            </button>

            <button
              type="button"
              className="surface-card"
              onClick={() => selectTab('notes')}
              style={{
                padding: 18,
                textAlign: 'left',
                display: 'grid',
                gap: 6,
                cursor: 'pointer',
                alignContent: 'start',
              }}
            >
              <span className="eyebrow" style={{ color: 'var(--track-emerald)' }}>Free Downloads</span>
              <strong style={{ fontSize: '0.98rem', color: 'var(--ink-primary)' }}>
                Study Kit ({freeResources.length} PDF{freeResources.length === 1 ? '' : 's'})
              </strong>
              <span className="small muted">
                Printable chapter mind maps, NCERT notes, and practice worksheets — zero login.
              </span>
            </button>

            <button
              type="button"
              className="surface-card"
              onClick={() => selectTab('test')}
              style={{
                padding: 18,
                textAlign: 'left',
                display: 'grid',
                gap: 6,
                cursor: 'pointer',
                alignContent: 'start',
              }}
            >
              <span className="eyebrow" style={{ color: 'var(--express-amber)' }}>Targeted Revision</span>
              <strong style={{ fontSize: '0.98rem', color: 'var(--ink-primary)' }}>Chapter Check &amp; Test</strong>
              <span className="small muted">
                Pinpoint weak concepts in 5 mins and rewatch only the exact seconds you missed.
              </span>
            </button>
          </div>
        </section>

        {/* Tab 2: Interactive Mind Map (first-class active recall tab) */}
        <section
          id="chapter-panel-mindmap"
          role="tabpanel"
          aria-labelledby="chapter-tab-mindmap"
          tabIndex={activeTab === 'mindmap' ? 0 : -1}
          hidden={activeTab !== 'mindmap'}
          className="print-tab-panel"
        >
          <FoldedMindMap
            key={chapter.id}
            chapterId={chapter.id}
            chapterNumber={chapter.number}
            onOpenPdf={setViewerResource}
          />
        </section>

        {/* Tab 3: Notes & Study Kit PDFs */}
        <section
          id="chapter-panel-notes"
          role="tabpanel"
          aria-labelledby="chapter-tab-notes"
          tabIndex={activeTab === 'notes' ? 0 : -1}
          hidden={activeTab !== 'notes'}
          className="print-tab-panel"
        >

            <div style={{ marginBottom: 24 }}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: 10,
                  marginBottom: 14,
                }}
              >
                <h2 className="section-title">Free Study Kit</h2>
                <span className="small muted">No sign-in required</span>
              </div>

              {freeResources.length > 0 ? (
                <div className="grid-3">
                  {freeResources.map((res) => (
                    <div key={res.id} className="surface-card pdf-resource-card">
                      <div className="pdf-resource-card-top">
                        <span className="pill pill-emerald" style={{ fontSize: '0.76rem' }}>
                          Free PDF
                        </span>
                        <a
                          href={getDriveDownloadUrl(res.url)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn btn-ghost btn-sm no-print"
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
                          <span
                            className="no-print"
                            style={{
                              fontSize: '0.82rem',
                              color: 'var(--accent-primary)',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 4,
                              fontWeight: 600,
                            }}
                          >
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
                <div style={{ marginTop: 12, display: 'grid', gap: 10 }}>
                  {paidResources.map((res) => {
                    const unlocked = isPackUnlocked(pack.id);
                    return (
                      <div
                        key={res.id}
                        className={`surface-paper${unlocked ? '' : ' no-print'}`}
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
                          <div className="no-print" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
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
                          <span className="pill pill-amber no-print" style={{ fontSize: '0.78rem' }}>
                            Included in test pack
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
        </section>

        {/* Tab 3: Test (kept mounted to preserve SpecimenPaywall state) */}
        <section
          id="chapter-panel-test"
          role="tabpanel"
          aria-labelledby="chapter-tab-test"
          tabIndex={activeTab === 'test' ? 0 : -1}
          hidden={activeTab !== 'test'}
          className="no-print"
        >
          <div style={{ display: 'grid', gap: 18 }}>
            {toFix.length > 0 && (
              <div className="surface-card" style={{ padding: 20, display: 'grid', gap: 12 }}>
                <h2 className="section-title">Topics to review</h2>
                {toFix.map((w) => (
                  <div
                    key={w.id}
                    className="surface-paper"
                    style={{
                      padding: 12,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      flexWrap: 'wrap',
                      gap: 10,
                    }}
                  >
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 700 }}>{w.concept_tag}</div>
                      {w.lesson_title && <div className="small muted">{w.lesson_title}</div>}
                    </div>
                    <Link to={`/watch/${w.lesson_slug}?t=${w.time_sec}`} className="btn btn-sm">
                      <Play size={13} aria-hidden="true" />
                      <span>
                        Rewatch {w.lesson_code} · {formatDuration(w.time_sec)}
                      </span>
                    </Link>
                  </div>
                ))}
              </div>
            )}

            {pack ? (
              <SpecimenPaywall pack={pack} />
            ) : (
              <div className="surface-paper" style={{ padding: 24, textAlign: 'center' }}>
                <div style={{ fontWeight: 600 }}>Chapter test is coming soon.</div>
                <p className="small muted" style={{ marginTop: 6 }}>
                  We are finishing the question bank and video links for mistakes.
                </p>
              </div>
            )}
          </div>
        </section>

        {/* Quiet verification link */}
        <div className="no-print" style={{ marginTop: 22, display: 'flex', justifyContent: 'flex-start' }}>
          <button
            type="button"
            className="btn btn-sm btn-ghost"
            onClick={() => setReceiptOpen(true)}
            style={{ paddingLeft: 0 }}
          >
            <ShieldCheck size={14} color="var(--track-emerald)" aria-hidden="true" />
            <span>How this chapter was checked ({chapter.edition_tag})</span>
          </button>
        </div>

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

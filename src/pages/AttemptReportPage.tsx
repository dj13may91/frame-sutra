import { ArrowLeft, Check, CheckCircle2, Copy, Play, RotateCcw, Share2, XCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { DeskAvatar } from '../components/avatars/AvatarRegistry';
import { MathText } from '../components/MathText';
import { CHAPTERS, TEST_PACKS, formatDuration, getLessonBySlug, pad2 } from '../data/seed';
import { useStudy } from '../state/StudyContext';
import { computeAttemptFixList } from '../utils/learning';

export function AttemptReportPage() {
  const { attemptId } = useParams();
  const { attempts } = useStudy();
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 2000);
    return () => window.clearTimeout(timer);
  }, [copied]);

  const attempt = attempts.find((a) => a.id === attemptId) ?? attempts[0];

  if (!attempt) {
    return (
      <main className="page">
        <div className="container" style={{ maxWidth: 620 }}>
          <div className="surface-card" style={{ padding: 28 }}>
            <h1 style={{ margin: '0 0 8px', fontSize: '1.35rem' }}>No test attempts yet</h1>
            <p className="small muted">
              Complete any chapter test pack to get your test report with direct timestamp links for questions to
              rewatch.
            </p>
            <Link to="/tests" className="btn btn-primary" style={{ marginTop: 10 }}>
              Browse test packs
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const pack = TEST_PACKS.find((p) => p.id === attempt.test_pack_id) ?? TEST_PACKS[0];
  const chapter = CHAPTERS.find((c) => c.slug === attempt.chapter_slug);
  const pct = attempt.total > 0 ? Math.round((attempt.score / attempt.total) * 100) : 0;
  const fixList = computeAttemptFixList(attempt);

  const chapterTitle = chapter
    ? `Ch ${pad2(chapter.number)} · ${chapter.title}`
    : attempt.pack_title;
  const topWeakLine =
    fixList.length > 0
      ? `Top weak spot: ${fixList[0].concept_tag} (${
          fixList[0].lesson_code ? `${fixList[0].lesson_code} · ` : ''
        }${formatDuration(fixList[0].time_sec)})`
      : 'No weak spots in this attempt.';
  const shareText = [
    `Frame Sutra — ${attempt.pack_title}`,
    `Chapter: ${chapterTitle}`,
    `Score: ${attempt.score}/${attempt.total} (${pct}%)`,
    topWeakLine,
  ].join('\n');

  const handleCopySummary = async () => {
    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
    } catch {
      // Clipboard API unavailable
    }
  };

  return (
    <main className="page">
      <div className="container" style={{ maxWidth: 860 }}>
        <div style={{ marginBottom: 16 }}>
          <Link to={`/chapter/${attempt.chapter_slug}`} className="btn btn-sm btn-ghost">
            <ArrowLeft size={14} aria-hidden="true" />
            <span>Back to chapter</span>
          </Link>
        </div>

        {/* Score Summary */}
        <section
          className="surface-card"
          style={{
            padding: 24,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 24,
          }}
        >
          <div style={{ flex: '1 1 300px' }}>
            <div className="eyebrow">Test report · Checked answer key</div>
            <h1 className="page-title" style={{ margin: '6px 0 4px', fontSize: '1.65rem' }}>{attempt.pack_title}</h1>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginTop: 12, flexWrap: 'wrap' }}>
              <span className="mono" style={{ fontSize: '2rem', fontWeight: 700, color: 'var(--track-emerald)' }}>
                {attempt.score}/{attempt.total}
              </span>
              <span className="pill pill-emerald mono" style={{ fontSize: '0.82rem' }}>
                {pct}% accuracy
              </span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 14, flexWrap: 'wrap' }}>
              <Link to={`/tests/${pack.slug}/attempt`} className="btn btn-sm">
                <RotateCcw size={13} aria-hidden="true" />
                <span>Retake test</span>
              </Link>
              <button type="button" className="btn btn-sm" onClick={() => void handleCopySummary()}>
                {copied ? (
                  <Check size={13} color="var(--track-emerald)" aria-hidden="true" />
                ) : (
                  <Copy size={13} aria-hidden="true" />
                )}
                <span>{copied ? 'Copied summary' : 'Copy summary'}</span>
              </button>
              <a
                href={`https://wa.me/?text=${encodeURIComponent(shareText)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-sm"
              >
                <Share2 size={13} aria-hidden="true" />
                <span>Share on WhatsApp</span>
              </a>
            </div>
          </div>

          <div style={{ width: 'min(240px, 100%)', flexShrink: 0 }}>
            <DeskAvatar
              role="examiner"
              variant="vignette"
              note={`Checked · ${new Date(attempt.submitted_at).toLocaleDateString()}`}
            />
          </div>
        </section>

        {/* 15-Minute Fix List */}
        {fixList.length > 0 ? (
          <section className="surface-card" aria-label="15-minute fix list" style={{ marginTop: 18, overflow: 'hidden' }}>
            <div
              style={{
                padding: '16px 20px',
                borderBottom: '1px solid var(--border-hairline)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'baseline',
                flexWrap: 'wrap',
                gap: 10,
              }}
            >
              <div>
                <div className="eyebrow" style={{ color: 'var(--express-amber)' }}>
                  15-minute fix list
                </div>
                <h2 className="section-title" style={{ marginTop: 2 }}>
                  What to rewatch first
                </h2>
              </div>
              <span className="mono small muted">
                {fixList.length} {fixList.length === 1 ? 'concept' : 'concepts'}
              </span>
            </div>

            {fixList.map((w) => (
              <div key={w.id} className="diff-row">
                <div style={{ minWidth: 0, flex: '1 1 240px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <span style={{ fontWeight: 700, fontSize: '0.95rem' }}>{w.concept_tag}</span>
                    <span className="pill pill-amber mono" style={{ fontSize: '0.74rem' }}>
                      {w.miss_count} {w.miss_count === 1 ? 'question' : 'questions'}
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
          </section>
        ) : pct === 100 ? (
          <section
            className="surface-paper"
            aria-label="15-minute fix list"
            style={{
              padding: '14px 18px',
              marginTop: 18,
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              borderColor: 'var(--track-emerald)',
              background: 'var(--track-emerald-soft)',
            }}
          >
            <CheckCircle2 size={18} color="var(--track-emerald)" aria-hidden="true" style={{ flexShrink: 0 }} />
            <span className="small" style={{ fontWeight: 600, color: 'var(--ink-primary)' }}>
              No weak spots in this attempt — ready for the next chapter.
            </span>
          </section>
        ) : null}

        {/* Full Answer Key with Explanations */}
        <section style={{ marginTop: 22, display: 'grid', gap: 14 }}>
          <div className="eyebrow">Worked Answer Key</div>
          {pack.questions.map((q, idx) => {
            const ans = attempt.answers.find((a) => a.question_id === q.id);
            const ok = ans?.is_correct ?? false;
            return (
              <article key={q.id} className="surface-card" style={{ padding: 20 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginBottom: 10 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span className="mono pill" style={{ fontSize: '0.72rem' }}>Q{idx + 1}</span>
                    <span className="small muted">{q.concept_tag}</span>
                  </div>
                  <span
                    className={`pill mono ${ok ? 'pill-emerald' : ''}`}
                    style={{
                      fontSize: '0.72rem',
                      color: ok ? 'var(--track-emerald)' : 'var(--danger)',
                      background: ok ? 'var(--track-emerald-soft)' : 'var(--danger-soft)',
                      borderColor: 'transparent',
                    }}
                  >
                    {ok ? <CheckCircle2 size={13} /> : <XCircle size={13} />}
                    <span>{ok ? 'CORRECT' : 'REVIEW'}</span>
                  </span>
                </div>

                <div style={{ fontWeight: 600, marginBottom: 12 }}>
                  <MathText text={q.prompt} />
                </div>

                <div className="small" style={{ display: 'grid', gap: 6, marginBottom: 12 }}>
                  <div>
                    <span className="muted">Your answer: </span>
                    <strong>
                      {ans && ans.selected_index !== null ? (
                        <MathText text={q.options[ans.selected_index]} />
                      ) : (
                        'Skipped'
                      )}
                    </strong>
                  </div>
                  <div>
                    <span className="muted">Verified key: </span>
                    <strong style={{ color: 'var(--track-emerald)' }}>
                      <MathText text={q.options[q.correct_index]} />
                    </strong>
                  </div>
                </div>

                <div
                  className="surface-paper small"
                  style={{
                    padding: 12,
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: 10,
                  }}
                >
                  <div>
                    <MathText text={q.explanation} />
                  </div>
                  {(() => {
                    const remLesson = getLessonBySlug(q.remediation_lesson_slug);
                    const watchLabel = remLesson
                      ? `Watch ${remLesson.code}: ${remLesson.title} · ${formatDuration(q.remediation_time_sec)}`
                      : `Watch ${formatDuration(q.remediation_time_sec)}`;
                    return (
                      <Link
                        to={`/watch/${q.remediation_lesson_slug}?t=${q.remediation_time_sec}&autoplay=1`}
                        className="btn btn-sm"
                      >
                        <Play size={12} aria-hidden="true" />
                        <span>{watchLabel}</span>
                      </Link>
                    );
                  })()}
                </div>
              </article>
            );
          })}
        </section>
      </div>
    </main>
  );
}

import { ArrowLeft, CheckCircle2, Play, RotateCcw, XCircle } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { DeskAvatar } from '../components/avatars/AvatarRegistry';
import { MathText } from '../components/MathText';
import { TEST_PACKS, formatDuration } from '../data/seed';
import { useStudy } from '../state/StudyContext';

export function AttemptReportPage() {
  const { attemptId } = useParams();
  const { attempts } = useStudy();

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
  const pct = Math.round((attempt.score / attempt.total) * 100);

  const missedQuestions = pack.questions.filter((q) => {
    const ans = attempt.answers.find((a) => a.question_id === q.id);
    return !ans?.is_correct;
  });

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
              <Link to={`/tests/${pack.slug}/attempt`} className="btn btn-sm">
                <RotateCcw size={13} aria-hidden="true" />
                <span>Retake test</span>
              </Link>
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

        {/* Needs Review Concept Deep-Links */}
        {missedQuestions.length > 0 && (
          <section className="surface-paper" style={{ padding: 18, marginTop: 18 }}>
            <div className="eyebrow" style={{ marginBottom: 10, color: 'var(--express-amber)' }}>
              What to rewatch · Direct timestamp links
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
              {missedQuestions.map((q) => (
                <Link
                  key={q.id}
                  to={`/watch/${q.remediation_lesson_slug}?t=${q.remediation_time_sec}`}
                  className="btn btn-sm"
                  style={{ borderColor: 'var(--express-amber)' }}
                >
                  <Play size={13} color="var(--express-amber)" aria-hidden="true" />
                  <span>{q.concept_tag}</span>
                  <span className="mono" style={{ color: 'var(--ink-muted)' }}>
                    {formatDuration(q.remediation_time_sec)}
                  </span>
                </Link>
              ))}
            </div>
          </section>
        )}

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
                  <Link
                    to={`/watch/${q.remediation_lesson_slug}?t=${q.remediation_time_sec}`}
                    className="btn btn-sm"
                  >
                    <Play size={12} />
                    <span>Watch {formatDuration(q.remediation_time_sec)}</span>
                  </Link>
                </div>
              </article>
            );
          })}
        </section>
      </div>
    </main>
  );
}

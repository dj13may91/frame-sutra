import { ArrowLeft, ArrowRight, CheckCircle2, Clock, Lock, LogOut } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { DeskAvatar } from '../components/avatars/AvatarRegistry';
import { MathText } from '../components/MathText';
import { CHAPTERS, TEST_PACKS, getPackBySlug } from '../data/seed';
import { useStudy } from '../state/StudyContext';
import type { AttemptRecord } from '../types/schema';

export function TestRunnerPage() {
  const { packSlug } = useParams();
  const navigate = useNavigate();
  const pack = getPackBySlug(packSlug ?? '') ?? TEST_PACKS[0];
  const chapter = CHAPTERS.find((c) => c.id === pack.chapter_id) ?? CHAPTERS[0];

  const { isPackUnlocked, unlockPack, recordAttempt } = useStudy();
  const unlocked = isPackUnlocked(pack.id);

  const [phase, setPhase] = useState<'briefing' | 'active' | 'confirm'>('briefing');
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [secondsLeft, setSecondsLeft] = useState(pack.duration_min * 60);

  const currentQ = pack.questions[index];

  useEffect(() => {
    if (phase !== 'active') return;
    const timer = window.setInterval(() => {
      setSecondsLeft((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [phase]);

  // Keyboard shortcuts during active instrument mode (1-4, N/P, Arrows)
  useEffect(() => {
    if (phase !== 'active' || !currentQ) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (['1', '2', '3', '4'].includes(e.key)) {
        const optIdx = Number(e.key) - 1;
        if (optIdx < currentQ.options.length) {
          setAnswers((prev) => ({ ...prev, [currentQ.id]: optIdx }));
        }
      } else if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'n') {
        setIndex((i) => Math.min(pack.questions.length - 1, i + 1));
      } else if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'p') {
        setIndex((i) => Math.max(0, i - 1));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase, currentQ, pack.questions.length]);

  const handleSubmit = () => {
    const graded = pack.questions.map((q) => {
      const selected = answers[q.id] ?? null;
      return {
        question_id: q.id,
        selected_index: selected,
        is_correct: selected === q.correct_index,
      };
    });
    const score = graded.filter((g) => g.is_correct).length;
    const attempt: AttemptRecord = {
      id: `att-${Date.now().toString(36)}`,
      test_pack_id: pack.id,
      pack_slug: pack.slug,
      pack_title: pack.title,
      chapter_slug: chapter.slug,
      submitted_at: new Date().toISOString(),
      score,
      total: pack.questions.length,
      answers: graded,
    };
    recordAttempt(attempt);
    navigate(`/attempts/${attempt.id}`);
  };

  if (!unlocked) {
    return (
      <main className="page">
        <div className="container" style={{ maxWidth: 620 }}>
          <div className="surface-card" style={{ padding: 28 }}>
            <div className="eyebrow">
              <Lock size={13} color="var(--express-amber)" />
              <span>Study Pass Required</span>
            </div>
            <h1 style={{ margin: '8px 0 6px', fontSize: '1.4rem' }}>{pack.title}</h1>
            <p className="small muted">
              Unlock this pack to enter the distraction-free auto-scored test desk and receive an Examiner report with
              timestamped concept links.
            </p>
            <div style={{ display: 'flex', gap: 10, marginTop: 18, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => unlockPack(pack.id)}
              >
                Simulate Unlock · ₹{pack.price_inr}
              </button>
              <Link to={`/tests/${pack.slug}`} className="btn">
                View Specimen First
              </Link>
            </div>
          </div>
        </div>
      </main>
    );
  }

  const answeredCount = Object.keys(answers).length;
  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;

  return (
    <main className="page" style={{ paddingTop: 24 }}>
      <div className="container" style={{ maxWidth: 760 }}>
        {/* Briefing Stage — Proctor appears briefly here */}
        {phase === 'briefing' && (
          <div className="surface-card" style={{ padding: 28 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 20 }}>
              <div style={{ flex: '1 1 280px' }}>
                <div className="eyebrow">Test Desk · Instrument Mode</div>
                <h1 className="page-title" style={{ margin: '6px 0 6px', fontSize: '1.65rem' }}>{pack.title}</h1>
                <p className="small muted" style={{ margin: 0 }}>
                  Deterministic auto-scoring. No distractions once you begin.
                </p>
              </div>
              <div style={{ width: 'min(250px, 100%)', flexShrink: 0 }}>
                <DeskAvatar role="proctor" variant="vignette" note="Quiet desk · Keyboard shortcuts enabled" />
              </div>
            </div>

            <div className="coord-rule" />

            <div className="grid-3" style={{ marginBottom: 22 }}>
              <div className="surface-paper" style={{ padding: 14 }}>
                <div className="mono" style={{ fontWeight: 700, fontSize: '1.1rem' }}>{pack.question_count} Questions</div>
                <div className="small muted">Single-choice verified keys</div>
              </div>
              <div className="surface-paper" style={{ padding: 14 }}>
                <div className="mono" style={{ fontWeight: 700, fontSize: '1.1rem' }}>{pack.duration_min}:00 min</div>
                <div className="small muted">Calm pacing clock</div>
              </div>
              <div className="surface-paper" style={{ padding: 14 }}>
                <div className="mono" style={{ fontWeight: 700, fontSize: '1.1rem' }}>Keys 1–4 / N / P</div>
                <div className="small muted">Fast keyboard navigation</div>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
              <Link to={`/chapter/${chapter.slug}`} className="btn">
                <ArrowLeft size={14} />
                <span>Back to Chapter</span>
              </Link>
              <button type="button" className="btn btn-primary" onClick={() => setPhase('active')}>
                Begin Auto-Scored Test
                <ArrowRight size={14} />
              </button>
            </div>
          </div>
        )}

        {/* Active Instrument Mode — Proctor stays hidden */}
        {phase === 'active' && currentQ && (
          <div>
            {/* Minimal top instrument strip */}
            <div
              className="surface-paper"
              style={{
                padding: '10px 16px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 12,
                marginBottom: 16,
              }}
            >
              <div className="mono small" style={{ fontWeight: 600 }}>
                Q{index + 1} / {pack.questions.length} · {currentQ.concept_tag}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <span className="mono small" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <Clock size={14} color="var(--ink-muted)" />
                  {String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')}
                </span>
                <Link to={`/chapter/${chapter.slug}`} className="btn btn-sm btn-ghost">
                  <LogOut size={14} />
                  <span>Save &amp; Exit</span>
                </Link>
              </div>
            </div>

            {/* Stepper */}
            <div style={{ display: 'flex', gap: 6, marginBottom: 16, flexWrap: 'wrap' }}>
              {pack.questions.map((q, idx) => {
                const isAnswered = answers[q.id] !== undefined;
                const isCurrent = idx === index;
                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => setIndex(idx)}
                    className="mono"
                    style={{
                      width: 34,
                      height: 34,
                      borderRadius: 8,
                      border: `1.5px solid ${
                        isCurrent
                          ? 'var(--accent-primary)'
                          : isAnswered
                          ? 'var(--track-emerald)'
                          : 'var(--border-hairline)'
                      }`,
                      background: isCurrent
                        ? 'var(--accent-primary-soft)'
                        : isAnswered
                        ? 'var(--track-emerald-soft)'
                        : 'var(--bg-card)',
                      fontSize: '0.8rem',
                      fontWeight: 600,
                    }}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>

            {/* Question Card */}
            <div className="surface-card" style={{ padding: 26 }}>
              <div style={{ fontSize: '1.1rem', fontWeight: 600, lineHeight: 1.55, marginBottom: 20 }}>
                <MathText text={currentQ.prompt} />
              </div>

              <div style={{ display: 'grid', gap: 10 }}>
                {currentQ.options.map((opt, optIdx) => {
                  const chosen = answers[currentQ.id] === optIdx;
                  return (
                    <button
                      key={optIdx}
                      type="button"
                      onClick={() => setAnswers((prev) => ({ ...prev, [currentQ.id]: optIdx }))}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 12,
                        padding: '13px 15px',
                        borderRadius: 11,
                        border: `1.5px solid ${chosen ? 'var(--accent-primary)' : 'var(--border-hairline)'}`,
                        background: chosen ? 'var(--accent-primary-soft)' : 'var(--bg-paper)',
                        textAlign: 'left',
                        fontSize: '0.96rem',
                      }}
                    >
                      <span
                        className="mono"
                        style={{
                          width: 24,
                          height: 24,
                          borderRadius: 6,
                          display: 'grid',
                          placeItems: 'center',
                          fontSize: '0.76rem',
                          fontWeight: 700,
                          background: chosen ? 'var(--accent-primary)' : 'var(--bg-card)',
                          color: chosen ? '#fff' : 'var(--ink-muted)',
                          border: '1px solid var(--border-hairline)',
                          flexShrink: 0,
                        }}
                      >
                        {optIdx + 1}
                      </span>
                      <MathText text={opt} />
                    </button>
                  );
                })}
              </div>

              <div
                style={{
                  marginTop: 24,
                  paddingTop: 16,
                  borderTop: '1px solid var(--border-hairline)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <button
                  type="button"
                  className="btn"
                  disabled={index === 0}
                  onClick={() => setIndex((i) => Math.max(0, i - 1))}
                >
                  <ArrowLeft size={14} />
                  <span>Previous</span>
                </button>

                {index < pack.questions.length - 1 ? (
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => setIndex((i) => Math.min(pack.questions.length - 1, i + 1))}
                  >
                    <span>Next</span>
                    <ArrowRight size={14} />
                  </button>
                ) : (
                  <button type="button" className="btn btn-emerald" onClick={() => setPhase('confirm')}>
                    <CheckCircle2 size={15} />
                    <span>Review &amp; Submit</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Submit Confirmation — Proctor returns briefly */}
        {phase === 'confirm' && (
          <div className="surface-card" style={{ padding: 28 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 14 }}>
              <div>
                <div className="eyebrow">Submit Paper</div>
                <h1 style={{ margin: '6px 0 4px', fontSize: '1.4rem' }}>Ready for auto-scoring?</h1>
                <p className="small muted" style={{ margin: 0 }}>
                  You have answered <strong className="mono">{answeredCount}/{pack.questions.length}</strong> questions.
                </p>
              </div>
              <DeskAvatar role="proctor" size={44} showLabel note="Handing sheet to Examiner desk" />
            </div>

            <div style={{ marginTop: 22, display: 'flex', justifyContent: 'space-between', gap: 10 }}>
              <button type="button" className="btn" onClick={() => setPhase('active')}>
                <ArrowLeft size={14} />
                <span>Return to Questions</span>
              </button>
              <button type="button" className="btn btn-emerald" onClick={handleSubmit}>
                <CheckCircle2 size={15} />
                <span>Submit &amp; Score Now</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}

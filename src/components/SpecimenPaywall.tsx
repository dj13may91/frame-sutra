import { CheckCircle2, FileText, Lock, Play, Unlock, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useStudy } from '../state/StudyContext';
import type { TestPack } from '../types/schema';
import { DeskAvatar } from './avatars/AvatarRegistry';
import { MathText } from './MathText';

interface SpecimenPaywallProps {
  pack: TestPack;
}

export function SpecimenPaywall({ pack }: SpecimenPaywallProps) {
  const { isPackUnlocked, unlockPack } = useStudy();
  const unlocked = isPackUnlocked(pack.id);

  const [selected, setSelected] = useState<number | null>(null);
  const [checked, setChecked] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (modalOpen && !dialog.open) dialog.showModal();
    if (!modalOpen && dialog.open) dialog.close();
  }, [modalOpen]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const onClose = () => setModalOpen(false);
    dialog.addEventListener('close', onClose);
    return () => dialog.removeEventListener('close', onClose);
  }, []);

  const q = pack.specimen_question;
  const isCorrect = selected === q.correct_index;

  return (
    <section className="surface-card" style={{ padding: 24 }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          flexWrap: 'wrap',
          gap: 14,
        }}
      >
        <div>
          <div className="eyebrow">
            {unlocked ? (
              <>
                <Unlock size={13} color="var(--track-emerald)" />
                <span>Study Pass Active · Auto-Scored Pack</span>
              </>
            ) : (
              <>
                <Lock size={13} color="var(--express-amber)" />
                <span>Specimen-First Test Pack</span>
              </>
            )}
          </div>
          <h2 className="section-title" style={{ marginTop: 6 }}>
            {pack.title}
          </h2>
          <p className="small muted" style={{ margin: '4px 0 0' }}>
            {pack.subtitle}
          </p>
        </div>

        <div style={{ textAlign: 'right' }}>
          <div className="mono" style={{ fontSize: '1.35rem', fontWeight: 700 }}>
            ₹{pack.price_inr}
          </div>
          <div className="small muted">One-time · Full academic year</div>
        </div>
      </div>

      <div className="coord-rule" style={{ margin: '20px 0' }} />

      <div className="grid-2" style={{ alignItems: 'start' }}>
        {/* Left: Live Interactive Specimen Question */}
        <div className="surface-paper" style={{ padding: 18 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <span className="pill pill-amber mono" style={{ fontSize: '0.7rem' }}>
              LIVE SPECIMEN · 1 OF {pack.question_count}
            </span>
            <span className="mono small muted">{q.concept_tag}</span>
          </div>

          <p style={{ margin: '0 0 14px', fontWeight: 500, fontSize: '0.96rem' }}>
            <MathText text={q.prompt} />
          </p>

          <div style={{ display: 'grid', gap: 8 }}>
            {q.options.map((opt, idx) => {
              const chosen = selected === idx;
              let borderColor = 'var(--border-hairline)';
              let bg = 'var(--bg-card)';
              if (checked && idx === q.correct_index) {
                borderColor = 'var(--track-emerald)';
                bg = 'var(--track-emerald-soft)';
              } else if (checked && chosen && !isCorrect) {
                borderColor = 'var(--danger)';
                bg = 'var(--danger-soft)';
              } else if (chosen) {
                borderColor = 'var(--accent-primary)';
                bg = 'var(--accent-primary-soft)';
              }

              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    setSelected(idx);
                    setChecked(false);
                  }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    padding: '9px 12px',
                    borderRadius: 9,
                    border: `1px solid ${borderColor}`,
                    background: bg,
                    textAlign: 'left',
                    fontSize: '0.9rem',
                  }}
                >
                  <span className="mono" style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--ink-muted)' }}>
                    {String.fromCharCode(65 + idx)}
                  </span>
                  <MathText text={opt} />
                </button>
              );
            })}
          </div>

          <div style={{ marginTop: 12, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
            <button
              type="button"
              className="btn btn-sm"
              disabled={selected === null}
              onClick={() => setChecked(true)}
            >
              Check Specimen
            </button>
            {checked && (
              <span
                className="small"
                style={{
                  fontWeight: 600,
                  color: isCorrect ? 'var(--track-emerald)' : 'var(--danger)',
                }}
              >
                {isCorrect ? 'Exact match.' : 'Not quite — see key below.'}
              </span>
            )}
          </div>

          {checked && (
            <div
              style={{
                marginTop: 12,
                padding: 12,
                borderRadius: 8,
                background: 'var(--bg-card)',
                border: '1px solid var(--border-hairline)',
                fontSize: '0.84rem',
              }}
            >
              <MathText text={q.explanation} />
            </div>
          )}
        </div>

        {/* Right: Crisp Contents Sheet + Study Pass Desk */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="surface-paper" style={{ padding: 18 }}>
            <div className="eyebrow" style={{ marginBottom: 10 }}>Contents Sheet</div>
            <div
              className="tabular"
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(3, 1fr)',
                gap: 8,
                marginBottom: 14,
              }}
            >
              <div style={{ padding: 10, borderRadius: 8, background: 'var(--bg-card)', border: '1px solid var(--border-hairline)' }}>
                <div className="mono" style={{ fontWeight: 700 }}>{pack.question_count} Qs</div>
                <div style={{ fontSize: '0.72rem', color: 'var(--ink-muted)' }}>Auto-scored</div>
              </div>
              <div style={{ padding: 10, borderRadius: 8, background: 'var(--bg-card)', border: '1px solid var(--border-hairline)' }}>
                <div className="mono" style={{ fontWeight: 700 }}>{pack.duration_min}m</div>
                <div style={{ fontSize: '0.72rem', color: 'var(--ink-muted)' }}>Paced test</div>
              </div>
              <div style={{ padding: 10, borderRadius: 8, background: 'var(--bg-card)', border: '1px solid var(--border-hairline)' }}>
                <div className="mono" style={{ fontWeight: 700 }}>{pack.included_pdfs.length} PDFs</div>
                <div style={{ fontSize: '0.72rem', color: 'var(--ink-muted)' }}>Printable</div>
              </div>
            </div>

            <ul style={{ margin: 0, padding: 0, listStyle: 'none', display: 'grid', gap: 8 }}>
              {pack.included_pdfs.map((item) => (
                <li key={item} className="small" style={{ display: 'flex', alignItems: 'flex-start', gap: 8 }}>
                  <FileText size={15} color="var(--accent-primary)" style={{ marginTop: 2, flexShrink: 0 }} />
                  <span>{item}</span>
                </li>
              ))}
              <li className="small" style={{ display: 'flex', alignItems: 'flex-start', gap: 8 }}>
                <CheckCircle2 size={15} color="var(--track-emerald)" style={{ marginTop: 2, flexShrink: 0 }} />
                <span>Missed questions deep-link straight to the exact lesson timestamp</span>
              </li>
            </ul>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 12,
              padding: '12px 14px',
              borderRadius: 12,
              border: '1px solid var(--border-hairline)',
              background: 'var(--bg-paper)',
            }}
          >
            <DeskAvatar role="bursar" variant="bust" size={42} showLabel note="Calm receipt · No auto-renewal" />
            {unlocked ? (
              <Link to={`/tests/${pack.slug}/attempt`} className="btn btn-emerald">
                <Play size={14} />
                <span>Start Auto-Scored Test</span>
              </Link>
            ) : (
              <button type="button" className="btn btn-primary" onClick={() => setModalOpen(true)}>
                Unlock Pack · ₹{pack.price_inr}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Simulated v1 Study Pass Unlock Dialog */}
      <dialog
        ref={dialogRef}
        className="fs-dialog"
        aria-labelledby="bursar-unlock-title"
        {...({ closedby: 'any' } as Record<string, string>)}
      >
        <div style={{ padding: 24 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
            <div>
              <div className="eyebrow">Study Pass Desk · v1 Prototype Checkout</div>
              <h1 id="bursar-unlock-title" style={{ margin: '6px 0 0', fontSize: '1.25rem' }}>
                {pack.title}
              </h1>
            </div>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setModalOpen(false)} aria-label="Close">
              <X size={16} />
            </button>
          </div>

          <p className="small muted" style={{ marginTop: 10 }}>
            In this UI-first v1 prototype, unlocking records a local Study Pass entitlement in your browser so you can
            test the full auto-scored runner, Examiner attempt report, and Account ledger end-to-end.
          </p>

          <div className="surface-paper" style={{ padding: 14, marginTop: 14, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <div style={{ fontWeight: 600 }}>One-time Chapter Pack</div>
              <div className="small muted">Deterministic auto-scoring + {pack.included_pdfs.length} printable PDFs</div>
            </div>
            <div className="mono" style={{ fontSize: '1.2rem', fontWeight: 700 }}>₹{pack.price_inr}</div>
          </div>

          <div style={{ marginTop: 20, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            <DeskAvatar role="bursar" variant="bust" size={40} showLabel note="Simulated receipt issued immediately" />
            <div style={{ display: 'flex', gap: 8 }}>
              <button type="button" className="btn" onClick={() => setModalOpen(false)}>
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  unlockPack(pack.id);
                  setModalOpen(false);
                }}
              >
                Confirm Simulated Unlock
              </button>
            </div>
          </div>
        </div>
      </dialog>
    </section>
  );
}

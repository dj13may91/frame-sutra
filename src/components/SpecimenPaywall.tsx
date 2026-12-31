import { CheckCircle2, FileText, Lock, Play, Unlock, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { formatDuration, getLessonBySlug } from '../data/seed';
import { useStudy } from '../state/StudyContext';
import type { TestPack } from '../types/schema';
import { DeskAvatar } from './avatars/AvatarRegistry';
import { MathText } from './MathText';
import { PriceTag } from './PriceTag';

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
                <Unlock size={13} color="var(--track-emerald)" aria-hidden="true" />
                <span>Pack unlocked · Auto-scored test</span>
              </>
            ) : (
              <>
                <Lock size={13} color="var(--express-amber)" aria-hidden="true" />
                <span>Optional test pack · Try a Quick Concept Check</span>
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

        <PriceTag priceInr={pack.price_inr} variant="stacked" suffix="No card required" />
      </div>

      <div className="coord-rule" style={{ margin: '20px 0' }} />

      <div className="grid-2" style={{ alignItems: 'start' }}>
        {/* Left: Quick Concept Check */}
        <div className="surface-paper" style={{ padding: 18 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 10 }}>
            <span className="pill pill-amber" style={{ fontSize: '0.76rem' }}>
              Quick Concept Check · 1 of {pack.question_count}
            </span>
            <span className="small muted">{q.concept_tag}</span>
          </div>

          <p style={{ margin: '0 0 14px', fontWeight: 500, fontSize: '0.98rem' }}>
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
                borderColor = 'var(--ink-primary)';
                bg = 'var(--bg-subtle)';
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
                    padding: '10px 12px',
                    borderRadius: 9,
                    border: `1px solid ${borderColor}`,
                    background: bg,
                    textAlign: 'left',
                    fontSize: '0.92rem',
                  }}
                >
                  <span className="mono" style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--ink-muted)' }}>
                    {String.fromCharCode(65 + idx)}
                  </span>
                  <MathText text={opt} />
                </button>
              );
            })}
          </div>

          <div style={{ marginTop: 12, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
            <button
              type="button"
              className="btn btn-sm"
              disabled={selected === null}
              onClick={() => setChecked(true)}
            >
              Check answer
            </button>
            {checked && (
              <span
                className="small"
                style={{
                  fontWeight: 600,
                  color: isCorrect ? 'var(--track-emerald)' : 'var(--danger)',
                }}
              >
                {isCorrect ? 'Correct!' : 'Not quite — see explanation below.'}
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
                fontSize: '0.88rem',
                display: 'grid',
                gap: 10,
              }}
            >
              <div>
                <MathText text={q.explanation} />
              </div>
              {!isCorrect && (() => {
                const remLesson = getLessonBySlug(q.remediation_lesson_slug);
                const watchLabel = remLesson
                  ? `Watch ${remLesson.code}: ${remLesson.title} · ${formatDuration(q.remediation_time_sec)}`
                  : `Watch ${formatDuration(q.remediation_time_sec)} in the lesson`;
                return (
                  <div>
                    <Link
                      to={`/watch/${q.remediation_lesson_slug}?t=${q.remediation_time_sec}&autoplay=1`}
                      className="btn btn-sm"
                      style={{ borderColor: 'var(--express-amber)' }}
                    >
                      <Play size={13} color="var(--express-amber)" aria-hidden="true" />
                      <span>{watchLabel} →</span>
                    </Link>
                  </div>
                );
              })()}
            </div>
          )}
        </div>

        {/* Right: What's Included + Unlock */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="surface-paper" style={{ padding: 18 }}>
            <div className="eyebrow" style={{ marginBottom: 10 }}>What you get</div>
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
                <div style={{ fontSize: '0.76rem', color: 'var(--ink-muted)' }}>Auto-scored</div>
              </div>
              <div style={{ padding: 10, borderRadius: 8, background: 'var(--bg-card)', border: '1px solid var(--border-hairline)' }}>
                <div className="mono" style={{ fontWeight: 700 }}>{pack.duration_min}m</div>
                <div style={{ fontSize: '0.76rem', color: 'var(--ink-muted)' }}>Timed test</div>
              </div>
              <div style={{ padding: 10, borderRadius: 8, background: 'var(--bg-card)', border: '1px solid var(--border-hairline)' }}>
                <div className="mono" style={{ fontWeight: 700 }}>{pack.included_pdfs.length} PDFs</div>
                <div style={{ fontSize: '0.76rem', color: 'var(--ink-muted)' }}>Printable</div>
              </div>
            </div>

            <ul style={{ margin: 0, padding: 0, listStyle: 'none', display: 'grid', gap: 8 }}>
              {pack.included_pdfs.map((item) => (
                <li key={item} className="small" style={{ display: 'flex', alignItems: 'flex-start', gap: 8 }}>
                  <FileText size={15} color="var(--accent-primary)" style={{ marginTop: 2, flexShrink: 0 }} aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
              <li className="small" style={{ display: 'flex', alignItems: 'flex-start', gap: 8 }}>
                <CheckCircle2 size={15} color="var(--track-emerald)" style={{ marginTop: 2, flexShrink: 0 }} aria-hidden="true" />
                <span>Every wrong answer links straight to the exact second in the lesson</span>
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
              padding: '14px 16px',
              borderRadius: 12,
              border: '1px solid var(--border-hairline)',
              background: 'var(--bg-paper)',
            }}
          >
            <DeskAvatar
              role="bursar"
              variant="bust"
              size={44}
              showLabel
              note="Valid for the full academic year · 7-day refund policy"
            />
            {unlocked ? (
              <Link to={`/tests/${pack.slug}/attempt`} className="btn btn-emerald">
                <Play size={14} aria-hidden="true" />
                <span>Start chapter test</span>
              </Link>
            ) : (
              <button type="button" className="btn btn-primary" onClick={() => setModalOpen(true)}>
                Unlock pack free
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Pack Unlock Dialog */}
      <dialog
        ref={dialogRef}
        className="fs-dialog"
        aria-labelledby="pack-unlock-title"
        {...({ closedby: 'any' } as Record<string, string>)}
      >
        <div style={{ padding: 24 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
            <div>
              <div className="eyebrow">Chapter test pack</div>
              <h2 id="pack-unlock-title" style={{ margin: '6px 0 0', fontSize: '1.25rem' }}>
                {pack.title}
              </h2>
            </div>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setModalOpen(false)} aria-label="Close">
              <X size={16} aria-hidden="true" />
            </button>
          </div>

          <p className="small muted" style={{ marginTop: 10 }}>
            Instant access to the auto-scored test, timestamped test report, and printable solution PDFs.
          </p>

          <div className="surface-paper" style={{ padding: 14, marginTop: 14, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
            <div>
              <div style={{ fontWeight: 600 }}>Chapter test pack</div>
              <div className="small muted">Auto-scored test + {pack.included_pdfs.length} printable PDFs</div>
            </div>
            <PriceTag priceInr={pack.price_inr} variant="inline" />
          </div>

          <div style={{ marginTop: 20, display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <button type="button" className="btn" onClick={() => setModalOpen(false)}>
              Cancel
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                void unlockPack(pack.id);
                setModalOpen(false);
              }}
            >
              Unlock free now
            </button>
          </div>
        </div>
      </dialog>
    </section>
  );
}

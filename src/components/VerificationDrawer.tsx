import { CheckCircle2, ShieldCheck, X } from 'lucide-react';
import { useEffect, useRef } from 'react';
import type { Chapter } from '../types/schema';
import { DeskAvatar } from './avatars/AvatarRegistry';

interface VerificationDrawerProps {
  open: boolean;
  onClose: () => void;
  chapter: Chapter;
}

export function VerificationDrawer({ open, onClose, chapter }: VerificationDrawerProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const handleClose = () => onClose();
    dialog.addEventListener('close', handleClose);
    return () => dialog.removeEventListener('close', handleClose);
  }, [onClose]);

  return (
    <dialog
      ref={dialogRef}
      className="fs-dialog"
      aria-labelledby="verification-receipt-title"
      {...({ closedby: 'any' } as Record<string, string>)}
    >
      <div style={{ padding: 22 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
          <div>
            <div className="eyebrow">
              <ShieldCheck size={14} color="var(--track-emerald)" />
              <span>Verification Receipt</span>
            </div>
            <h1 id="verification-receipt-title" style={{ margin: '6px 0 0', fontSize: '1.25rem', fontWeight: 700 }}>
              Human-Verified Curriculum
            </h1>
          </div>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClose} aria-label="Close receipt">
            <X size={16} />
          </button>
        </div>

        <p className="small muted" style={{ marginTop: 10 }}>
          Frame Sutra lessons are presented by illustrated avatars for visual clarity, while every syllabus mapping,
          coordinate diagram, and worked answer key is reviewed by a human subject checker.
        </p>

        <div className="coord-rule" style={{ margin: '18px 0' }} />

        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div className="surface-paper" style={{ padding: 14 }}>
            <div className="eyebrow" style={{ marginBottom: 4 }}>Textbook Edition Tag</div>
            <div style={{ fontWeight: 600, fontSize: '0.92rem' }}>{chapter.edition_tag}</div>
          </div>

          <div className="surface-paper" style={{ padding: 14 }}>
            <div className="eyebrow" style={{ marginBottom: 4 }}>Diagram-Redraw Note</div>
            <div className="small">{chapter.diagram_note}</div>
          </div>

          <div className="surface-paper" style={{ padding: 14 }}>
            <div className="eyebrow" style={{ marginBottom: 4 }}>Worked-Solution Check</div>
            <div className="small">{chapter.worked_solution_note}</div>
          </div>
        </div>

        <div
          style={{
            marginTop: 18,
            paddingTop: 16,
            borderTop: '1px solid var(--border-hairline)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 12,
          }}
        >
          <DeskAvatar role="examiner" size={42} showLabel note="Signed off · Key & diagram check" />
          <span className="pill pill-emerald mono" style={{ fontSize: '0.72rem' }}>
            <CheckCircle2 size={13} />
            <span>CH0{chapter.number} CHECKED</span>
          </span>
        </div>
      </div>
    </dialog>
  );
}

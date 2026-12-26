import { CheckCircle2, ShieldCheck, X } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { pad2 } from '../data/seed';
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
              <ShieldCheck size={14} color="var(--track-emerald)" aria-hidden="true" />
              <span>Content review</span>
            </div>
            <h2 id="verification-receipt-title" style={{ margin: '6px 0 0', fontSize: '1.25rem', fontWeight: 700 }}>
              How this chapter was checked
            </h2>
          </div>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClose} aria-label="Close">
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        <p className="small muted" style={{ marginTop: 10 }}>
          Lessons are presented by animated guides. Every script, diagram, and worked answer key is written and checked
          by our team against the NCERT textbook before publishing.
        </p>

        <div className="coord-rule" style={{ margin: '18px 0' }} />

        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div className="surface-paper" style={{ padding: 14 }}>
            <div className="eyebrow" style={{ marginBottom: 4 }}>Textbook edition</div>
            <div style={{ fontWeight: 600, fontSize: '0.94rem' }}>{chapter.edition_tag}</div>
          </div>

          <div className="surface-paper" style={{ padding: 14 }}>
            <div className="eyebrow" style={{ marginBottom: 4 }}>Diagrams</div>
            <div className="small">{chapter.diagram_note}</div>
          </div>

          <div className="surface-paper" style={{ padding: 14 }}>
            <div className="eyebrow" style={{ marginBottom: 4 }}>Worked solutions</div>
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
          <DeskAvatar role="examiner" size={42} showLabel note="Diagrams & answer keys reviewed" />
          <span className="pill pill-emerald mono" style={{ fontSize: '0.76rem' }}>
            <CheckCircle2 size={13} aria-hidden="true" />
            <span>CH{pad2(chapter.number)} checked</span>
          </span>
        </div>
      </div>
    </dialog>
  );
}

import { Info, ShieldCheck } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router-dom';

interface HumanVerifiedBadgeProps {
  editionLabel?: string;
  onOpenDetails?: () => void;
  compact?: boolean;
}

export function HumanVerifiedBadge({
  editionLabel = 'Checked against NCERT 2026 Ganita Manjari Part I',
  onOpenDetails,
  compact = false,
}: HumanVerifiedBadgeProps) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const popoverId = useId();

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  return (
    <div className="hv-badge-wrap" ref={wrapRef}>
      <button
        type="button"
        className="hv-badge-btn"
        aria-expanded={open}
        aria-controls={popoverId}
        onClick={() => setOpen((prev) => !prev)}
      >
        <ShieldCheck size={13} aria-hidden="true" />
        <span>Human-verified</span>
        {!compact && <Info size={12} aria-hidden="true" />}
      </button>

      {open && (
        <div id={popoverId} className="hv-popover-panel" role="region" aria-label="Human verification details">
          <div style={{ fontWeight: 700, marginBottom: 4 }}>How lessons &amp; tests are checked</div>
          <p className="muted" style={{ margin: '0 0 8px' }}>
            {editionLabel}. Lessons are presented by animated guides; every script, formula, PDF worksheet, and answer
            key is written and reviewed by our team before publishing.
          </p>
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
            {onOpenDetails ? (
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => {
                  setOpen(false);
                  onOpenDetails();
                }}
              >
                View chapter check details
              </button>
            ) : (
              <Link
                to="/methodology"
                className="btn btn-sm"
                onClick={() => setOpen(false)}
              >
                How we check
              </Link>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

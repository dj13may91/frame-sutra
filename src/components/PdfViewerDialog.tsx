import { ArrowUpRight, Download, FileText, X } from 'lucide-react';
import { useEffect, useRef } from 'react';
import type { Resource } from '../types/schema';

interface PdfViewerDialogProps {
  resource: Resource | null;
  onClose: () => void;
}

export function extractDriveFileId(url: string): string | null {
  const match = url.match(/\/d\/([a-zA-Z0-9_-]+)/);
  return match ? match[1] : null;
}

export function getDrivePreviewUrl(url: string): string {
  const id = extractDriveFileId(url);
  return id ? `https://drive.google.com/file/d/${id}/preview` : url;
}

export function getDriveDownloadUrl(url: string): string {
  const id = extractDriveFileId(url);
  return id ? `https://drive.google.com/uc?export=download&id=${id}` : url;
}

export function PdfViewerDialog({ resource, onClose }: PdfViewerDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (resource) {
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [resource]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => onClose();
    dialog.addEventListener('close', handleClose);

    // Fallback light-dismiss for browsers without closedby="any"
    if (!('closedBy' in HTMLDialogElement.prototype)) {
      let pressedOutside = false;
      const isOutside = (e: PointerEvent) => {
        const r = dialog.getBoundingClientRect();
        return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
      };
      const onDown = (e: PointerEvent) => {
        pressedOutside = isOutside(e);
      };
      const onUp = (e: PointerEvent) => {
        if (pressedOutside && isOutside(e)) dialog.close();
      };
      dialog.addEventListener('pointerdown', onDown);
      dialog.addEventListener('pointerup', onUp);

      return () => {
        dialog.removeEventListener('close', handleClose);
        dialog.removeEventListener('pointerdown', onDown);
        dialog.removeEventListener('pointerup', onUp);
      };
    }

    return () => dialog.removeEventListener('close', handleClose);
  }, [onClose]);

  const previewUrl = resource ? getDrivePreviewUrl(resource.url) : '';
  const downloadUrl = resource ? getDriveDownloadUrl(resource.url) : '';

  return (
    <dialog
      ref={dialogRef}
      className="fs-dialog fs-pdf-dialog"
      aria-labelledby="pdf-viewer-title"
      {...({ closedby: 'any' } as Record<string, string>)}
    >
      {resource && (
        <div className="fs-pdf-dialog-shell">
          <header className="fs-pdf-dialog-header">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
              <span className="pill pill-emerald" style={{ padding: '5px 8px', flexShrink: 0 }}>
                <FileText size={14} />
              </span>
              <div style={{ minWidth: 0 }}>
                <h1
                  id="pdf-viewer-title"
                  style={{
                    margin: 0,
                    fontSize: '1.02rem',
                    fontWeight: 700,
                    lineHeight: 1.25,
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {resource.title}
                </h1>
                <div className="mono" style={{ fontSize: '0.72rem', color: 'var(--ink-muted)', marginTop: 2 }}>
                  {resource.pages_label}
                </div>
              </div>
            </div>

            <div className="fs-pdf-dialog-actions">
              <a
                href={downloadUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-sm btn-emerald"
              >
                <Download size={14} />
                <span>Download PDF</span>
              </a>
              <a
                href={resource.url}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-sm"
              >
                <span>Open in Drive</span>
                <ArrowUpRight size={14} />
              </a>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={onClose}
                aria-label="Close PDF viewer"
                style={{ padding: 7 }}
              >
                <X size={16} />
              </button>
            </div>
          </header>

          <div className="fs-pdf-dialog-body">
            <iframe
              key={previewUrl}
              src={previewUrl}
              title={resource.title}
              allow="autoplay"
            />
          </div>
        </div>
      )}
    </dialog>
  );
}

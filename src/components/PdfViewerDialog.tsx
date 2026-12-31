import { ArrowUpRight, Download, FileText, RefreshCw, WifiOff, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { Resource } from '../types/schema';

interface PdfViewerDialogProps {
  resource: Resource | null;
  onClose: () => void;
}

export function extractDriveFileId(url: string): string | null {
  const match = url.match(/\/file\/d\/([a-zA-Z0-9_-]+)/) ?? url.match(/\/d\/([a-zA-Z0-9_-]+)/);
  return match ? match[1] : null;
}

export function extractDriveFolderId(url: string): string | null {
  const match = url.match(/\/folders\/([a-zA-Z0-9_-]+)/);
  return match ? match[1] : null;
}

export function isDriveFolderUrl(url: string): boolean {
  return Boolean(extractDriveFolderId(url));
}

export function getDrivePreviewUrl(url: string): string {
  const folderId = extractDriveFolderId(url);
  if (folderId) {
    return `https://drive.google.com/embeddedfolderview?id=${folderId}#list`;
  }
  const id = extractDriveFileId(url);
  return id ? `https://drive.google.com/file/d/${id}/preview` : url;
}

export function getDriveDownloadUrl(url: string): string {
  if (isDriveFolderUrl(url)) return url;
  const id = extractDriveFileId(url);
  return id ? `https://drive.google.com/uc?export=download&id=${id}` : url;
}

export function PdfViewerDialog({ resource, onClose }: PdfViewerDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [isOffline, setIsOffline] = useState(() =>
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );
  const [reloadToken, setReloadToken] = useState(0);

  const isFolder = resource ? isDriveFolderUrl(resource.url) : false;
  const previewUrl = resource ? getDrivePreviewUrl(resource.url) : '';
  const downloadUrl = resource ? getDriveDownloadUrl(resource.url) : '';

  useEffect(() => {
    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => {
      setIsOffline(true);
      setIsLoading(false);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  useEffect(() => {
    if (!resource) return;
    const offlineNow = typeof navigator !== 'undefined' ? !navigator.onLine : false;
    setIsOffline(offlineNow);
    setHasError(false);
    setIsLoading(!offlineNow);
  }, [resource, previewUrl, reloadToken]);

  useEffect(() => {
    if (!resource || !isLoading || isOffline || hasError) return;
    const timer = window.setTimeout(() => {
      setIsLoading(false);
      setHasError(true);
    }, 10000);
    return () => window.clearTimeout(timer);
  }, [resource, isLoading, isOffline, hasError]);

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

  const showFallbackOverlay = isOffline || hasError;

  const handleRetry = () => {
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setIsOffline(true);
      setIsLoading(false);
      return;
    }
    setIsOffline(false);
    setHasError(false);
    setIsLoading(true);
    setReloadToken((n) => n + 1);
  };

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
                <FileText size={14} aria-hidden="true" />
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
                <div className="mono" style={{ fontSize: '0.78rem', color: 'var(--ink-muted)', marginTop: 2 }}>
                  {resource.pages_label}
                </div>
              </div>
            </div>

            <div className="fs-pdf-dialog-actions">
              {!isFolder && (
                <a
                  href={downloadUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-sm btn-emerald"
                >
                  <Download size={14} aria-hidden="true" />
                  <span>Download PDF</span>
                </a>
              )}
              <a
                href={resource.url}
                target="_blank"
                rel="noopener noreferrer"
                className={`btn btn-sm ${isFolder ? 'btn-emerald' : ''}`}
              >
                <span>{isFolder ? 'Open Folder in Drive' : 'Open in Drive'}</span>
                <ArrowUpRight size={14} aria-hidden="true" />
              </a>
              <button
                type="button"
                className="btn btn-ghost btn-sm icon-btn fs-dialog-close"
                onClick={onClose}
                aria-label="Close PDF viewer"
              >
                <X size={16} aria-hidden="true" />
              </button>
            </div>
          </header>

          <div className="fs-pdf-dialog-body" aria-busy={isLoading}>
            {isLoading && !showFallbackOverlay && (
              <div className="fs-pdf-loading" role="status" aria-label="Loading PDF preview">
                <div className="fs-pdf-skeleton-page" aria-hidden="true">
                  <div className="skeleton-shimmer fs-pdf-skeleton-bar" style={{ width: '48%', height: 18 }} />
                  <div className="skeleton-shimmer fs-pdf-skeleton-bar" style={{ width: '92%' }} />
                  <div className="skeleton-shimmer fs-pdf-skeleton-bar" style={{ width: '84%' }} />
                  <div className="skeleton-shimmer fs-pdf-skeleton-bar" style={{ width: '68%' }} />
                  <div className="skeleton-shimmer" style={{ flex: 1, minHeight: 140, marginTop: 6 }} />
                  <div className="skeleton-shimmer fs-pdf-skeleton-bar" style={{ width: '76%' }} />
                </div>
                <span className="small muted">Loading PDF preview…</span>
              </div>
            )}

            {showFallbackOverlay && (
              <div className="fs-pdf-error" role="alert">
                <div className="surface-card fs-pdf-error-card">
                  <span className="pill pill-amber">
                    <WifiOff size={14} aria-hidden="true" />
                    <span>{isOffline ? 'Offline mode' : 'Preview taking longer than expected'}</span>
                  </span>
                  <p className="small muted" style={{ margin: 0 }}>
                    If the PDF preview doesn&apos;t load on your network, open or download it directly below.
                  </p>
                  <div className="fs-pdf-dialog-fallback-actions" style={{ justifyContent: 'center' }}>
                    <a
                      href={downloadUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-sm btn-emerald"
                    >
                      <Download size={14} aria-hidden="true" />
                      <span>Download PDF</span>
                    </a>
                    <a
                      href={resource.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-sm"
                    >
                      <span>Open in Drive</span>
                      <ArrowUpRight size={14} aria-hidden="true" />
                    </a>
                    <button type="button" className="btn btn-sm btn-ghost" onClick={handleRetry}>
                      <RefreshCw size={14} aria-hidden="true" />
                      <span>Retry preview</span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {!isOffline && (
              <iframe
                key={`${previewUrl}-${reloadToken}`}
                src={previewUrl}
                title={resource.title}
                allow="autoplay"
                onLoad={() => {
                  setIsLoading(false);
                  setHasError(false);
                }}
                onError={() => {
                  setIsLoading(false);
                  setHasError(true);
                }}
              />
            )}
          </div>

          <footer className="fs-pdf-dialog-fallback">
            <p className="small muted" style={{ margin: 0 }}>
              If the PDF preview doesn&apos;t load on your network, open or download it directly below
            </p>
            <div className="fs-pdf-dialog-fallback-actions">
              <a
                href={downloadUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-sm btn-emerald"
              >
                <Download size={14} aria-hidden="true" />
                <span>Download PDF</span>
              </a>
              <a
                href={resource.url}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-sm"
              >
                <span>Open in Drive</span>
                <ArrowUpRight size={14} aria-hidden="true" />
              </a>
            </div>
          </footer>
        </div>
      )}
    </dialog>
  );
}

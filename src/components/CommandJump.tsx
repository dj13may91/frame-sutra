import { ArrowUpRight, FileText, PlayCircle, Search, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CHAPTERS, COURSES, LESSONS, RESOURCES, formatDuration, pad2 } from '../data/seed';

interface CommandJumpProps {
  open: boolean;
  onClose: () => void;
}

interface JumpItem {
  id: string;
  kind: 'lesson' | 'exercise' | 'pdf' | 'chapter';
  badge: string;
  title: string;
  subtitle: string;
  searchText: string;
  to?: string;
  externalUrl?: string;
}

function buildJumpCatalog(): JumpItem[] {
  const items: JumpItem[] = [];
  const courseById = new Map(COURSES.map((c) => [c.id, c]));
  const chapterById = new Map(CHAPTERS.map((c) => [c.id, c]));

  for (const ch of CHAPTERS) {
    const course = courseById.get(ch.course_id);
    items.push({
      id: `ch-${ch.id}`,
      kind: 'chapter',
      badge: `CH${pad2(ch.number)}`,
      title: ch.title,
      subtitle: `${course?.board_edition ?? 'NCERT'} · ${ch.is_published ? 'Published' : 'Upcoming'}`,
      searchText: `${ch.title} ${ch.summary} ${ch.edition_tag} ganita manjari chapter ${ch.number}`.toLowerCase(),
      to: `/chapter/${ch.slug}`,
    });
  }

  for (const l of LESSONS) {
    const ch = chapterById.get(l.chapter_id);
    items.push({
      id: `les-${l.id}`,
      kind: 'lesson',
      badge: l.code,
      title: l.title,
      subtitle: `Ch ${ch?.number ?? 1} · ${formatDuration(l.duration_sec)} · ${l.concepts.slice(0, 3).join(', ')}`,
      searchText: `${l.code} ${l.title} ${l.concepts.join(' ')} ${ch?.title ?? ''} ${ch?.edition_tag ?? ''}`.toLowerCase(),
      to: `/watch/${l.slug}`,
    });

    for (const mark of l.chapters_json) {
      if (mark.exercise_ref) {
        items.push({
          id: `ex-${l.id}-${mark.time_sec}`,
          kind: 'exercise',
          badge: mark.exercise_ref,
          title: mark.label,
          subtitle: `${l.code} · Jump to ${formatDuration(mark.time_sec)}`,
          searchText: `${mark.exercise_ref} ${mark.label} ${l.code} ${l.title} exercise`.toLowerCase(),
          to: `/watch/${l.slug}?t=${mark.time_sec}`,
        });
      }
    }
  }

  for (const r of RESOURCES) {
    items.push({
      id: `pdf-${r.id}`,
      kind: 'pdf',
      badge: r.access_tier === 'free' ? 'FREE PDF' : 'PACK PDF',
      title: r.title,
      subtitle: `${r.subtitle} · ${r.pages_label}`,
      searchText: `${r.title} ${r.subtitle} ${r.type} pdf mindmap worksheet test`.toLowerCase(),
      externalUrl: r.url,
    });
  }

  return items;
}

const STATIC_CATALOG: JumpItem[] = buildJumpCatalog();

export function CommandJump({ open, onClose }: CommandJumpProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const navigate = useNavigate();

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return STATIC_CATALOG.slice(0, 10);
    return STATIC_CATALOG.filter((item) => item.searchText.includes(q)).slice(0, 12);
  }, [query]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query, open]);

  useEffect(() => {
    itemRefs.current[activeIndex]?.scrollIntoView?.({ block: 'nearest' });
  }, [activeIndex]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open) {
      if (!dialog.open) dialog.showModal();
      setQuery('');
      setActiveIndex(0);
      setTimeout(() => inputRef.current?.focus(), 20);
    } else if (dialog.open) {
      dialog.close();
    }
  }, [open]);

  // Fallback click-outside for browsers without closedby="any"
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const onCloseEvent = () => onClose();
    dialog.addEventListener('close', onCloseEvent);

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
      dialog.removeEventListener('close', onCloseEvent);
      dialog.removeEventListener('pointerdown', onDown);
      dialog.removeEventListener('pointerup', onUp);
    };
  }, [onClose]);

  const handleSelect = (item: JumpItem) => {
    onClose();
    if (item.to) {
      navigate(item.to);
    } else if (item.externalUrl) {
      window.open(item.externalUrl, '_blank', 'noopener,noreferrer');
    }
  };

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (filtered.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % filtered.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev - 1 + filtered.length) % filtered.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const target = filtered[activeIndex] ?? filtered[0];
      if (target) handleSelect(target);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      className="fs-dialog"
      aria-labelledby="jump-dialog-title"
      {...({ closedby: 'any' } as Record<string, string>)}
    >
      <div style={{ padding: '14px 16px', borderBottom: '1px solid var(--border-hairline)', display: 'flex', alignItems: 'center', gap: 10 }}>
        <Search size={17} color="var(--ink-muted)" />
        <h2 id="jump-dialog-title" style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)' }}>
          Search lessons, exercises, and PDFs
        </h2>
        <input
          ref={inputRef}
          type="search"
          role="combobox"
          aria-expanded={filtered.length > 0}
          aria-controls="command-jump-listbox"
          aria-autocomplete="list"
          aria-activedescendant={filtered[activeIndex] ? `jump-opt-${filtered[activeIndex].id}` : undefined}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={handleInputKeyDown}
          placeholder="Search lessons, exercises, chapters, or PDFs…"
          aria-label="Search lessons, codes, exercises, concepts, and PDFs"
          style={{
            flex: 1,
            border: 'none',
            outline: 'none',
            background: 'transparent',
            fontSize: '0.96rem',
          }}
        />
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={onClose}
          aria-label="Close jump search"
          style={{ padding: 6 }}
        >
          <X size={16} />
        </button>
      </div>

      <div style={{ padding: '10px 12px 14px', maxHeight: 400, overflowY: 'auto' }}>
        {filtered.length === 0 ? (
          <div style={{ padding: '28px 12px', textAlign: 'center', color: 'var(--ink-muted)', fontSize: '0.9rem' }}>
            No matching lesson, exercise, or PDF for “{query}”.
          </div>
        ) : (
          <div
            id="command-jump-listbox"
            role="listbox"
            aria-label="Search results"
            style={{ display: 'flex', flexDirection: 'column', gap: 4 }}
          >
            {filtered.map((item, idx) => (
              <button
                key={item.id}
                id={`jump-opt-${item.id}`}
                ref={(el) => {
                  itemRefs.current[idx] = el;
                }}
                type="button"
                role="option"
                aria-selected={idx === activeIndex}
                onClick={() => handleSelect(item)}
                onMouseMove={() => {
                  if (activeIndex !== idx) setActiveIndex(idx);
                }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 12,
                  width: '100%',
                  textAlign: 'left',
                  padding: '10px 12px',
                  borderRadius: 10,
                  border: idx === activeIndex ? '1px solid var(--border-strong)' : '1px solid transparent',
                  background: idx === activeIndex ? 'var(--bg-subtle)' : 'transparent',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
                  <span
                    className="mono"
                    style={{
                      fontSize: '0.72rem',
                      fontWeight: 600,
                      padding: '3px 7px',
                      borderRadius: 6,
                      background:
                        item.kind === 'pdf'
                          ? 'var(--express-amber-soft)'
                          : item.kind === 'exercise'
                          ? 'var(--track-emerald-soft)'
                          : 'var(--accent-primary-soft)',
                      color:
                        item.kind === 'pdf'
                          ? 'var(--express-amber)'
                          : item.kind === 'exercise'
                          ? 'var(--track-emerald)'
                          : 'var(--accent-primary-ink)',
                      flexShrink: 0,
                    }}
                  >
                    {item.badge}
                  </span>
                  <div style={{ minWidth: 0 }}>
                    <div
                      style={{
                        fontSize: '0.9rem',
                        fontWeight: 600,
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      {item.title}
                    </div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--ink-secondary)' }}>
                      {item.subtitle}
                    </div>
                  </div>
                </div>
                {item.externalUrl ? (
                  <ArrowUpRight size={15} color="var(--ink-muted)" />
                ) : item.kind === 'pdf' ? (
                  <FileText size={15} color="var(--ink-muted)" />
                ) : (
                  <PlayCircle size={15} color="var(--ink-muted)" />
                )}
              </button>
            ))}
          </div>
        )}
      </div>

      <div
        style={{
          padding: '10px 16px',
          borderTop: '1px solid var(--border-hairline)',
          background: 'var(--bg-paper)',
          display: 'flex',
          justifyContent: 'space-between',
          fontSize: '0.76rem',
          color: 'var(--ink-muted)',
        }}
      >
        <span>Try: L04 · 1.2 Q3 · quadrants · Mind Map</span>
        <span className="mono">ESC to close</span>
      </div>
    </dialog>
  );
}

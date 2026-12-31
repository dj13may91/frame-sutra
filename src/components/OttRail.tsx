import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';

interface OttRailProps {
  ariaLabel: string;
  children: ReactNode;
}

/**
 * Horizontal left-right scrollable OTT carousel rail with desktop chevron buttons
 * and native smooth snap-scrolling on mobile/touchpad.
 */
export function OttRail({ ariaLabel, children }: OttRailProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [canLeft, setCanLeft] = useState(false);
  const [canRight, setCanRight] = useState(false);

  const syncButtons = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    setCanLeft(el.scrollLeft > 8);
    setCanRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 8);
  }, []);

  useEffect(() => {
    syncButtons();
    const el = trackRef.current;
    if (!el) return;
    const onResize = () => syncButtons();
    window.addEventListener('resize', onResize, { passive: true });
    return () => window.removeEventListener('resize', onResize);
  }, [syncButtons, children]);

  const scrollByPage = (dir: -1 | 1) => {
    const el = trackRef.current;
    if (!el) return;
    const step = Math.max(280, Math.round(el.clientWidth * 0.78));
    el.scrollBy({ left: dir * step, behavior: 'smooth' });
  };

  return (
    <div className="ott-rail-wrap">
      {canLeft && (
        <button
          type="button"
          className="ott-rail-btn ott-rail-btn-left"
          aria-label={`Scroll ${ariaLabel} left`}
          onClick={() => scrollByPage(-1)}
        >
          <ChevronLeft size={18} aria-hidden="true" />
        </button>
      )}
      <div
        ref={trackRef}
        className="ott-rail"
        role="region"
        aria-label={ariaLabel}
        onScroll={syncButtons}
      >
        {children}
      </div>
      {canRight && (
        <button
          type="button"
          className="ott-rail-btn ott-rail-btn-right"
          aria-label={`Scroll ${ariaLabel} right`}
          onClick={() => scrollByPage(1)}
        >
          <ChevronRight size={18} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

import React, { useEffect, useRef, useState } from 'react';

interface SmoothCollapseProps {
  isOpen: boolean;
  children: React.ReactNode;
  className?: string;
  innerClassName?: string;
  durationMs?: number;
  unmountOnExit?: boolean;
  allowOverflowWhenOpen?: boolean;
}

/**
 * Hardware-friendly, zero-jank collapsible container using native CSS Grid
 * row interpolation (0fr <-> 1fr) paired with GPU-composited opacity & subtle
 * vertical motion. Eliminates JS layout-thrashing and scroll-anchor snapping
 * on both expand and collapse.
 */
export const SmoothCollapse: React.FC<SmoothCollapseProps> = ({
  isOpen,
  children,
  className = '',
  innerClassName = '',
  durationMs = 200,
  unmountOnExit = true,
  allowOverflowWhenOpen = false,
}) => {
  const [shouldRender, setShouldRender] = useState(isOpen);
  const [expanded, setExpanded] = useState(isOpen);
  const [settledOpen, setSettledOpen] = useState(isOpen);

  const raf1Ref = useRef<number | null>(null);
  const raf2Ref = useRef<number | null>(null);
  const timerRef = useRef<number | null>(null);

  const clearPending = () => {
    if (raf1Ref.current !== null) {
      cancelAnimationFrame(raf1Ref.current);
      raf1Ref.current = null;
    }
    if (raf2Ref.current !== null) {
      cancelAnimationFrame(raf2Ref.current);
      raf2Ref.current = null;
    }
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  useEffect(() => {
    clearPending();

    if (isOpen) {
      if (!shouldRender) {
        setShouldRender(true);
        setExpanded(false);
        setSettledOpen(false);
        raf1Ref.current = requestAnimationFrame(() => {
          raf2Ref.current = requestAnimationFrame(() => {
            setExpanded(true);
            timerRef.current = window.setTimeout(() => {
              setSettledOpen(true);
              timerRef.current = null;
            }, durationMs + 16);
          });
        });
      } else {
        raf1Ref.current = requestAnimationFrame(() => {
          setExpanded(true);
          timerRef.current = window.setTimeout(() => {
            setSettledOpen(true);
            timerRef.current = null;
          }, durationMs + 16);
        });
      }
    } else {
      setSettledOpen(false);
      setExpanded(false);
      if (unmountOnExit) {
        timerRef.current = window.setTimeout(() => {
          setShouldRender(false);
          timerRef.current = null;
        }, durationMs + 24);
      }
    }

    return clearPending;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, durationMs, unmountOnExit]);

  if (unmountOnExit && !shouldRender) {
    return null;
  }

  const easing = 'cubic-bezier(0.33, 1, 0.68, 1)';
  const overflowClass =
    allowOverflowWhenOpen && settledOpen && expanded
      ? 'overflow-visible'
      : 'overflow-hidden';

  return (
    <div
      aria-hidden={!isOpen}
      className={`grid ${className}`}
      style={{
        gridTemplateRows: expanded ? '1fr' : '0fr',
        opacity: expanded ? 1 : 0,
        transition: `grid-template-rows ${durationMs}ms ${easing}, opacity ${Math.max(
          140,
          durationMs - 20
        )}ms ${easing}`,
        overflowAnchor: 'none',
        contain: allowOverflowWhenOpen && settledOpen ? undefined : 'layout style',
        pointerEvents: isOpen ? 'auto' : 'none',
      }}
    >
      <div className={`min-h-0 ${overflowClass}`}>
        <div
          className={innerClassName}
          style={{
            transform: expanded ? 'translate3d(0, 0, 0)' : 'translate3d(0, -4px, 0)',
            transition: `transform ${durationMs}ms ${easing}`,
            willChange: expanded && settledOpen ? 'auto' : 'transform, opacity',
          }}
        >
          {children}
        </div>
      </div>
    </div>
  );
};

import React, { useEffect, useRef, useState } from 'react';
import { formatCurrency } from '../data/defaults';

interface AnimatedCurrencyProps {
  value: number;
  symbol?: string;
  showPlus?: boolean;
  forceMinus?: boolean;
  spaceAfterMinus?: boolean;
  durationMs?: number;
  curve?: 'easeOutQuart' | 'easeOutCubic' | 'easeInOutCubic';
  animateFromZeroOnMount?: boolean;
  replayKey?: string | number;
  className?: string;
  style?: React.CSSProperties;
}

const applyCurve = (
  progress: number,
  curve: 'easeOutQuart' | 'easeOutCubic' | 'easeInOutCubic'
): number => {
  const t = Math.max(0, Math.min(1, progress));
  if (curve === 'easeOutCubic') {
    return 1 - Math.pow(1 - t, 3);
  }
  if (curve === 'easeInOutCubic') {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }
  return 1 - Math.pow(1 - t, 4);
};

/**
 * Smooth 60fps currency counter.
 * - Preserves thousand separators and currency symbol.
 * - Uses tabular numerals and paint containment to eliminate layout shift and lag.
 */
export const AnimatedCurrency: React.FC<AnimatedCurrencyProps> = React.memo(
  ({
    value,
    symbol = '৳',
    showPlus = false,
    forceMinus = false,
    spaceAfterMinus = false,
    durationMs = 540,
    curve = 'easeOutQuart',
    animateFromZeroOnMount = false,
    replayKey,
    className,
    style,
  }) => {
    const initialStart = animateFromZeroOnMount ? 0 : value;
    const [displayValue, setDisplayValue] = useState<number>(initialStart);
    const currentDisplayRef = useRef<number>(initialStart);
    const prevTargetRef = useRef<number>(initialStart);
    const prevReplayKeyRef = useRef<string | number | undefined>(replayKey);
    const isWholeTarget = Number.isInteger(value);

    useEffect(() => {
      const replayTriggered =
        replayKey !== undefined && prevReplayKeyRef.current !== replayKey;
      prevReplayKeyRef.current = replayKey;

      if (!replayTriggered && prevTargetRef.current === value) {
        return;
      }

      const startValue = replayTriggered ? 0 : currentDisplayRef.current;
      const targetValue = value;
      prevTargetRef.current = value;

      if (replayTriggered) {
        currentDisplayRef.current = 0;
        setDisplayValue(0);
      }

      if (Math.abs(targetValue - startValue) < 0.005) {
        currentDisplayRef.current = targetValue;
        setDisplayValue(targetValue);
        return;
      }

      let startTime: number | null = null;
      let rafId = 0;

      const animateFrame = (timestamp: number) => {
        if (startTime === null) {
          startTime = timestamp;
        }
        const elapsed = timestamp - startTime;
        const progress = Math.min(1, elapsed / durationMs);
        const eased = applyCurve(progress, curve);
        const rawNext = startValue + (targetValue - startValue) * eased;
        const nextVal = isWholeTarget
          ? Math.round(rawNext)
          : Math.round(rawNext * 100) / 100;

        if (currentDisplayRef.current !== nextVal) {
          currentDisplayRef.current = nextVal;
          setDisplayValue(nextVal);
        }

        if (progress < 1) {
          rafId = requestAnimationFrame(animateFrame);
        } else {
          currentDisplayRef.current = targetValue;
          setDisplayValue(targetValue);
        }
      };

      rafId = requestAnimationFrame(animateFrame);
      return () => {
        if (rafId) cancelAnimationFrame(rafId);
      };
    }, [value, durationMs, curve, isWholeTarget, replayKey]);

    const formatted = formatCurrency(displayValue, symbol, {
      showPlus,
      forceMinus,
      spaceAfterMinus,
    });

    return (
      <span
        dir="ltr"
        data-no-i18n="true"
        className={className}
        style={{
          fontVariantNumeric: 'tabular-nums',
          unicodeBidi: 'isolate',
          contain: 'layout style',
          ...style,
        }}
      >
        {formatted}
      </span>
    );
  }
);

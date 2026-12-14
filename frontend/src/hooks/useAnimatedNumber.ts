import { useEffect, useRef, useState } from 'react';

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return true;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

interface UseAnimatedNumberOptions {
  /** Animation duration in ms (default: 340ms) */
  duration?: number;
  /** Decimal places to preserve (default: 0) */
  decimals?: number;
}

/**
 * Smoothly interpolates numeric KPI values using requestAnimationFrame
 * with an ease-out cubic curve. Immediately bypasses animation when
 * prefers-reduced-motion is enabled.
 */
export function useAnimatedNumber(
  target: number,
  options: UseAnimatedNumberOptions = {}
): number {
  const { duration = 340, decimals = 0 } = options;
  const safeTarget = Number.isFinite(target) ? target : 0;
  const reduced = prefersReducedMotion();

  const [displayValue, setDisplayValue] = useState<number>(() =>
    reduced ? safeTarget : 0
  );
  const currentRef = useRef<number>(reduced ? safeTarget : 0);

  useEffect(() => {
    if (reduced) {
      currentRef.current = safeTarget;
      return;
    }

    const from = currentRef.current;
    if (from === safeTarget) return;

    const factor = Math.pow(10, decimals);
    const startTime = performance.now();
    let frameId = 0;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / duration);
      // Ease-out cubic: fast takeoff, decisive settle
      const eased = 1 - Math.pow(1 - progress, 3);
      const next = from + (safeTarget - from) * eased;
      const rounded = Math.round(next * factor) / factor;

      currentRef.current = rounded;
      setDisplayValue(rounded);

      if (progress < 1) {
        frameId = requestAnimationFrame(tick);
      } else {
        currentRef.current = safeTarget;
        setDisplayValue(safeTarget);
      }
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [safeTarget, duration, decimals, reduced]);

  return reduced ? safeTarget : displayValue;
}

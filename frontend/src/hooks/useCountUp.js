import { useEffect, useState } from 'react';

/** Animates a numeric target from 0 using an ease-out cubic curve. */
export function useCountUp(target, { duration = 900 } = {}) {
  const numeric = Number(target);
  const safeTarget = Number.isFinite(numeric) ? numeric : 0;
  const [value, setValue] = useState(0);

  useEffect(() => {
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      setValue(safeTarget);
      return undefined;
    }

    if (safeTarget === 0) {
      setValue(0);
      return undefined;
    }

    const decimals = Number.isInteger(safeTarget)
      ? 0
      : Math.min(2, String(safeTarget).split('.')[1]?.length || 1);

    let frameId = 0;
    let startTime = null;

    setValue(0);

    const step = (timestamp) => {
      if (startTime === null) startTime = timestamp;
      const elapsed = timestamp - startTime;
      const progress = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      const next = safeTarget * eased;

      if (progress < 1) {
        setValue(decimals === 0 ? Math.round(next) : Number(next.toFixed(decimals)));
        frameId = requestAnimationFrame(step);
      } else {
        setValue(safeTarget);
      }
    };

    frameId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frameId);
  }, [safeTarget, duration]);

  return value;
}

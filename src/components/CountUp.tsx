import { useEffect, useRef, useState } from 'react';

interface CountUpProps {
  value: number;
  duration?: number;
}

/**
 * Animates a number from its previous value to the new one.
 * With reduced motion enabled, the value jumps immediately.
 */
export function CountUp({ value, duration = 700 }: CountUpProps) {
  const [display, setDisplay] = useState(0);
  const shownRef = useRef(0);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const length = prefersReduced ? 0 : duration;
    const from = shownRef.current;
    const start = performance.now();
    let frame = 0;

    const tick = (now: number) => {
      const t = length === 0 ? 1 : Math.min((now - start) / length, 1);
      const eased = 1 - Math.pow(1 - t, 3);
      const next = Math.round(from + (value - from) * eased);
      shownRef.current = next;
      setDisplay(next);
      if (t < 1) {
        frame = requestAnimationFrame(tick);
      }
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value, duration]);

  return <>{display}</>;
}

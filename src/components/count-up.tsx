"use client";

import { useLayoutEffect, useRef } from "react";
import { formatUsd } from "@/lib/format";

/**
 * Shows a dollar figure and counts it up from zero when it first appears.
 * The final value is always in the server markup, so it reads correctly without JavaScript,
 * for screen readers, and when the visitor prefers reduced motion (no animation then).
 */
export function CountUp({ value, className }: { value: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const start = performance.now();
    const duration = 1100;
    let raf = 0;
    const tick = (now: number) => {
      const t = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - t, 3);
      el.textContent = formatUsd(Math.round(value * eased));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    el.textContent = formatUsd(0);
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      el.textContent = formatUsd(value);
    };
  }, [value]);
  return (
    <span ref={ref} className={className} suppressHydrationWarning>
      {formatUsd(value)}
    </span>
  );
}

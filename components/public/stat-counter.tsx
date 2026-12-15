"use client";

import { useEffect, useRef, useState } from "react";

export function StatItem({
  target,
  suffix = "",
  prefix = "",
  label,
}: {
  target: number;
  suffix?: string;
  prefix?: string;
  label: string;
}) {
  // null = tampilkan angka final (SSR + reduced motion). Saat terlihat di
  // viewport dan animasi diizinkan, angka dihitung naik dari 0 ke target.
  const [animatedVal, setAnimatedVal] = useState<number | null>(null);
  const ref = useRef<HTMLSpanElement>(null);
  const started = useRef(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    if (reduceMotion) return;

    let rafId = 0;
    const duration = 1400;
    const obs = new IntersectionObserver(
      (entries) => {
        if (!entries[0].isIntersecting || started.current) return;
        started.current = true;
        const t0 = performance.now();
        const tick = (t: number) => {
          const p = Math.min((t - t0) / duration, 1);
          if (p < 1) {
            setAnimatedVal(Math.round(target * (1 - Math.pow(1 - p, 3))));
            rafId = requestAnimationFrame(tick);
          } else {
            setAnimatedVal(null);
          }
        };
        rafId = requestAnimationFrame(tick);
      },
      { threshold: 0.4 }
    );
    obs.observe(el);
    return () => {
      obs.disconnect();
      cancelAnimationFrame(rafId);
    };
  }, [target]);

  const shown = animatedVal ?? target;

  return (
    <div className="px-4 py-6 text-center sm:py-8">
      <div className="text-4xl font-bold tracking-tight text-slate-900 tabular-nums sm:text-5xl">
        <span ref={ref}>
          {prefix}
          {shown.toLocaleString("id-ID")}
        </span>
        {suffix && <span className="text-green-700">{suffix}</span>}
      </div>
      <div className="mt-2 text-xs font-medium text-slate-600 sm:text-sm">{label}</div>
    </div>
  );
}

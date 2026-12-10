"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

/** True once the element has scrolled into view. */
export function useInView<T extends Element>(threshold = 0.25, rootMargin = "0px") {
  const ref = useRef<T>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || seen) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setSeen(true);
          io.disconnect();
        }
      },
      { threshold, rootMargin },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [seen, threshold, rootMargin]);
  return { ref, seen };
}

export function Reveal({ children, delay = 0, className = "" }: { children: ReactNode; delay?: number; className?: string }) {
  const { ref, seen } = useInView<HTMLDivElement>();
  return (
    <div
      ref={ref}
      className={`transition-all duration-700 ease-out motion-reduce:transition-none ${seen ? "translate-y-0 opacity-100" : "translate-y-8 opacity-0"} ${className}`}
      style={{ transitionDelay: `${delay}ms` }}
    >
      {children}
    </div>
  );
}

/** Animates a number from 0 to `value` once visible. */
export function CountUp({ value, format, ms = 1400 }: { value: number; format: (n: number) => string; ms?: number }) {
  // Start counting just before the number scrolls in, so it never sits at $0.00 on screen.
  const { ref, seen } = useInView<HTMLSpanElement>(0, "0px 0px 20% 0px");
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!seen) return;
    const duration = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : ms;
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const p = duration === 0 ? 1 : Math.min(1, (now - start) / duration);
      setN(value * (1 - Math.pow(1 - p, 3)));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [seen, value, ms]);
  return <span ref={ref}>{format(n)}</span>;
}

/** Small mono label used as section chrome. */
export function Hud({ children }: { children: ReactNode }) {
  return <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-[#8a877f]">{children}</p>;
}

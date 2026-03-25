"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { cn } from "@/lib/utils";

interface AnimatedCounterProps {
  from?: number;
  to: number;
  duration?: number;
  delay?: number;
  prefix?: string;
  suffix?: string;
  className?: string;
  decimals?: number;
}

export function AnimatedCounter({ from = 0, to, duration = 2, delay = 0, prefix = "", suffix = "", className, decimals = 0 }: AnimatedCounterProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const hasAnimated = useRef(false);

  useEffect(() => {
    if (!ref.current) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !hasAnimated.current) {
          hasAnimated.current = true;
          const obj = { val: from };
          gsap.to(obj, {
            val: to,
            duration,
            delay,
            ease: "power2.out",
            onUpdate: () => {
              if (ref.current) {
                ref.current.textContent = `${prefix}${obj.val.toFixed(decimals).replace(/\B(?=(\d{3})+(?!\d))/g, ",")}${suffix}`;
              }
            },
          });
        }
      },
      { threshold: 0.1 }
    );
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [from, to, duration, delay, prefix, suffix, decimals]);

  return <span ref={ref} className={cn("tabular-nums", className)}>{prefix}{from}{suffix}</span>;
}

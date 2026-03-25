"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { cn } from "@/lib/utils";

interface StaggeredListProps {
  children: React.ReactNode[];
  className?: string;
  stagger?: number;
  delay?: number;
}

export function StaggeredList({ children, className, stagger = 0.08, delay = 0 }: StaggeredListProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!ref.current) return;
    const items = ref.current.children;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          gsap.fromTo(items, { opacity: 0, y: 20 }, { opacity: 1, y: 0, stagger, delay, duration: 0.5, ease: "power3.out" });
          observer.disconnect();
        }
      },
      { threshold: 0.1 }
    );
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [stagger, delay]);

  return (
    <div ref={ref} className={cn(className)}>
      {children.map((child, i) => (
        <div key={i} style={{ opacity: 0 }}>{child}</div>
      ))}
    </div>
  );
}

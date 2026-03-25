"use client";

import { cn } from "@/lib/utils";

interface RippleProps {
  className?: string;
  mainCircleSize?: number;
  numCircles?: number;
}

export function Ripple({ className, mainCircleSize = 210, numCircles = 8 }: RippleProps) {
  return (
    <div className={cn("absolute inset-0 flex items-center justify-center overflow-hidden [mask-image:linear-gradient(to_bottom,white,transparent)]", className)}>
      {Array.from({ length: numCircles }).map((_, i) => {
        const size = mainCircleSize + i * 70;
        const opacity = 1 - i * 0.1;
        const delay = i * 0.06;
        return (
          <div
            key={i}
            className="absolute animate-ripple rounded-full border bg-foreground/5"
            style={{
              width: `${size}px`,
              height: `${size}px`,
              opacity,
              animationDelay: `${delay}s`,
            }}
          />
        );
      })}
    </div>
  );
}

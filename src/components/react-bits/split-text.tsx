"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { cn } from "@/lib/utils";

interface SplitTextProps {
  text: string;
  className?: string;
  delay?: number;
  stagger?: number;
  animateFrom?: "top" | "bottom" | "left" | "right";
}

export function SplitText({ text, className, delay = 0, stagger = 0.03, animateFrom = "bottom" }: SplitTextProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!containerRef.current) return;
    const chars = containerRef.current.querySelectorAll(".split-char");

    const fromVars: gsap.TweenVars = { opacity: 0 };
    if (animateFrom === "bottom") fromVars.y = 30;
    if (animateFrom === "top") fromVars.y = -30;
    if (animateFrom === "left") fromVars.x = -20;
    if (animateFrom === "right") fromVars.x = 20;

    gsap.fromTo(chars, fromVars, {
      opacity: 1,
      x: 0,
      y: 0,
      stagger,
      delay,
      duration: 0.5,
      ease: "power3.out",
    });
  }, [text, delay, stagger, animateFrom]);

  return (
    <div ref={containerRef} className={cn("inline-flex flex-wrap", className)}>
      {text.split("").map((char, i) => (
        <span key={i} className="split-char opacity-0" style={{ display: char === " " ? "inline" : "inline-block" }}>
          {char === " " ? "\u00A0" : char}
        </span>
      ))}
    </div>
  );
}

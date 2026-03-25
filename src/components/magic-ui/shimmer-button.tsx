"use client";

import React from "react";
import { cn } from "@/lib/utils";

interface ShimmerButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  shimmerColor?: string;
  background?: string;
}

export function ShimmerButton({
  shimmerColor = "#7BC950",
  background = "hsl(130, 40%, 25%)",
  className,
  children,
  ...props
}: ShimmerButtonProps) {
  return (
    <button
      className={cn(
        "group relative overflow-hidden rounded-md px-6 py-3 text-sm font-medium text-white transition-all hover:shadow-[0_0_20px_hsl(130,40%,25%,0.4)]",
        className
      )}
      style={{ background }}
      {...props}
    >
      <div
        className="absolute inset-0 animate-shimmer"
        style={{
          background: `linear-gradient(120deg, transparent 25%, ${shimmerColor}33 50%, transparent 75%)`,
          backgroundSize: "200% 100%",
        }}
      />
      <span className="relative z-10">{children}</span>
    </button>
  );
}

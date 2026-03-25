"use client";

import { Card, CardContent } from "@/components/ui/card";
import { NumberTicker } from "@/components/magic-ui/number-ticker";
import type { LucideIcon } from "lucide-react";

interface StatCardProps {
  label: string;
  value: number;
  prefix?: string;
  suffix?: string;
  icon: LucideIcon;
}

export function StatCard({ label, value, prefix, suffix, icon: Icon }: StatCardProps) {
  return (
    <Card>
      <CardContent className="flex items-center gap-4 p-6">
        <div className="rounded-full bg-primary/10 p-3">
          <Icon className="h-6 w-6 text-primary" />
        </div>
        <div>
          <p className="text-sm text-muted-foreground">{label}</p>
          <p className="text-2xl font-bold">
            <NumberTicker value={value} prefix={prefix} suffix={suffix} />
          </p>
        </div>
      </CardContent>
    </Card>
  );
}

"use client";

import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { BorderBeam } from "@/components/magic-ui/border-beam";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

interface PlanCardProps {
  name: string;
  price: number;
  yearlyPrice?: number;
  interval: string;
  features: readonly string[];
  popular?: boolean;
  yearly?: boolean;
  onSelect?: () => void;
  currentPlan?: boolean;
}

export function PlanCard({ name, price, yearlyPrice, features, popular, yearly, onSelect, currentPlan }: PlanCardProps) {
  const displayPrice = yearly && yearlyPrice ? yearlyPrice : price;
  const displayInterval = yearly ? "year" : "month";
  const savings = yearly && yearlyPrice ? Math.round(100 - (yearlyPrice / (price * 12)) * 100) : 0;

  return (
    <Card className={cn("relative flex flex-col", popular && "border-primary shadow-lg scale-105")}>
      {popular && (
        <Badge className="absolute -top-3 left-1/2 -translate-x-1/2">Most Popular</Badge>
      )}
      <CardHeader className="text-center">
        <CardTitle>{name}</CardTitle>
        <div className="mt-4">
          <span className="text-4xl font-bold">${displayPrice}</span>
          <span className="text-muted-foreground">/{displayInterval}</span>
        </div>
        {yearly && savings > 0 && (
          <Badge variant="secondary" className="mt-2">Save {savings}%</Badge>
        )}
      </CardHeader>
      <CardContent className="flex-1">
        <ul className="space-y-3">
          {features.map((feature) => (
            <li key={feature} className="flex items-center gap-2 text-sm">
              <Check className="h-4 w-4 text-golf-green shrink-0" />
              {feature}
            </li>
          ))}
        </ul>
      </CardContent>
      <CardFooter>
        <Button
          className="w-full"
          variant={popular ? "default" : "outline"}
          onClick={onSelect}
          disabled={currentPlan}
        >
          {currentPlan ? "Current Plan" : "Subscribe"}
        </Button>
      </CardFooter>
      {popular && <BorderBeam size={300} duration={10} />}
    </Card>
  );
}

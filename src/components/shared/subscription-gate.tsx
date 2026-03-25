"use client";

import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useSubscription } from "@/hooks/use-subscription";
import { Spinner } from "@/components/shared/spinner";
import { Lock } from "lucide-react";

interface SubscriptionGateProps {
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

export function SubscriptionGate({ children, fallback }: SubscriptionGateProps) {
  const { isActive, loading } = useSubscription();

  if (loading) return <div className="flex justify-center py-10"><Spinner /></div>;

  if (!isActive) {
    return fallback || (
      <Card className="max-w-md mx-auto text-center p-8">
        <CardContent className="space-y-4 pt-6">
          <Lock className="h-10 w-10 mx-auto text-muted-foreground" />
          <h3 className="text-lg font-semibold">Subscription Required</h3>
          <p className="text-sm text-muted-foreground">
            You need an active subscription to access this feature.
          </p>
          <Button asChild><Link href="/subscriptions">View Plans</Link></Button>
        </CardContent>
      </Card>
    );
  }

  return <>{children}</>;
}

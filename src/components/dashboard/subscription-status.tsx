"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MagicCard } from "@/components/magic-ui/magic-card";
import { BorderBeam } from "@/components/magic-ui/border-beam";
import { Spinner } from "@/components/shared/spinner";
import { getSupabase } from "@/lib/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { CreditCard, Zap, Crown, Star, XCircle } from "lucide-react";
import Link from "next/link";

const planConfig = {
  birdie: { label: "Birdie", icon: Star, color: "text-blue-500", price: 29 },
  eagle: { label: "Eagle", icon: Zap, color: "text-amber-500", price: 79 },
  albatross: { label: "Albatross", icon: Crown, color: "text-purple-500", price: 149 },
} as const;

export function SubscriptionStatus() {
  const { user } = useAuth();
  const [sub, setSub] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    const sb = getSupabase();
    if (!sb) { setLoading(false); return; }
    sb.from("subscriptions").select("*").eq("user_id", user.id).single()
      .then(({ data }) => { setSub(data); setLoading(false); });
  }, [user]);

  if (loading) return <Card className="flex items-center justify-center min-h-[200px]"><Spinner /></Card>;

  if (!sub) return (
    <Card className="p-8 text-center">
      <CreditCard className="h-10 w-10 mx-auto text-muted-foreground" />
      <h3 className="font-semibold mt-4">No Active Subscription</h3>
      <p className="text-sm text-muted-foreground mt-1">Subscribe to access draws and track your impact.</p>
      <Button className="mt-4" asChild><Link href="/subscriptions">View Plans</Link></Button>
    </Card>
  );

  const plan = planConfig[sub.plan as keyof typeof planConfig] || planConfig.birdie;
  const PlanIcon = plan.icon;
  const daysLeft = Math.max(0, Math.ceil((new Date(sub.current_period_end).getTime() - Date.now()) / 86400000));

  return (
    <div className="space-y-4">
      <Card className="relative overflow-hidden">
        <BorderBeam size={150} duration={10} colorFrom="#8b5cf6" colorTo="#f59e0b" />
        <CardHeader className="flex flex-row items-center gap-2 pb-4">
          <CreditCard className="h-5 w-5 text-primary" />
          <CardTitle className="text-lg">Subscription</CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <PlanIcon className={`h-5 w-5 ${plan.color}`} />
              <span className="font-semibold text-lg">{plan.label} Plan</span>
            </div>
            <Badge variant={sub.status === "active" ? "default" : "destructive"}>{sub.status}</Badge>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">{sub.status === "active" ? "Renews in" : "Expired"}</span>
            <span className="font-medium">{daysLeft} days</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Monthly cost</span>
            <span className="font-semibold">${plan.price}/mo</span>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" className="flex-1" asChild>
              <Link href="/subscriptions">Change Plan</Link>
            </Button>
            {sub.status === "active" && (
              <Button variant="ghost" className="text-destructive" onClick={async () => {
                if (!confirm("Cancel your subscription? You'll retain access until the end of your billing period.")) return;
                const sb = getSupabase();
                if (!sb || !user) return;
                await (sb.from("subscriptions") as any).update({ status: "cancelled" }).eq("user_id", user.id);
                setSub({ ...sub, status: "cancelled" });
                // Trigger cancellation email via API
                const { data: sess } = await sb.auth.getSession();
                if (sess?.session) {
                  fetch("/api/notifications", {
                    method: "POST",
                    headers: { "Content-Type": "application/json", Authorization: `Bearer ${sess.session.access_token}` },
                    body: JSON.stringify({ type: "subscription_cancelled", data: { periodEnd: sub.current_period_end } }),
                  }).catch(() => {});
                }
              }}>
                <XCircle className="h-4 w-4 mr-1" />Cancel
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-3 gap-3">
        {(Object.entries(planConfig) as [string, any][]).map(([key, p]) => {
          const Icon = p.icon;
          const isCurrent = key === sub.plan;
          return (
            <MagicCard key={key} className={`p-4 text-center ${isCurrent ? "ring-2 ring-primary" : ""}`}>
              <Icon className={`h-5 w-5 mx-auto ${p.color}`} />
              <p className="font-semibold text-sm mt-2">{p.label}</p>
              <p className="text-xs text-muted-foreground">${p.price}/mo</p>
              {isCurrent && <Badge className="mt-2 text-[10px]">Current</Badge>}
            </MagicCard>
          );
        })}
      </div>
    </div>
  );
}

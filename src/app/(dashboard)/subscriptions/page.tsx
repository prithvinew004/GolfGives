"use client";

import { useState } from "react";
import { SectionHeader } from "@/components/shared/section-header";
import { PlanCard } from "@/components/shared/plan-card";
import { FadeIn } from "@/components/magic-ui/fade-in";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { plans } from "@/config/site";
import { useAuth } from "@/hooks/use-auth";
import { getSupabase } from "@/lib/supabase/client";

export default function SubscriptionsPage() {
  const [yearly, setYearly] = useState(false);
  const [loading, setLoading] = useState<string | null>(null);
  const { user } = useAuth();

  const handleSelect = async (planId: string) => {
    if (!user) { window.location.href = "/register"; return; }
    setLoading(planId);
    try {
      const sb = getSupabase();
      if (!sb) return;
      const { data } = await sb.auth.getSession();
      if (!data.session) return;

      const res = await fetch("/api/stripe", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${data.session.access_token}`,
        },
        body: JSON.stringify({ plan: planId, yearly }),
      });
      const result = await res.json();

      if (result.url) {
        // Redirect to Stripe Checkout
        window.location.href = result.url;
      } else if (result.fallback) {
        // Dev mode — no Stripe keys
        alert(`Subscribed to ${planId} plan! (Dev mode — Stripe not configured)`);
        window.location.href = "/dashboard";
      } else if (result.error) {
        alert(`Error: ${result.error}`);
      }
    } catch (err: any) {
      alert(`Error: ${err.message}`);
    } finally {
      setLoading(null);
    }
  };

  return (
    <div className="container py-16">
      <SectionHeader title="Subscription Plans" subtitle="Every subscription directly funds charitable golf events and community programs." />

      <div className="flex items-center justify-center gap-3 mb-10">
        <Label className={!yearly ? "font-semibold" : "text-muted-foreground"}>Monthly</Label>
        <Switch checked={yearly} onCheckedChange={setYearly} />
        <Label className={yearly ? "font-semibold" : "text-muted-foreground"}>Yearly</Label>
        {yearly && <Badge variant="secondary">Save up to 17%</Badge>}
      </div>

      <div className="grid md:grid-cols-3 gap-6 max-w-5xl mx-auto items-start">
        {plans.map((plan, i) => (
          <FadeIn key={plan.id} delay={i * 0.1}>
            <PlanCard
              {...plan}
              yearly={yearly}
              onSelect={() => handleSelect(plan.id)}
              currentPlan={loading === plan.id}
            />
          </FadeIn>
        ))}
      </div>

      <FadeIn delay={0.4}>
        <div className="mt-16 text-center">
          <h3 className="text-xl font-semibold">Frequently Asked Questions</h3>
          <div className="mt-6 max-w-2xl mx-auto space-y-4 text-left">
            {[
              { q: "Can I cancel anytime?", a: "Yes, you can cancel your subscription at any time. You'll retain access until the end of your billing period." },
              { q: "How much goes to charity?", a: "A minimum of 10% of your subscription directly funds your chosen charity. You can increase this percentage anytime." },
              { q: "Can I switch between monthly and yearly?", a: "Absolutely! You can switch billing cycles at any time from your dashboard." },
              { q: "What happens to the prize pool?", a: "A fixed portion of each subscription contributes to the monthly prize pool. 40% goes to 5-match jackpot, 35% to 4-match, and 25% to 3-match winners." },
            ].map((faq) => (
              <div key={faq.q} className="rounded-lg border p-4">
                <p className="font-medium">{faq.q}</p>
                <p className="text-sm text-muted-foreground mt-1">{faq.a}</p>
              </div>
            ))}
          </div>
        </div>
      </FadeIn>
    </div>
  );
}

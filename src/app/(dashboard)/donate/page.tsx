"use client";

import { useEffect, useState } from "react";
import { SectionHeader } from "@/components/shared/section-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FadeIn } from "@/components/magic-ui/fade-in";
import { NumberTicker } from "@/components/magic-ui/number-ticker";
import { Spinner } from "@/components/shared/spinner";
import { getSupabase } from "@/lib/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { Heart } from "lucide-react";
import type { Charity } from "@/types/database";

const presetAmounts = [10, 25, 50, 100, 250];

export default function DonatePage() {
  const { user } = useAuth();
  const [charities, setCharities] = useState<Charity[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState("");
  const [amount, setAmount] = useState<number>(25);
  const [custom, setCustom] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const sb = getSupabase();
    if (!sb) { setLoading(false); return; }
    sb.from("charities").select("*").eq("is_active", true).order("total_raised", { ascending: false })
      .then(({ data }) => {
        const list = (data ?? []) as Charity[];
        setCharities(list);
        if (list[0]) setSelected(list[0].id);
        setLoading(false);
      });
  }, []);

  const handleDonate = async () => {
    if (!user) { window.location.href = "/register"; return; }
    if (!selected || amount <= 0) return;
    setSubmitting(true);
    const sb = getSupabase();
    if (sb) {
      const { error } = await sb.from("donations").insert({
        user_id: user.id,
        charity_id: selected,
        amount,
      } as any);
      if (error) {
        alert(`Error: ${error.message}`);
      } else {
        alert(`Thank you! $${amount} donated. In production this would process via Stripe.`);
      }
    }
    setSubmitting(false);
  };

  if (loading) return <div className="flex justify-center py-20"><Spinner className="h-10 w-10" /></div>;

  const selectedCharity = charities.find((c) => c.id === selected);

  return (
    <div className="container py-16">
      <SectionHeader title="Make a Donation" subtitle="100% of your donation goes directly to the charity you choose." />

      <div className="grid lg:grid-cols-3 gap-8 max-w-5xl mx-auto">
        <div className="lg:col-span-2 space-y-4">
          <h3 className="font-semibold text-lg">Select a Charity</h3>
          {charities.map((c, i) => (
            <FadeIn key={c.id} delay={i * 0.05}>
              <Card
                className={`cursor-pointer transition-all ${selected === c.id ? "border-primary ring-2 ring-primary/20" : "hover:border-primary/50"}`}
                onClick={() => setSelected(c.id)}
              >
                <CardContent className="flex items-center gap-4 p-4">
                  <div className="rounded-full bg-primary/10 p-3">
                    <Heart className="h-5 w-5 text-primary" />
                  </div>
                  <div className="flex-1">
                    <p className="font-medium">{c.name}</p>
                    <p className="text-sm text-muted-foreground">{c.description}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-semibold text-golf-green">
                      $<NumberTicker value={c.total_raised} />
                    </p>
                    <p className="text-xs text-muted-foreground">raised</p>
                  </div>
                </CardContent>
              </Card>
            </FadeIn>
          ))}
          {charities.length === 0 && (
            <p className="text-center text-muted-foreground py-8">No charities available.</p>
          )}
        </div>

        <FadeIn delay={0.2}>
          <Card className="sticky top-24">
            <CardHeader>
              <CardTitle className="text-lg">Donation Amount</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-3 gap-2">
                {presetAmounts.map((a) => (
                  <Button
                    key={a}
                    variant={amount === a && !custom ? "default" : "outline"}
                    size="sm"
                    onClick={() => { setAmount(a); setCustom(""); }}
                  >
                    ${a}
                  </Button>
                ))}
              </div>
              <div className="space-y-2">
                <Label htmlFor="custom">Custom Amount</Label>
                <Input
                  id="custom"
                  type="number"
                  placeholder="Enter amount"
                  value={custom}
                  onChange={(e) => { setCustom(e.target.value); setAmount(Number(e.target.value) || 0); }}
                />
              </div>
              <div className="rounded-lg bg-muted p-3 text-center">
                <p className="text-sm text-muted-foreground">You&apos;re donating</p>
                <p className="text-3xl font-bold text-golf-green">${amount}</p>
                <p className="text-xs text-muted-foreground">to {selectedCharity?.name || "—"}</p>
              </div>
              <Button className="w-full" size="lg" onClick={handleDonate} disabled={!selected || amount <= 0 || submitting}>
                {submitting ? "Processing..." : "Donate Now"}
              </Button>
            </CardContent>
          </Card>
        </FadeIn>
      </div>
    </div>
  );
}

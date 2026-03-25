"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { MagicCard } from "@/components/magic-ui/magic-card";
import { NumberTicker } from "@/components/magic-ui/number-ticker";
import { BorderBeam } from "@/components/magic-ui/border-beam";
import { Spinner } from "@/components/shared/spinner";
import { getSupabase } from "@/lib/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { Trophy, DollarSign, Heart, TrendingUp } from "lucide-react";

const tierLabels: Record<string, string> = { five_match: "5 Match", four_match: "4 Match", three_match: "3 Match" };
const tierVariant: Record<string, "default" | "secondary" | "outline"> = { five_match: "default", four_match: "secondary", three_match: "outline" };

export function WinningsSummary() {
  const { user } = useAuth();
  const [wins, setWins] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    const sb = getSupabase();
    if (!sb) { setLoading(false); return; }
    sb.from("winners").select("*, draws:draw_id(title)").eq("user_id", user.id).order("created_at", { ascending: false })
      .then(({ data }) => { setWins(data ?? []); setLoading(false); });
  }, [user]);

  if (loading) return <Card className="flex items-center justify-center min-h-[200px]"><Spinner /></Card>;

  const totalPrize = wins.reduce((a, w) => a + (w.prize_amount || 0), 0);
  const totalDonated = wins.reduce((a, w) => a + (w.charity_donation || 0), 0);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: "Total Prizes", value: totalPrize, prefix: "$", icon: Trophy, color: "text-amber-500" },
          { label: "Donated", value: totalDonated, prefix: "$", icon: Heart, color: "text-destructive" },
          { label: "Net Earnings", value: totalPrize - totalDonated, prefix: "$", icon: DollarSign, color: "text-primary" },
          { label: "Total Wins", value: wins.length, icon: TrendingUp, color: "text-blue-500" },
        ].map((s) => (
          <MagicCard key={s.label} className="p-4">
            <div className="flex items-center gap-2">
              <s.icon className={`h-4 w-4 ${s.color}`} />
              <p className="text-xs text-muted-foreground">{s.label}</p>
            </div>
            <p className="text-xl font-bold mt-1"><NumberTicker value={s.value} prefix={s.prefix} /></p>
          </MagicCard>
        ))}
      </div>

      <Card className="relative overflow-hidden">
        <BorderBeam size={150} duration={12} colorFrom="#f59e0b" colorTo="#10b981" />
        <CardHeader className="flex flex-row items-center gap-2 pb-4">
          <Trophy className="h-5 w-5 text-amber-500" />
          <CardTitle className="text-lg">Recent Wins</CardTitle>
        </CardHeader>
        <CardContent>
          {wins.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-8">No wins yet. Keep entering your scores!</p>
          ) : (
            <ScrollArea className="h-[280px] pr-3">
              <div className="space-y-3">
                {wins.map((w) => (
                  <div key={w.id} className="flex items-center justify-between rounded-lg border p-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="font-medium text-sm truncate">{w.draws?.title || "Draw"}</p>
                        <Badge variant={tierVariant[w.tier] || "outline"} className="text-[10px] shrink-0">
                          {tierLabels[w.tier] || w.tier}
                        </Badge>
                      </div>
                      <div className="flex items-center gap-2 mt-0.5">
                        <p className="text-xs text-muted-foreground">{new Date(w.created_at).toLocaleDateString()}</p>
                        <Badge variant={w.claimed ? "default" : "outline"} className="text-[10px]">
                          {w.claimed ? "Paid" : "Pending"}
                        </Badge>
                      </div>
                    </div>
                    <span className="font-bold text-primary shrink-0 ml-3">${w.prize_amount}</span>
                  </div>
                ))}
              </div>
            </ScrollArea>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

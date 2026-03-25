"use client";

import { useEffect, useState } from "react";
import { SectionHeader } from "@/components/shared/section-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { FadeIn } from "@/components/magic-ui/fade-in";
import { MagicCard } from "@/components/magic-ui/magic-card";
import { Spinner } from "@/components/shared/spinner";
import { getSupabase } from "@/lib/supabase/client";
import { Dices, Calendar, Users } from "lucide-react";

interface DrawWithResult {
  id: string;
  title: string;
  draw_date: string;
  prize_value: number;
  status: string;
  draw_results: {
    winning_numbers: number[];
    total_participants: number;
    five_match_count: number;
    four_match_count: number;
    three_match_count: number;
    executed_at: string;
  }[];
}

export default function ResultsPage() {
  const [draws, setDraws] = useState<DrawWithResult[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const sb = getSupabase();
    if (!sb) { setLoading(false); return; }
    sb.from("draws").select("*, draw_results(*)").eq("status", "completed").order("draw_date", { ascending: false }).limit(20)
      .then(({ data }) => { setDraws((data as DrawWithResult[]) ?? []); setLoading(false); });
  }, []);

  if (loading) return <div className="flex justify-center py-20"><Spinner className="h-10 w-10" /></div>;

  return (
    <div className="container py-16">
      <SectionHeader title="Draw Results" subtitle="View past draw outcomes and winning numbers." />

      {draws.length === 0 ? (
        <p className="text-center text-muted-foreground py-20">No completed draws yet.</p>
      ) : (
        <div className="space-y-6 max-w-3xl mx-auto">
          {draws.map((d, i) => {
            const r = d.draw_results?.[0];
            return (
              <FadeIn key={d.id} delay={i * 0.05}>
                <Card>
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-lg flex items-center gap-2">
                        <Dices className="h-5 w-5 text-primary" />{d.title}
                      </CardTitle>
                      <Badge variant="secondary">${(d.prize_value || 0).toLocaleString()} pool</Badge>
                    </div>
                    <div className="flex items-center gap-4 text-xs text-muted-foreground mt-1">
                      <span className="flex items-center gap-1"><Calendar className="h-3 w-3" />{new Date(d.draw_date).toLocaleDateString()}</span>
                      {r && <span className="flex items-center gap-1"><Users className="h-3 w-3" />{r.total_participants} participants</span>}
                    </div>
                  </CardHeader>
                  {r && (
                    <CardContent className="space-y-4">
                      <div>
                        <p className="text-xs text-muted-foreground mb-2">Winning Numbers</p>
                        <div className="flex gap-2">
                          {r.winning_numbers.map((n) => (
                            <div key={n} className="flex h-10 w-10 items-center justify-center rounded-full bg-primary text-primary-foreground font-bold text-sm">{n}</div>
                          ))}
                        </div>
                      </div>
                      <div className="grid grid-cols-3 gap-3">
                        {[
                          { label: "5 Match", count: r.five_match_count, icon: "🏆" },
                          { label: "4 Match", count: r.four_match_count, icon: "🥈" },
                          { label: "3 Match", count: r.three_match_count, icon: "🥉" },
                        ].map((t) => (
                          <MagicCard key={t.label} className="p-3 text-center">
                            <span className="text-lg">{t.icon}</span>
                            <p className="text-xl font-bold">{t.count}</p>
                            <p className="text-xs text-muted-foreground">{t.label} winners</p>
                          </MagicCard>
                        ))}
                      </div>
                    </CardContent>
                  )}
                </Card>
              </FadeIn>
            );
          })}
        </div>
      )}
    </div>
  );
}

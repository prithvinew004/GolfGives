"use client";

import { useEffect, useState } from "react";
import { SectionHeader } from "@/components/shared/section-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { FadeIn } from "@/components/magic-ui/fade-in";
import { MagicCard } from "@/components/magic-ui/magic-card";
import { NumberTicker } from "@/components/magic-ui/number-ticker";
import { Spinner } from "@/components/shared/spinner";
import { getSupabase } from "@/lib/supabase/client";
import { Trophy, Heart, Medal } from "lucide-react";

interface LeaderboardEntry {
  user_id: string;
  full_name: string | null;
  total_wins: number;
  total_prize: number;
  total_donated: number;
}

export default function LeaderboardPage() {
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const sb = getSupabase();
    if (!sb) { setLoading(false); return; }
    sb.from("draw_leaderboard").select("*").order("total_wins", { ascending: false }).limit(50)
      .then(({ data }) => { setEntries((data as LeaderboardEntry[]) ?? []); setLoading(false); });
  }, []);

  const totalPrizes = entries.reduce((a, e) => a + (e.total_prize || 0), 0);
  const totalDonated = entries.reduce((a, e) => a + (e.total_donated || 0), 0);

  if (loading) return <div className="flex justify-center py-20"><Spinner className="h-10 w-10" /></div>;

  return (
    <div className="container py-16">
      <SectionHeader title="Leaderboard" subtitle="Top winners and their charitable impact across all draws." />

      <div className="grid sm:grid-cols-3 gap-4 max-w-3xl mx-auto mb-10">
        {[
          { label: "Total Winners", value: entries.length, icon: Trophy, color: "text-amber-500" },
          { label: "Prizes Awarded", value: totalPrizes, icon: Medal, color: "text-primary", prefix: "$" },
          { label: "Donated to Charity", value: totalDonated, icon: Heart, color: "text-destructive", prefix: "$" },
        ].map((s, i) => (
          <FadeIn key={s.label} delay={i * 0.1}>
            <MagicCard className="p-5 text-center">
              <s.icon className={`h-6 w-6 mx-auto ${s.color}`} />
              <p className="text-2xl font-bold mt-2"><NumberTicker value={s.value} prefix={s.prefix} /></p>
              <p className="text-xs text-muted-foreground mt-1">{s.label}</p>
            </MagicCard>
          </FadeIn>
        ))}
      </div>

      <FadeIn delay={0.3}>
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Trophy className="h-5 w-5 text-amber-500" />Top Players
            </CardTitle>
          </CardHeader>
          <CardContent>
            {entries.length === 0 ? (
              <p className="text-center text-muted-foreground py-10">No winners yet. Be the first!</p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[60px]">Rank</TableHead>
                    <TableHead>Player</TableHead>
                    <TableHead>Wins</TableHead>
                    <TableHead>Total Prize</TableHead>
                    <TableHead>Donated</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {entries.map((e, i) => (
                    <TableRow key={e.user_id}>
                      <TableCell>
                        {i < 3 ? (
                          <Badge variant={i === 0 ? "default" : "secondary"}>
                            {["🥇", "🥈", "🥉"][i]}
                          </Badge>
                        ) : (
                          <span className="text-muted-foreground">{i + 1}</span>
                        )}
                      </TableCell>
                      <TableCell className="font-medium">{e.full_name || "Anonymous"}</TableCell>
                      <TableCell><Badge variant="outline">{e.total_wins}</Badge></TableCell>
                      <TableCell className="font-semibold">${(e.total_prize || 0).toLocaleString()}</TableCell>
                      <TableCell className="text-destructive font-medium">${(e.total_donated || 0).toLocaleString()}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </FadeIn>
    </div>
  );
}

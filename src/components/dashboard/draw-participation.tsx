"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { MagicCard } from "@/components/magic-ui/magic-card";
import { NumberTicker } from "@/components/magic-ui/number-ticker";
import { Spinner } from "@/components/shared/spinner";
import { getSupabase } from "@/lib/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { Dices, Calendar } from "lucide-react";

export function DrawParticipation() {
  const { user } = useAuth();
  const [entries, setEntries] = useState<any[]>([]);
  const [upcoming, setUpcoming] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    const sb = getSupabase();
    if (!sb) { setLoading(false); return; }
    Promise.all([
      sb.from("draw_entries").select("*, draws:draw_id(title, draw_date, status, prize_value)").eq("user_id", user.id).order("created_at", { ascending: false }),
      sb.from("draws").select("*").in("status", ["upcoming", "open"]).order("draw_date", { ascending: true }).limit(5),
    ]).then(([{ data: e }, { data: u }]) => {
      setEntries(e ?? []);
      setUpcoming(u ?? []);
      setLoading(false);
    });
  }, [user]);

  if (loading) return <Card className="flex items-center justify-center min-h-[200px]"><Spinner /></Card>;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <MagicCard className="p-4 text-center">
          <p className="text-xs text-muted-foreground">Draws Entered</p>
          <p className="text-2xl font-bold"><NumberTicker value={entries.length} /></p>
        </MagicCard>
        <MagicCard className="p-4 text-center">
          <p className="text-xs text-muted-foreground">Upcoming Draws</p>
          <p className="text-2xl font-bold"><NumberTicker value={upcoming.length} /></p>
        </MagicCard>
      </div>

      {upcoming.length > 0 && (
        <Card>
          <CardHeader className="flex flex-row items-center gap-2 pb-4">
            <Calendar className="h-5 w-5 text-primary" />
            <CardTitle className="text-lg">Upcoming Draws</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {upcoming.map((d) => (
              <div key={d.id} className="flex items-center justify-between rounded-lg border p-3">
                <div>
                  <p className="font-medium text-sm">{d.title}</p>
                  <p className="text-xs text-muted-foreground">{new Date(d.draw_date).toLocaleDateString()}</p>
                </div>
                <div className="text-right">
                  <Badge variant={d.status === "open" ? "default" : "outline"}>{d.status}</Badge>
                  <p className="text-xs font-semibold text-primary mt-1">${(d.prize_value || 0).toLocaleString()}</p>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader className="flex flex-row items-center gap-2 pb-4">
          <Dices className="h-5 w-5 text-primary" />
          <CardTitle className="text-lg">My Draw Entries</CardTitle>
        </CardHeader>
        <CardContent>
          {entries.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-8">No draw entries yet.</p>
          ) : (
            <ScrollArea className="h-[250px] pr-3">
              <div className="space-y-3">
                {entries.map((e) => (
                  <div key={e.id} className="flex items-center justify-between rounded-lg border p-3">
                    <div>
                      <p className="font-medium text-sm">{e.draws?.title || "Draw"}</p>
                      <p className="text-xs text-muted-foreground">{e.draws?.draw_date ? new Date(e.draws.draw_date).toLocaleDateString() : ""}</p>
                    </div>
                    <Badge variant={e.draws?.status === "completed" ? "secondary" : "default"}>{e.draws?.status}</Badge>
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

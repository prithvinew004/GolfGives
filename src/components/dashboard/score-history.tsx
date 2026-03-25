"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { MagicCard } from "@/components/magic-ui/magic-card";
import { NumberTicker } from "@/components/magic-ui/number-ticker";
import { useScores } from "@/hooks/use-scores";
import { Spinner } from "@/components/shared/spinner";
import { getSupabase } from "@/lib/supabase/client";
import { History, Pencil } from "lucide-react";
import type { Score } from "@/types/database";

export function ScoreHistory() {
  const { scores, stats, loading, refresh } = useScores();
  const [editScore, setEditScore] = useState<Score | null>(null);
  const [editValue, setEditValue] = useState("");
  const [saving, setSaving] = useState(false);

  const openEdit = (s: Score) => { setEditScore(s); setEditValue(String(s.score)); };

  const saveEdit = async () => {
    if (!editScore) return;
    const val = Number(editValue);
    if (!Number.isInteger(val) || val < 1 || val > 45) return;
    setSaving(true);
    const sb = getSupabase();
    if (sb) {
      await (sb.from("scores") as any).update({ score: val }).eq("id", editScore.id);
      await refresh();
    }
    setSaving(false);
    setEditScore(null);
  };

  if (loading) return <Card className="flex items-center justify-center min-h-[300px]"><Spinner /></Card>;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: "Rounds", value: stats.count },
          { label: "Average", value: stats.average },
          { label: "Best", value: stats.best },
          { label: "Worst", value: stats.worst },
        ].map((s) => (
          <MagicCard key={s.label} className="p-4 text-center">
            <p className="text-xs text-muted-foreground">{s.label}</p>
            <p className="text-xl font-bold">
              <NumberTicker value={s.value} />
            </p>
          </MagicCard>
        ))}
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center gap-2 pb-4">
          <History className="h-5 w-5 text-primary" />
          <CardTitle className="text-lg">Score History</CardTitle>
        </CardHeader>
        <CardContent>
          {scores.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-8">No scores yet. Submit your first round!</p>
          ) : (
            <ScrollArea className="h-[300px] pr-3">
              <div className="space-y-3">
                {scores.map((s) => (
                  <div key={s.id} className="flex items-center justify-between rounded-lg border p-3">
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-sm truncate">{s.course_name || "Unknown Course"}</p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(s.played_at).toLocaleDateString()}
                      </p>
                      {s.notes && <p className="text-xs text-muted-foreground mt-1 truncate">{s.notes}</p>}
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Badge variant={s.score <= 20 ? "default" : s.score <= 35 ? "secondary" : "outline"}>
                        {s.score}
                      </Badge>
                      <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEdit(s)}>
                        <Pencil className="h-3 w-3" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </ScrollArea>
          )}
        </CardContent>
      </Card>

      <Dialog open={!!editScore} onOpenChange={(open) => !open && setEditScore(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Score</DialogTitle>
            <DialogDescription>{editScore?.course_name || "Score"} — {editScore ? new Date(editScore.played_at).toLocaleDateString() : ""}</DialogDescription>
          </DialogHeader>
          <div className="space-y-2 py-2">
            <Label>Score (1-45)</Label>
            <Input type="number" min={1} max={45} value={editValue} onChange={(e) => setEditValue(e.target.value)} />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditScore(null)}>Cancel</Button>
            <Button onClick={saveEdit} disabled={saving}>{saving ? "Saving..." : "Save"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

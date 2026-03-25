"use client";

import { useEffect, useState } from "react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { MagicCard } from "@/components/magic-ui/magic-card";
import { NumberTicker } from "@/components/magic-ui/number-ticker";
import { Spinner } from "@/components/shared/spinner";
import { adminFetch } from "@/lib/services/admin";
import { useDrawEngine } from "@/hooks/use-draw-engine";
import { Dices, Play, Eye, FlaskConical } from "lucide-react";

const statusVariant: Record<string, "default" | "secondary" | "outline" | "destructive"> = {
  upcoming: "outline", open: "default", closed: "secondary", completed: "destructive",
};

export function DrawEnginePanel() {
  const [draws, setDraws] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [executeTarget, setExecuteTarget] = useState<any>(null);
  const [resultTarget, setResultTarget] = useState<any>(null);
  const [drawMode, setDrawMode] = useState<"random" | "algorithmic">("random");
  const [simResult, setSimResult] = useState<any>(null);
  const { runDraw, executing } = useDrawEngine();

  useEffect(() => {
    adminFetch("draws").then(({ draws }) => setDraws(draws)).catch(() => {}).finally(() => setLoading(false));
  }, []);

  const handleExecute = async () => {
    if (!executeTarget) return;
    try {
      await runDraw(executeTarget.id);
      setDraws((prev) => prev.map((d) => d.id === executeTarget.id ? { ...d, status: "completed" } : d));
      setExecuteTarget(null);
    } catch {}
  };

  const handleSimulate = () => {
    // Client-side simulation using the draw engine directly
    import("@/lib/draw-engine").then(({ executeDraw }) => {
      const mockParticipants = Array.from({ length: 50 }, (_, i) => ({
        userId: `sim-${i}`,
        scores: Array.from({ length: 5 }, () => Math.floor(Math.random() * 45) + 1),
        donationPercentage: 10,
        selectedCharityId: null,
      }));
      const result = executeDraw(mockParticipants, executeTarget?.prize_value || 5000, undefined, { mode: drawMode, simulate: true });
      setSimResult(result);
    });
  };

  const totalPrizePool = draws.reduce((a: number, d: any) => a + (d.prize_value || 0), 0);

  if (loading) return <div className="flex justify-center py-20"><Spinner className="h-10 w-10" /></div>;

  return (
    <>
      <div className="grid sm:grid-cols-3 gap-3 mb-4">
        {[
          { label: "Total Draws", value: draws.length },
          { label: "Prize Pool", value: totalPrizePool, prefix: "$" },
          { label: "Completed", value: draws.filter((d: any) => d.status === "completed").length },
        ].map((s) => (
          <MagicCard key={s.label} className="p-4 text-center">
            <p className="text-xs text-muted-foreground">{s.label}</p>
            <p className="text-xl font-bold"><NumberTicker value={s.value} prefix={s.prefix} /></p>
          </MagicCard>
        ))}
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center gap-2 pb-4">
          <Dices className="h-5 w-5 text-primary" />
          <CardTitle className="text-lg">Draw Engine</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Draw</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Prize</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-[100px]" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {draws.map((d: any) => (
                <TableRow key={d.id}>
                  <TableCell className="font-medium">{d.title}</TableCell>
                  <TableCell className="text-muted-foreground">{new Date(d.draw_date).toLocaleDateString()}</TableCell>
                  <TableCell className="font-semibold">${(d.prize_value || 0).toLocaleString()}</TableCell>
                  <TableCell><Badge variant={statusVariant[d.status] || "outline"}>{d.status}</Badge></TableCell>
                  <TableCell>
                    <div className="flex gap-1">
                      {(d.status === "open" || d.status === "closed") && (
                        <Button variant="ghost" size="icon" onClick={() => setExecuteTarget(d)} title="Execute"><Play className="h-4 w-4 text-primary" /></Button>
                      )}
                      {d.status === "completed" && d.draw_results?.[0] && (
                        <Button variant="ghost" size="icon" onClick={() => setResultTarget(d)} title="Results"><Eye className="h-4 w-4" /></Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Execute / Simulate Dialog */}
      <Dialog open={!!executeTarget} onOpenChange={(open) => { if (!open) { setExecuteTarget(null); setSimResult(null); } }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Execute Draw — {executeTarget?.title}</DialogTitle>
            <DialogDescription>Configure and run or simulate the draw.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Draw Mode</Label>
              <Select value={drawMode} onValueChange={(v: any) => setDrawMode(v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="random">Random (Lottery-style)</SelectItem>
                  <SelectItem value="algorithmic">Algorithmic (Score-weighted)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="rounded-lg border p-3 text-sm space-y-1">
              <div className="flex justify-between"><span className="text-muted-foreground">Prize Pool</span><span className="font-semibold">${(executeTarget?.prize_value || 0).toLocaleString()}</span></div>
            </div>
            {simResult && (
              <div className="rounded-lg border p-3 space-y-2">
                <p className="text-sm font-medium">Simulation Result</p>
                <div className="flex gap-2">{simResult.winningNumbers.map((n: number) => (
                  <div key={n} className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-primary-foreground font-bold text-xs">{n}</div>
                ))}</div>
                <p className="text-xs text-muted-foreground">5-match: {simResult.summary.fiveMatchCount} · 4-match: {simResult.summary.fourMatchCount} · 3-match: {simResult.summary.threeMatchCount}</p>
                {simResult.jackpotRollover > 0 && <p className="text-xs text-amber-600">Jackpot rollover: ${simResult.jackpotRollover.toFixed(2)}</p>}
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={handleSimulate}><FlaskConical className="h-4 w-4 mr-1" />Simulate</Button>
            <Button onClick={handleExecute} disabled={executing}>{executing ? "Executing..." : "Execute & Publish"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Results Dialog */}
      <Dialog open={!!resultTarget} onOpenChange={(open) => !open && setResultTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Results — {resultTarget?.title}</DialogTitle>
            <DialogDescription>Draw results and winning numbers.</DialogDescription>
          </DialogHeader>
          {resultTarget?.draw_results?.[0] && (
            <div className="space-y-3">
              <div className="flex gap-2 justify-center">
                {resultTarget.draw_results[0].winning_numbers?.map((n: number) => (
                  <div key={n} className="flex h-10 w-10 items-center justify-center rounded-full bg-primary text-primary-foreground font-bold text-sm">{n}</div>
                ))}
              </div>
              <div className="grid grid-cols-3 gap-3 text-center text-sm">
                <div><p className="text-muted-foreground">5-Match</p><p className="font-bold">{resultTarget.draw_results[0].five_match_count}</p></div>
                <div><p className="text-muted-foreground">4-Match</p><p className="font-bold">{resultTarget.draw_results[0].four_match_count}</p></div>
                <div><p className="text-muted-foreground">3-Match</p><p className="font-bold">{resultTarget.draw_results[0].three_match_count}</p></div>
              </div>
            </div>
          )}
          <DialogFooter><Button variant="outline" onClick={() => setResultTarget(null)}>Close</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

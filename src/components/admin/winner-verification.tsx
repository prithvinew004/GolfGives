"use client";

import { useEffect, useState } from "react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Spinner } from "@/components/shared/spinner";
import { adminFetch, adminPatch } from "@/lib/services/admin";
import { CheckCircle, Eye, ShieldCheck, DollarSign } from "lucide-react";

const tierLabel: Record<string, string> = { five_match: "5 Match", four_match: "4 Match", three_match: "3 Match" };
const tierVariant: Record<string, "default" | "secondary" | "outline"> = { five_match: "default", four_match: "secondary", three_match: "outline" };

export function WinnerVerification() {
  const [winners, setWinners] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [detail, setDetail] = useState<any>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    adminFetch("winners").then(({ winners }) => setWinners(winners)).catch(() => {}).finally(() => setLoading(false));
  }, []);

  const verify = async (id: string) => {
    setSaving(true);
    try {
      await adminPatch("winners", id, { claimed: true, claimed_at: new Date().toISOString() });
      setWinners((prev) => prev.map((w) => w.id === id ? { ...w, claimed: true, claimed_at: new Date().toISOString() } : w));
      if (detail?.id === id) setDetail((d: any) => d ? { ...d, claimed: true } : null);
    } catch {} finally { setSaving(false); }
  };

  const pending = winners.filter((w) => !w.claimed).length;

  if (loading) return <div className="flex justify-center py-20"><Spinner className="h-10 w-10" /></div>;

  return (
    <>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-4">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-primary" />
            <CardTitle className="text-lg">Winner Verification & Payouts</CardTitle>
            {pending > 0 && <Badge variant="destructive" className="ml-2">{pending} pending</Badge>}
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Winner</TableHead>
                <TableHead>Draw</TableHead>
                <TableHead>Tier</TableHead>
                <TableHead>Prize</TableHead>
                <TableHead>Donation</TableHead>
                <TableHead>Payout</TableHead>
                <TableHead className="w-[100px]" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {winners.map((w) => (
                <TableRow key={w.id}>
                  <TableCell className="font-medium">{w.profiles?.full_name || "Unknown"}</TableCell>
                  <TableCell className="text-muted-foreground">{w.draws?.title || "—"}</TableCell>
                  <TableCell><Badge variant={tierVariant[w.tier] || "outline"}>{tierLabel[w.tier] || w.tier}</Badge></TableCell>
                  <TableCell className="font-semibold">${w.prize_amount}</TableCell>
                  <TableCell className="text-muted-foreground">${w.charity_donation}</TableCell>
                  <TableCell>
                    {w.claimed ? (
                      <Badge variant="default" className="gap-1"><DollarSign className="h-3 w-3" />Paid</Badge>
                    ) : (
                      <Badge variant="outline">Pending</Badge>
                    )}
                  </TableCell>
                  <TableCell>
                    <div className="flex gap-1">
                      <Button variant="ghost" size="icon" onClick={() => setDetail(w)}><Eye className="h-4 w-4" /></Button>
                      {!w.claimed && (
                        <Button variant="ghost" size="icon" onClick={() => verify(w.id)} disabled={saving}>
                          <CheckCircle className="h-4 w-4 text-primary" />
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              {winners.length === 0 && (
                <TableRow><TableCell colSpan={7} className="text-center text-muted-foreground py-8">No winners yet</TableCell></TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={!!detail} onOpenChange={(open) => !open && setDetail(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Winner Details</DialogTitle>
            <DialogDescription>{detail?.profiles?.full_name} — {detail?.draws?.title}</DialogDescription>
          </DialogHeader>
          {detail && (
            <div className="space-y-3 py-2">
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div><span className="text-muted-foreground">Email</span><p className="font-medium">{detail.profiles?.email}</p></div>
                <div><span className="text-muted-foreground">Tier</span><p><Badge variant={tierVariant[detail.tier] || "outline"}>{tierLabel[detail.tier]}</Badge></p></div>
                <div><span className="text-muted-foreground">Prize</span><p className="font-semibold text-primary">${detail.prize_amount}</p></div>
                <div><span className="text-muted-foreground">Charity Donation</span><p className="font-medium">${detail.charity_donation}</p></div>
              </div>
              <Separator />
              {detail.matched_numbers && (
                <div className="text-sm">
                  <span className="text-muted-foreground">Matched Numbers</span>
                  <div className="flex gap-2 mt-1">
                    {detail.matched_numbers.map((n: number) => (
                      <div key={n} className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-primary font-bold text-xs">{n}</div>
                    ))}
                  </div>
                </div>
              )}
              <div className="text-sm">
                <span className="text-muted-foreground">Payout Status</span>
                <p className="font-medium">{detail.claimed ? "Paid" : "Pending"}</p>
              </div>
            </div>
          )}
          <DialogFooter>
            {detail && !detail.claimed && (
              <Button onClick={() => verify(detail.id)} disabled={saving}>
                <DollarSign className="h-4 w-4 mr-1" />Mark as Paid
              </Button>
            )}
            <Button variant="outline" onClick={() => setDetail(null)}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

"use client";

import { useState } from "react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Spinner } from "@/components/shared/spinner";
import { useProofs } from "@/hooks/use-proofs";
import { ImageIcon, CheckCircle, XCircle, Eye, Clock } from "lucide-react";

const statusConfig = {
  pending: { label: "Pending", variant: "outline" as const, icon: Clock },
  approved: { label: "Approved", variant: "default" as const, icon: CheckCircle },
  rejected: { label: "Rejected", variant: "destructive" as const, icon: XCircle },
};

export function ProofReview() {
  const { proofs, loading, error, review, refresh } = useProofs(true);
  const [filter, setFilter] = useState<string>("all");
  const [detail, setDetail] = useState<(typeof proofs)[0] | null>(null);
  const [notes, setNotes] = useState("");
  const [reviewing, setReviewing] = useState(false);

  const filtered = filter === "all" ? proofs : proofs.filter((p) => p.status === filter);
  const pendingCount = proofs.filter((p) => p.status === "pending").length;

  const openDetail = (proof: (typeof proofs)[0]) => {
    setDetail(proof);
    setNotes("");
  };

  const handleReview = async (status: "approved" | "rejected") => {
    if (!detail) return;
    setReviewing(true);
    try {
      await review(detail.id, status, notes || undefined);
      setDetail(null);
    } catch {} finally {
      setReviewing(false);
    }
  };

  if (loading) {
    return <Card className="flex items-center justify-center min-h-[300px]"><Spinner /></Card>;
  }

  return (
    <>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-4">
          <div className="flex items-center gap-2">
            <ImageIcon className="h-5 w-5 text-primary" />
            <CardTitle className="text-lg">Proof Review</CardTitle>
            {pendingCount > 0 && <Badge variant="destructive" className="ml-2">{pendingCount} pending</Badge>}
          </div>
          <div className="flex items-center gap-2">
            <Select value={filter} onValueChange={setFilter}>
              <SelectTrigger className="w-[140px]"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="approved">Approved</SelectItem>
                <SelectItem value="rejected">Rejected</SelectItem>
              </SelectContent>
            </Select>
            <Button variant="outline" size="sm" onClick={() => refresh()}>Refresh</Button>
          </div>
        </CardHeader>
        <CardContent>
          {error && <p className="text-sm text-destructive mb-4">{error}</p>}
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Preview</TableHead>
                <TableHead>User</TableHead>
                <TableHead>Submitted</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Notes</TableHead>
                <TableHead className="w-[80px]" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center text-muted-foreground py-8">
                    No proofs found
                  </TableCell>
                </TableRow>
              ) : (
                filtered.map((p) => {
                  const cfg = statusConfig[p.status];
                  const StatusIcon = cfg.icon;
                  // profiles join from API returns as nested object
                  const profile = (p as any).profiles;
                  return (
                    <TableRow key={p.id}>
                      <TableCell>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={p.file_url}
                          alt="Proof"
                          className="h-10 w-10 rounded object-cover cursor-pointer hover:opacity-80"
                          onClick={() => openDetail(p)}
                        />
                      </TableCell>
                      <TableCell>
                        <div>
                          <p className="font-medium text-sm">{profile?.full_name || "Unknown"}</p>
                          <p className="text-xs text-muted-foreground">{profile?.email || ""}</p>
                        </div>
                      </TableCell>
                      <TableCell className="text-muted-foreground text-sm">
                        {new Date(p.created_at).toLocaleDateString()}
                      </TableCell>
                      <TableCell>
                        <Badge variant={cfg.variant} className="gap-1">
                          <StatusIcon className="h-3 w-3" />{cfg.label}
                        </Badge>
                      </TableCell>
                      <TableCell className="max-w-[150px] truncate text-sm text-muted-foreground">
                        {p.admin_notes || "—"}
                      </TableCell>
                      <TableCell>
                        <Button variant="ghost" size="icon" onClick={() => openDetail(p)}>
                          <Eye className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Detail / Review Dialog */}
      <Dialog open={!!detail} onOpenChange={(open) => !open && setDetail(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Review Proof</DialogTitle>
            <DialogDescription>
              Submitted {detail ? new Date(detail.created_at).toLocaleString() : ""}
            </DialogDescription>
          </DialogHeader>

          {detail && (
            <div className="space-y-4">
              {/* Full image */}
              <div className="rounded-lg border overflow-hidden bg-muted/30">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={detail.file_url}
                  alt="Score proof"
                  className="w-full max-h-[400px] object-contain"
                />
              </div>

              {/* Info */}
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <span className="text-muted-foreground">User</span>
                  <p className="font-medium">{(detail as any).profiles?.full_name || "Unknown"}</p>
                </div>
                <div>
                  <span className="text-muted-foreground">Status</span>
                  <p><Badge variant={statusConfig[detail.status].variant}>{statusConfig[detail.status].label}</Badge></p>
                </div>
              </div>

              {/* Admin notes */}
              {detail.status === "pending" && (
                <div className="space-y-2">
                  <Label>Admin Notes (optional)</Label>
                  <Textarea
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Reason for approval or rejection..."
                    rows={2}
                  />
                </div>
              )}
            </div>
          )}

          <DialogFooter>
            {detail?.status === "pending" && (
              <>
                <Button
                  variant="destructive"
                  onClick={() => handleReview("rejected")}
                  disabled={reviewing}
                >
                  <XCircle className="h-4 w-4 mr-1" />Reject
                </Button>
                <Button
                  onClick={() => handleReview("approved")}
                  disabled={reviewing}
                >
                  <CheckCircle className="h-4 w-4 mr-1" />Approve
                </Button>
              </>
            )}
            {detail?.status !== "pending" && (
              <Button variant="outline" onClick={() => setDetail(null)}>Close</Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

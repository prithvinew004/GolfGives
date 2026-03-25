"use client";

import { useCallback, useRef, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import { BorderBeam } from "@/components/magic-ui/border-beam";
import { useProofs } from "@/hooks/use-proofs";
import { useScores } from "@/hooks/use-scores";
import { Camera, Upload, X, CheckCircle, Clock, XCircle, ImageIcon } from "lucide-react";

const statusConfig = {
  pending: { icon: Clock, label: "Pending", variant: "outline" as const, color: "text-amber-500" },
  approved: { icon: CheckCircle, label: "Approved", variant: "default" as const, color: "text-primary" },
  rejected: { icon: XCircle, label: "Rejected", variant: "destructive" as const, color: "text-destructive" },
};

export function ProofUpload() {
  const { proofs, uploading, error, upload } = useProofs();
  const { scores } = useScores();
  const [dragOver, setDragOver] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [scoreId, setScoreId] = useState<string>("");
  const [success, setSuccess] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFile = useCallback((f: File) => {
    if (!["image/jpeg", "image/png", "image/webp"].includes(f.type)) return;
    if (f.size > 5 * 1024 * 1024) return;
    setFile(f);
    setPreview(URL.createObjectURL(f));
    setSuccess(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const f = e.dataTransfer.files[0];
    if (f) handleFile(f);
  }, [handleFile]);

  const clearFile = () => {
    setFile(null);
    setPreview(null);
    if (inputRef.current) inputRef.current.value = "";
  };

  const handleSubmit = async () => {
    if (!file) return;
    try {
      await upload(file, scoreId || undefined);
      clearFile();
      setScoreId("");
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch {}
  };

  return (
    <div className="space-y-4">
      <Card className="relative overflow-hidden">
        <BorderBeam size={150} duration={12} />
        <CardHeader className="flex flex-row items-center gap-2 pb-4">
          <Camera className="h-5 w-5 text-primary" />
          <CardTitle className="text-lg">Upload Score Proof</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Drop zone */}
          <div
            onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={handleDrop}
            onClick={() => inputRef.current?.click()}
            className={`relative flex flex-col items-center justify-center rounded-lg border-2 border-dashed p-8 cursor-pointer transition-colors ${
              dragOver ? "border-primary bg-primary/5" : "border-muted-foreground/25 hover:border-primary/50"
            }`}
          >
            {preview ? (
              <div className="relative">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={preview} alt="Preview" className="max-h-48 rounded-md object-contain" />
                <Button
                  variant="destructive"
                  size="icon"
                  className="absolute -top-2 -right-2 h-6 w-6"
                  onClick={(e) => { e.stopPropagation(); clearFile(); }}
                >
                  <X className="h-3 w-3" />
                </Button>
              </div>
            ) : (
              <>
                <Upload className="h-8 w-8 text-muted-foreground mb-2" />
                <p className="text-sm font-medium">Drop screenshot here or click to browse</p>
                <p className="text-xs text-muted-foreground mt-1">JPEG, PNG, or WebP · Max 5MB</p>
              </>
            )}
            <input
              ref={inputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); }}
            />
          </div>

          {/* Link to score */}
          {scores.length > 0 && (
            <div className="space-y-2">
              <Label>Link to Score (optional)</Label>
              <Select value={scoreId} onValueChange={setScoreId}>
                <SelectTrigger><SelectValue placeholder="Select a score..." /></SelectTrigger>
                <SelectContent>
                  {scores.map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      {s.score} — {s.course_name || "Unknown"} ({new Date(s.played_at).toLocaleDateString()})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {error && <p className="text-sm text-destructive">{error}</p>}
          {success && <p className="text-sm text-primary">Proof uploaded successfully!</p>}

          <Button onClick={handleSubmit} disabled={!file || uploading} className="w-full">
            {uploading ? "Uploading..." : "Submit Proof"}
          </Button>
        </CardContent>
      </Card>

      {/* Submission history */}
      <Card>
        <CardHeader className="flex flex-row items-center gap-2 pb-4">
          <ImageIcon className="h-5 w-5 text-primary" />
          <CardTitle className="text-lg">My Submissions</CardTitle>
          <Badge variant="secondary" className="ml-auto">{proofs.length}</Badge>
        </CardHeader>
        <CardContent>
          {proofs.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-8">No proofs submitted yet.</p>
          ) : (
            <ScrollArea className="h-[260px] pr-3">
              <div className="space-y-3">
                {proofs.map((p) => {
                  const cfg = statusConfig[p.status];
                  const Icon = cfg.icon;
                  return (
                    <div key={p.id} className="flex items-center gap-3 rounded-lg border p-3">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={p.file_url} alt="Proof" className="h-12 w-12 rounded object-cover shrink-0" />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs text-muted-foreground">
                          {new Date(p.created_at).toLocaleDateString()}
                        </p>
                        {p.admin_notes && (
                          <p className="text-xs text-muted-foreground mt-0.5 truncate">{p.admin_notes}</p>
                        )}
                      </div>
                      <Badge variant={cfg.variant} className="gap-1 shrink-0">
                        <Icon className={`h-3 w-3 ${cfg.color}`} />
                        {cfg.label}
                      </Badge>
                    </div>
                  );
                })}
              </div>
            </ScrollArea>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

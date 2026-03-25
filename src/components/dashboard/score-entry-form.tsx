"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ShimmerButton } from "@/components/magic-ui/shimmer-button";
import { BorderBeam } from "@/components/magic-ui/border-beam";
import { useScores } from "@/hooks/use-scores";
import { ClipboardPen } from "lucide-react";

export function ScoreEntryForm() {
  const { addScore, submitting, error } = useScores();
  const [score, setScore] = useState("");
  const [course, setCourse] = useState("");
  const [notes, setNotes] = useState("");
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!score) return;
    try {
      await addScore(Number(score), course || undefined, notes || undefined);
      setScore("");
      setCourse("");
      setNotes("");
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch {}
  };

  return (
    <Card className="relative overflow-hidden">
      <BorderBeam size={150} duration={12} />
      <CardHeader className="flex flex-row items-center gap-2 pb-4">
        <ClipboardPen className="h-5 w-5 text-primary" />
        <CardTitle className="text-lg">Submit Score</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="score">Score *</Label>
              <Input
                id="score"
                type="number"
                min={1}
                max={45}
                placeholder="36"
                value={score}
                onChange={(e) => setScore(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="course">Course Name</Label>
              <Input
                id="course"
                placeholder="Pine Valley GC"
                value={course}
                onChange={(e) => setCourse(e.target.value)}
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="notes">Notes</Label>
            <Textarea
              id="notes"
              placeholder="Any notes about your round..."
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>
          {error && <p className="text-sm text-destructive">{error}</p>}
          {success && <p className="text-sm text-primary">Score submitted!</p>}
          <ShimmerButton type="submit" disabled={submitting || !score} className="w-full">
            {submitting ? "Submitting..." : "Submit Score"}
          </ShimmerButton>
        </form>
      </CardContent>
    </Card>
  );
}

"use client";

import { useCallback, useEffect, useState } from "react";
import { fetchScores, submitScore, type ScoreStats } from "@/lib/services/scores";
import type { Score } from "@/types/database";

export function useScores() {
  const [scores, setScores] = useState<Score[]>([]);
  const [stats, setStats] = useState<ScoreStats>({ count: 0, average: 0, best: 0, worst: 0 });
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await fetchScores();
      setScores(data.scores);
      setStats(data.stats);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load scores");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const addScore = useCallback(async (score: number, courseName?: string, notes?: string) => {
    try {
      setSubmitting(true);
      setError(null);
      const data = await submitScore(score, courseName, notes);
      setScores(data.scores);
      // Recalculate stats from returned scores
      const s = data.scores;
      setStats({
        count: s.length,
        average: s.length ? Math.round((s.reduce((a, x) => a + x.score, 0) / s.length) * 10) / 10 : 0,
        best: s.length ? Math.min(...s.map((x) => x.score)) : 0,
        worst: s.length ? Math.max(...s.map((x) => x.score)) : 0,
      });
      return data.score;
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to submit score";
      setError(msg);
      throw err;
    } finally {
      setSubmitting(false);
    }
  }, []);

  return { scores, stats, loading, submitting, error, addScore, refresh: load };
}

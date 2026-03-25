import { getSupabase } from "@/lib/supabase/client";
import type { Score } from "@/types/database";

export interface ScoreStats {
  count: number;
  average: number;
  best: number;
  worst: number;
}

export interface ScoresResponse {
  scores: Score[];
  stats: ScoreStats;
}

export interface SubmitScoreResponse {
  score: Score;
  scores: Score[];
}

async function getAuthHeaders(): Promise<HeadersInit> {
  const sb = getSupabase();
  if (!sb) throw new Error("Supabase not configured");
  const { data } = await sb.auth.getSession();
  if (!data.session) throw new Error("Not authenticated");
  return {
    "Content-Type": "application/json",
    Authorization: `Bearer ${data.session.access_token}`,
  };
}

export async function fetchScores(): Promise<ScoresResponse> {
  const headers = await getAuthHeaders();
  const res = await fetch("/api/scores", { headers });
  if (!res.ok) {
    const { error } = await res.json();
    throw new Error(error || "Failed to fetch scores");
  }
  return res.json();
}

export async function submitScore(
  score: number,
  courseName?: string,
  notes?: string
): Promise<SubmitScoreResponse> {
  const headers = await getAuthHeaders();
  const res = await fetch("/api/scores", {
    method: "POST",
    headers,
    body: JSON.stringify({ score, course_name: courseName, notes }),
  });
  if (!res.ok) {
    const { error } = await res.json();
    throw new Error(error || "Failed to submit score");
  }
  return res.json();
}

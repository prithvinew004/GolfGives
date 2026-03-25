import { getSupabase } from "@/lib/supabase/client";
import type { TierKey } from "@/lib/draw-engine";

export interface DrawWinner {
  user_id: string;
  tier: TierKey;
  match_count: number;
  matched_numbers: number[];
  prize_amount: number;
  charity_donation: number;
  position?: number;
}

export interface DrawSummary {
  totalParticipants: number;
  fiveMatchCount: number;
  fourMatchCount: number;
  threeMatchCount: number;
}

export interface ExecuteDrawResponse {
  draw_id: string;
  winning_numbers: number[];
  summary: DrawSummary;
  winners: DrawWinner[];
}

export interface DrawResultResponse {
  draw: {
    id: string;
    title: string;
    draw_date: string;
    status: string;
    prize_value: number;
  };
  result: {
    winning_numbers: number[];
    total_participants: number;
    five_match_count: number;
    four_match_count: number;
    three_match_count: number;
    executed_at: string;
  } | null;
  winners: DrawWinner[];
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

export async function executeDraw(drawId: string): Promise<ExecuteDrawResponse> {
  const headers = await getAuthHeaders();
  const res = await fetch("/api/draws/execute", {
    method: "POST",
    headers,
    body: JSON.stringify({ draw_id: drawId }),
  });
  if (!res.ok) {
    const { error } = await res.json();
    throw new Error(error || "Failed to execute draw");
  }
  return res.json();
}

export async function fetchDrawResults(drawId: string): Promise<DrawResultResponse> {
  const res = await fetch(`/api/draws/results/${drawId}`);
  if (!res.ok) {
    const { error } = await res.json();
    throw new Error(error || "Failed to fetch draw results");
  }
  return res.json();
}

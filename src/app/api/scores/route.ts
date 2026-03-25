import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const MIN_SCORE = 1;
const MAX_SCORE = 45;
const MAX_STORED = 5;

interface ScoreRow {
  id: string;
  user_id: string;
  score: number;
  played_at: string;
  course_name: string | null;
  notes: string | null;
  created_at: string;
}

function getAuthenticatedClient(req: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;

  const token = req.headers.get("authorization")?.replace("Bearer ", "");
  if (!token) return null;

  return createClient(url, key, {
    global: { headers: { Authorization: `Bearer ${token}` } },
  });
}

// GET /api/scores — fetch user's latest 5 scores, newest first
export async function GET(req: NextRequest) {
  const supabase = getAuthenticatedClient(req);
  if (!supabase) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data, error } = await supabase
    .from("scores")
    .select("*")
    .eq("user_id", user.id)
    .order("played_at", { ascending: false })
    .limit(MAX_STORED);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const scores = (data ?? []) as ScoreRow[];
  const avg = scores.length
    ? Math.round((scores.reduce((sum, s) => sum + s.score, 0) / scores.length) * 10) / 10
    : 0;

  return NextResponse.json({
    scores,
    stats: {
      count: scores.length,
      average: avg,
      best: scores.length ? Math.min(...scores.map((s) => s.score)) : 0,
      worst: scores.length ? Math.max(...scores.map((s) => s.score)) : 0,
    },
  });
}

// POST /api/scores — submit a new score
export async function POST(req: NextRequest) {
  const supabase = getAuthenticatedClient(req);
  if (!supabase) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: { score?: number; course_name?: string; notes?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const { score, course_name, notes } = body;

  if (score === undefined || score === null) {
    return NextResponse.json({ error: "Score is required" }, { status: 400 });
  }
  if (!Number.isInteger(score) || score < MIN_SCORE || score > MAX_SCORE) {
    return NextResponse.json(
      { error: `Score must be an integer between ${MIN_SCORE} and ${MAX_SCORE}` },
      { status: 400 }
    );
  }

  // Insert new score
  const { data: inserted, error: insertError } = await supabase
    .from("scores")
    .insert({ user_id: user.id, score, course_name: course_name || null, notes: notes || null })
    .select("*")
    .single();

  if (insertError) {
    return NextResponse.json({ error: insertError.message }, { status: 500 });
  }

  // Prune: keep only latest 5 (DB trigger also handles this)
  const { data: allScores } = await supabase
    .from("scores")
    .select("id, played_at")
    .eq("user_id", user.id)
    .order("played_at", { ascending: false });

  const allRows = (allScores ?? []) as { id: string; played_at: string }[];
  if (allRows.length > MAX_STORED) {
    const idsToDelete = allRows.slice(MAX_STORED).map((s) => s.id);
    await supabase.from("scores").delete().in("id", idsToDelete);
  }

  // Return updated list
  const { data: latest } = await supabase
    .from("scores")
    .select("*")
    .eq("user_id", user.id)
    .order("played_at", { ascending: false })
    .limit(MAX_STORED);

  return NextResponse.json(
    { score: inserted as ScoreRow, scores: (latest ?? []) as ScoreRow[] },
    { status: 201 }
  );
}

import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

interface DrawResultRow {
  id: string;
  draw_id: string;
  winning_numbers: number[];
  total_participants: number;
  five_match_count: number;
  four_match_count: number;
  three_match_count: number;
  executed_at: string;
}

interface WinnerRow {
  id: string;
  user_id: string;
  prize_amount: number;
  charity_donation: number;
  position: number;
  match_count: number;
  matched_numbers: number[];
  tier: string;
}

interface DrawRow {
  id: string;
  title: string;
  draw_date: string;
  status: string;
  prize_value: number;
}

export async function GET(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) {
    return NextResponse.json({ error: "Server config error" }, { status: 500 });
  }

  const supabase = createClient(url, key);
  const drawId = params.id;

  // Fetch draw
  const { data: drawData, error: drawError } = await supabase
    .from("draws")
    .select("id, title, draw_date, status, prize_value")
    .eq("id", drawId)
    .single();

  if (drawError || !drawData) {
    return NextResponse.json({ error: "Draw not found" }, { status: 404 });
  }
  const draw = drawData as DrawRow;

  // Fetch results
  const { data: resultData } = await supabase
    .from("draw_results")
    .select("*")
    .eq("draw_id", drawId)
    .single();

  const result = resultData as DrawResultRow | null;

  // Fetch winners
  const { data: winnersData } = await supabase
    .from("winners")
    .select("id, user_id, prize_amount, charity_donation, position, match_count, matched_numbers, tier")
    .eq("draw_id", drawId)
    .order("position", { ascending: true });

  const winners = (winnersData ?? []) as WinnerRow[];

  return NextResponse.json({
    draw: {
      id: draw.id,
      title: draw.title,
      draw_date: draw.draw_date,
      status: draw.status,
      prize_value: draw.prize_value,
    },
    result: result
      ? {
          winning_numbers: result.winning_numbers,
          total_participants: result.total_participants,
          five_match_count: result.five_match_count,
          four_match_count: result.four_match_count,
          three_match_count: result.three_match_count,
          executed_at: result.executed_at,
        }
      : null,
    winners: winners.map((w) => ({
      user_id: w.user_id,
      position: w.position,
      tier: w.tier,
      match_count: w.match_count,
      matched_numbers: w.matched_numbers,
      prize_amount: w.prize_amount,
      charity_donation: w.charity_donation,
    })),
  });
}

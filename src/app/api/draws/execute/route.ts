import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { executeDraw, type UserScoreSet } from "@/lib/draw-engine";
import { sendNotification } from "@/lib/email/notifications";

interface ProfileRow {
  id: string;
  role: string;
  donation_percentage: number;
  selected_charity_id: string | null;
}

interface ScoreRow {
  user_id: string;
  score: number;
}

interface DrawRow {
  id: string;
  status: string;
  prize_value: number;
}

function getServiceClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key);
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

// POST /api/draws/execute — run the monthly draw
export async function POST(req: NextRequest) {
  // 1. Authenticate caller
  const authClient = getAuthenticatedClient(req);
  if (!authClient) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { data: { user } } = await authClient.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // 2. Verify admin role
  const { data: profile } = await authClient
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (!profile || (profile as ProfileRow).role !== "admin") {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  // 3. Parse draw_id and options from body
  let body: { draw_id?: string; mode?: string; jackpot_carry_over?: number };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }
  if (!body.draw_id) {
    return NextResponse.json({ error: "draw_id is required" }, { status: 400 });
  }

  // 4. Use service role client for cross-user data access
  const supabase = getServiceClient();
  if (!supabase) {
    return NextResponse.json({ error: "Server configuration error" }, { status: 500 });
  }

  // 5. Validate draw exists and is in 'open' status
  const { data: drawData, error: drawError } = await supabase
    .from("draws")
    .select("id, status, prize_value")
    .eq("id", body.draw_id)
    .single();

  if (drawError || !drawData) {
    return NextResponse.json({ error: "Draw not found" }, { status: 404 });
  }
  const draw = drawData as DrawRow;
  if (draw.status !== "open") {
    return NextResponse.json(
      { error: `Draw is '${draw.status}', must be 'open' to execute` },
      { status: 400 }
    );
  }

  // 6. Fetch all users with scores
  const { data: allScores } = await supabase
    .from("scores")
    .select("user_id, score")
    .order("played_at", { ascending: false });

  const { data: allProfiles } = await supabase
    .from("profiles")
    .select("id, role, donation_percentage, selected_charity_id");

  if (!allScores || !allProfiles) {
    return NextResponse.json({ error: "Failed to fetch participant data" }, { status: 500 });
  }

  const scores = allScores as ScoreRow[];
  const profiles = allProfiles as ProfileRow[];

  // 7. Build participant list — group scores by user (latest 5 only)
  const scoresByUser = new Map<string, number[]>();
  for (const s of scores) {
    const existing = scoresByUser.get(s.user_id) ?? [];
    if (existing.length < 5) {
      existing.push(s.score);
      scoresByUser.set(s.user_id, existing);
    }
  }

  const profileMap = new Map(profiles.map((p) => [p.id, p]));

  const participants: UserScoreSet[] = [];
  scoresByUser.forEach((userScores, userId) => {
    const prof = profileMap.get(userId);
    participants.push({
      userId,
      scores: userScores,
      donationPercentage: prof?.donation_percentage ?? 10,
      selectedCharityId: prof?.selected_charity_id ?? null,
    });
  });

  if (participants.length === 0) {
    return NextResponse.json({ error: "No participants with scores found" }, { status: 400 });
  }

  // 8. Execute draw engine with mode and jackpot carry-over
  const outcome = executeDraw(participants, draw.prize_value, undefined, {
    mode: (body.mode as any) || "random",
    jackpotCarryOver: body.jackpot_carry_over || 0,
  });

  // 9. Store draw_results
  const { error: resultError } = await supabase.from("draw_results").insert({
    draw_id: draw.id,
    winning_numbers: outcome.winningNumbers,
    total_participants: outcome.summary.totalParticipants,
    five_match_count: outcome.summary.fiveMatchCount,
    four_match_count: outcome.summary.fourMatchCount,
    three_match_count: outcome.summary.threeMatchCount,
  });

  if (resultError) {
    return NextResponse.json({ error: `Failed to store results: ${resultError.message}` }, { status: 500 });
  }

  // 10. Store winners
  if (outcome.winners.length > 0) {
    const winnerRows = outcome.winners.map((w, i) => ({
      draw_id: draw.id,
      user_id: w.userId,
      prize_amount: w.prizeAmount,
      charity_donation: w.charityDonation,
      position: i + 1,
      match_count: w.matchCount,
      matched_numbers: w.matchedNumbers,
      tier: w.tier,
    }));

    const { error: winnerError } = await supabase.from("winners").insert(winnerRows);
    if (winnerError) {
      return NextResponse.json({ error: `Failed to store winners: ${winnerError.message}` }, { status: 500 });
    }

    // 11. Update charity totals for winners with charity donations
    for (const w of outcome.winners) {
      if (w.charityDonation > 0 && w.selectedCharityId) {
        await supabase.rpc("increment_charity_total", {
          cid: w.selectedCharityId,
          amount: w.charityDonation,
        }).then(() => {});
      }
    }
  }

  // 12. Mark draw as completed
  await supabase
    .from("draws")
    .update({ status: "completed" })
    .eq("id", draw.id);

  // 13. Send email notifications to winners
  for (const w of outcome.winners) {
    const { data: userData } = await supabase.from("profiles").select("email, full_name").eq("id", w.userId).single();
    if (userData) {
      await sendNotification("winner_notification", {
        email: (userData as any).email,
        name: (userData as any).full_name,
        matchCount: w.matchCount,
        drawTitle: draw.id,
        prizeAmount: w.prizeAmount,
      });
    }
  }

  return NextResponse.json({
    draw_id: draw.id,
    winning_numbers: outcome.winningNumbers,
    jackpot_rollover: outcome.jackpotRollover,
    summary: outcome.summary,
    winners: outcome.winners.map((w) => ({
      user_id: w.userId,
      tier: w.tier,
      match_count: w.matchCount,
      matched_numbers: w.matchedNumbers,
      prize_amount: w.prizeAmount,
      charity_donation: w.charityDonation,
    })),
  }, { status: 201 });
}

import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { sendNotification } from "@/lib/email/notifications";

function getServiceClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key);
}

function getAuthClient(req: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  const token = req.headers.get("authorization")?.replace("Bearer ", "");
  if (!token) return null;
  return createClient(url, key, { global: { headers: { Authorization: `Bearer ${token}` } } });
}

async function verifyAdmin(req: NextRequest) {
  const auth = getAuthClient(req);
  if (!auth) return null;
  const { data: { user } } = await auth.auth.getUser();
  if (!user) return null;
  const service = getServiceClient();
  if (!service) return null;
  const { data: profile } = await service.from("profiles").select("role").eq("id", user.id).single();
  if (profile?.role !== "admin") return null;
  return { user, service };
}

// GET /api/admin?resource=users|charities|draws|winners|analytics
export async function GET(req: NextRequest) {
  const ctx = await verifyAdmin(req);
  if (!ctx) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { service } = ctx;
  const resource = req.nextUrl.searchParams.get("resource");

  if (resource === "users") {
    const { data } = await service.from("profiles").select("*, subscriptions(plan, status, current_period_end)").order("created_at", { ascending: false });
    return NextResponse.json({ users: data ?? [] });
  }
  if (resource === "charities") {
    const { data } = await service.from("charities").select("*").order("created_at", { ascending: false });
    return NextResponse.json({ charities: data ?? [] });
  }
  if (resource === "draws") {
    const { data } = await service.from("draws").select("*, draw_results(*)").order("draw_date", { ascending: false });
    return NextResponse.json({ draws: data ?? [] });
  }
  if (resource === "winners") {
    const { data } = await service.from("winners").select("*, profiles:user_id(full_name, email), draws:draw_id(title)").order("created_at", { ascending: false });
    return NextResponse.json({ winners: data ?? [] });
  }
  if (resource === "analytics") {
    const [users, subs, charities, draws, winners, donations] = await Promise.all([
      service.from("profiles").select("id", { count: "exact", head: true }),
      service.from("subscriptions").select("id", { count: "exact", head: true }).eq("status", "active"),
      service.from("charities").select("total_raised"),
      service.from("draws").select("id, status, prize_value"),
      service.from("winners").select("prize_amount, charity_donation"),
      service.from("donations").select("amount"),
    ]);
    const totalDonated = (charities.data ?? []).reduce((a: number, c: any) => a + (c.total_raised || 0), 0)
      + (donations.data ?? []).reduce((a: number, d: any) => a + (d.amount || 0), 0);
    const totalPrizePool = (draws.data ?? []).reduce((a: number, d: any) => a + (d.prize_value || 0), 0);
    const totalPrizesPaid = (winners.data ?? []).reduce((a: number, w: any) => a + (w.prize_amount || 0), 0);
    return NextResponse.json({
      analytics: {
        totalUsers: users.count ?? 0,
        activeSubscriptions: subs.count ?? 0,
        totalDonated,
        totalPrizePool,
        totalPrizesPaid,
        drawsCompleted: (draws.data ?? []).filter((d: any) => d.status === "completed").length,
        totalWinners: (winners.data ?? []).length,
      },
    });
  }
  return NextResponse.json({ error: "Invalid resource" }, { status: 400 });
}

// PATCH /api/admin — update user, charity, winner
export async function PATCH(req: NextRequest) {
  const ctx = await verifyAdmin(req);
  if (!ctx) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { service } = ctx;
  const body = await req.json();
  const { resource, id, ...updates } = body;

  if (resource === "users" && id) {
    const { data, error } = await service.from("profiles").update(updates).eq("id", id).select("*").single();
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ user: data });
  }
  if (resource === "charities" && id) {
    const { data, error } = await service.from("charities").update(updates).eq("id", id).select("*").single();
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ charity: data });
  }
  if (resource === "winners" && id) {
    const { data, error } = await service.from("winners").update(updates).eq("id", id).select("*, profiles:user_id(full_name, email)").single();
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    // Send payout email when marked as claimed/paid
    if (updates.claimed && data) {
      const profile = (data as any).profiles;
      if (profile?.email) {
        await sendNotification("payout_completed", {
          email: profile.email,
          name: profile.full_name,
          amount: (data as any).prize_amount,
          charityDonation: (data as any).charity_donation,
        });
      }
    }
    return NextResponse.json({ winner: data });
  }
  if (resource === "scores" && id) {
    const { data, error } = await service.from("scores").update(updates).eq("id", id).select("*").single();
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ score: data });
  }
  if (resource === "subscriptions" && id) {
    const { data, error } = await service.from("subscriptions").update(updates).eq("user_id", id).select("*").single();
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ subscription: data });
  }
  return NextResponse.json({ error: "Invalid resource" }, { status: 400 });
}

// POST /api/admin — create charity, simulate draw
export async function POST(req: NextRequest) {
  const ctx = await verifyAdmin(req);
  if (!ctx) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { service } = ctx;
  const body = await req.json();
  const { resource, ...payload } = body;

  if (resource === "charities") {
    const { data, error } = await service.from("charities").insert(payload).select("*").single();
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ charity: data }, { status: 201 });
  }
  return NextResponse.json({ error: "Invalid resource" }, { status: 400 });
}

// DELETE /api/admin?resource=charities&id=xxx
export async function DELETE(req: NextRequest) {
  const ctx = await verifyAdmin(req);
  if (!ctx) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { service } = ctx;
  const resource = req.nextUrl.searchParams.get("resource");
  const id = req.nextUrl.searchParams.get("id");

  if (resource === "charities" && id) {
    const { error } = await service.from("charities").delete().eq("id", id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ success: true });
  }
  return NextResponse.json({ error: "Invalid resource" }, { status: 400 });
}

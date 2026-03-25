import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

function getServiceClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key);
}

// GET /api/draws/schedule — cron endpoint to auto-open/close draws
// Call via Vercel Cron or external scheduler with CRON_SECRET header
export async function GET(req: NextRequest) {
  const secret = req.headers.get("authorization")?.replace("Bearer ", "");
  if (process.env.CRON_SECRET && secret !== process.env.CRON_SECRET) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const service = getServiceClient();
  if (!service) return NextResponse.json({ error: "Not configured" }, { status: 500 });

  const now = new Date().toISOString();
  const actions: string[] = [];

  // Auto-open upcoming draws whose draw_date has arrived
  const { data: toOpen } = await service
    .from("draws")
    .update({ status: "open" })
    .eq("status", "upcoming")
    .lte("draw_date", now)
    .select("id");
  if (toOpen?.length) actions.push(`Opened ${toOpen.length} draw(s)`);

  // Auto-close draws open 24+ hours past draw_date
  const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const { data: toClose } = await service
    .from("draws")
    .update({ status: "closed" })
    .eq("status", "open")
    .lte("draw_date", cutoff)
    .select("id");
  if (toClose?.length) actions.push(`Closed ${toClose.length} draw(s)`);

  // Auto-create next month's draw if none exists
  const nextMonth = new Date();
  nextMonth.setMonth(nextMonth.getMonth() + 1, 1);
  nextMonth.setHours(18, 0, 0, 0);
  const monthStart = new Date(nextMonth.getFullYear(), nextMonth.getMonth(), 1).toISOString();
  const monthEnd = new Date(nextMonth.getFullYear(), nextMonth.getMonth() + 1, 0).toISOString();

  const { data: existing } = await service
    .from("draws")
    .select("id")
    .gte("draw_date", monthStart)
    .lte("draw_date", monthEnd)
    .limit(1);

  if (!existing?.length) {
    const title = `Monthly Draw — ${nextMonth.toLocaleString("en-US", { month: "long", year: "numeric" })}`;
    await service.from("draws").insert({
      title,
      draw_date: nextMonth.toISOString(),
      status: "upcoming",
      prize_value: 5000,
      description: "Automated monthly prize draw",
    });
    actions.push(`Created draw: ${title}`);
  }

  return NextResponse.json({ ok: true, actions, timestamp: now });
}

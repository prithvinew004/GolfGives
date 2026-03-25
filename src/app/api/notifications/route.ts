import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { sendNotification, type NotificationType } from "@/lib/email/notifications";

function getAuthClient(req: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  const token = req.headers.get("authorization")?.replace("Bearer ", "");
  if (!token) return null;
  return createClient(url, key, { global: { headers: { Authorization: `Bearer ${token}` } } });
}

// POST /api/notifications — send an email notification
export async function POST(req: NextRequest) {
  const auth = getAuthClient(req);
  if (!auth) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { data: { user } } = await auth.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let body: { type: NotificationType; data?: Record<string, any> };
  try { body = await req.json(); } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const payload = {
    email: user.email,
    name: user.user_metadata?.full_name || user.email,
    ...body.data,
  };

  const sent = await sendNotification(body.type, payload);
  return NextResponse.json({ sent });
}

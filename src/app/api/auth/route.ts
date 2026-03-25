import { createServerClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

export async function GET() {
  const supabase = createServerClient();
  if (!supabase) {
    return NextResponse.json({ authenticated: false, user: null });
  }
  const { data: { session } } = await supabase.auth.getSession();
  return NextResponse.json({
    authenticated: !!session,
    user: session?.user ?? null,
  });
}

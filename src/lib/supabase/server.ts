import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import { cookies } from "next/headers";

export function createServerClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key || !url.startsWith("http")) return null;

  const cookieStore = cookies();
  return createClient<Database>(url, key, {
    global: { headers: { cookie: cookieStore.toString() } },
  });
}

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";

let client: SupabaseClient<Database> | null = null;

export function getSupabase() {
  if (client) return client;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key || !url.startsWith("http")) {
    // Return a dummy client that won't crash during build/SSG
    return null;
  }
  client = createClient<Database>(url, key);
  return client;
}

// For backward compat — guarded access
export const supabase = typeof window !== "undefined" ? getSupabase() : null;

import { getSupabase } from "@/lib/supabase/client";

async function getHeaders(): Promise<HeadersInit> {
  const sb = getSupabase();
  if (!sb) throw new Error("Not configured");
  const { data } = await sb.auth.getSession();
  if (!data.session) throw new Error("Not authenticated");
  return { Authorization: `Bearer ${data.session.access_token}`, "Content-Type": "application/json" };
}

export async function adminFetch(resource: string) {
  const headers = await getHeaders();
  const res = await fetch(`/api/admin?resource=${resource}`, { headers });
  if (!res.ok) { const { error } = await res.json(); throw new Error(error || "Failed"); }
  return res.json();
}

export async function adminPatch(resource: string, id: string, updates: Record<string, any>) {
  const headers = await getHeaders();
  const res = await fetch("/api/admin", { method: "PATCH", headers, body: JSON.stringify({ resource, id, ...updates }) });
  if (!res.ok) { const { error } = await res.json(); throw new Error(error || "Failed"); }
  return res.json();
}

export async function adminCreate(resource: string, payload: Record<string, any>) {
  const headers = await getHeaders();
  const res = await fetch("/api/admin", { method: "POST", headers, body: JSON.stringify({ resource, ...payload }) });
  if (!res.ok) { const { error } = await res.json(); throw new Error(error || "Failed"); }
  return res.json();
}

export async function adminDelete(resource: string, id: string) {
  const headers = await getHeaders();
  const res = await fetch(`/api/admin?resource=${resource}&id=${id}`, { method: "DELETE", headers });
  if (!res.ok) { const { error } = await res.json(); throw new Error(error || "Failed"); }
  return res.json();
}

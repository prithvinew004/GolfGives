import { getSupabase } from "@/lib/supabase/client";
import type { ScoreProof } from "@/types/database";

async function getAuthHeaders(): Promise<HeadersInit> {
  const sb = getSupabase();
  if (!sb) throw new Error("Supabase not configured");
  const { data } = await sb.auth.getSession();
  if (!data.session) throw new Error("Not authenticated");
  return { Authorization: `Bearer ${data.session.access_token}` };
}

export async function fetchProofs(admin = false, status?: string): Promise<ScoreProof[]> {
  const headers = await getAuthHeaders();
  const params = new URLSearchParams();
  if (admin) params.set("admin", "true");
  if (status) params.set("status", status);
  const res = await fetch(`/api/proofs?${params}`, { headers });
  if (!res.ok) {
    const { error } = await res.json();
    throw new Error(error || "Failed to fetch proofs");
  }
  const { proofs } = await res.json();
  return proofs;
}

export async function uploadProof(file: File, scoreId?: string): Promise<ScoreProof> {
  const headers = await getAuthHeaders();
  const form = new FormData();
  form.append("file", file);
  if (scoreId) form.append("score_id", scoreId);
  // Don't set Content-Type — browser sets multipart boundary automatically
  const res = await fetch("/api/proofs", {
    method: "POST",
    headers: { Authorization: (headers as Record<string, string>).Authorization },
    body: form,
  });
  if (!res.ok) {
    const { error } = await res.json();
    throw new Error(error || "Failed to upload proof");
  }
  const { proof } = await res.json();
  return proof;
}

export async function reviewProof(
  id: string,
  status: "approved" | "rejected",
  adminNotes?: string
): Promise<ScoreProof> {
  const headers = await getAuthHeaders();
  const res = await fetch("/api/proofs", {
    method: "PATCH",
    headers: { ...headers, "Content-Type": "application/json" },
    body: JSON.stringify({ id, status, admin_notes: adminNotes }),
  });
  if (!res.ok) {
    const { error } = await res.json();
    throw new Error(error || "Failed to review proof");
  }
  const { proof } = await res.json();
  return proof;
}

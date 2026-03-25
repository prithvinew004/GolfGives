"use client";

import { useCallback, useEffect, useState } from "react";
import {
  fetchProofs,
  uploadProof,
  reviewProof,
} from "@/lib/services/proofs";
import type { ScoreProof } from "@/types/database";

export function useProofs(admin = false) {
  const [proofs, setProofs] = useState<ScoreProof[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (status?: string) => {
    try {
      setLoading(true);
      setError(null);
      const data = await fetchProofs(admin, status);
      setProofs(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load proofs");
    } finally {
      setLoading(false);
    }
  }, [admin]);

  useEffect(() => { load(); }, [load]);

  const upload = useCallback(async (file: File, scoreId?: string) => {
    try {
      setUploading(true);
      setError(null);
      const proof = await uploadProof(file, scoreId);
      setProofs((prev) => [proof, ...prev]);
      return proof;
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Upload failed";
      setError(msg);
      throw err;
    } finally {
      setUploading(false);
    }
  }, []);

  const review = useCallback(async (id: string, status: "approved" | "rejected", notes?: string) => {
    try {
      setError(null);
      const updated = await reviewProof(id, status, notes);
      setProofs((prev) => prev.map((p) => (p.id === id ? updated : p)));
      return updated;
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Review failed";
      setError(msg);
      throw err;
    }
  }, []);

  return { proofs, loading, uploading, error, upload, review, refresh: load };
}

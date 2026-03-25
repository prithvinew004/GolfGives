"use client";

import { useEffect, useState, useCallback } from "react";
import { getSupabase } from "@/lib/supabase/client";
import type { User } from "@supabase/supabase-js";

export function useAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const sb = getSupabase();
    if (!sb) { setLoading(false); return; }

    // onAuthStateChange fires INITIAL_SESSION first, then any subsequent changes.
    // This is the most reliable way to know when auth state is ready.
    const { data: { subscription } } = sb.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  const signIn = useCallback((email: string, password: string) => {
    const sb = getSupabase();
    if (!sb) return Promise.resolve({ data: null, error: new Error("Supabase not configured") });
    return sb.auth.signInWithPassword({ email, password });
  }, []);

  const signUp = useCallback((email: string, password: string, fullName: string) => {
    const sb = getSupabase();
    if (!sb) return Promise.resolve({ data: null, error: new Error("Supabase not configured") });
    return sb.auth.signUp({ email, password, options: { data: { full_name: fullName } } });
  }, []);

  const signOut = useCallback(() => {
    const sb = getSupabase();
    if (!sb) return Promise.resolve({ error: null });
    return sb.auth.signOut();
  }, []);

  const signInWithGoogle = useCallback(() => {
    const sb = getSupabase();
    if (!sb) return;
    return sb.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/callback` },
    });
  }, []);

  return { user, loading, signIn, signUp, signOut, signInWithGoogle };
}

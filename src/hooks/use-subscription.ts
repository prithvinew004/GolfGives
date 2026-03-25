"use client";

import { useEffect, useState } from "react";
import { getSupabase } from "@/lib/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import type { Subscription } from "@/types/database";

export function useSubscription() {
  const { user, loading: authLoading } = useAuth();
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (authLoading) return;
    if (!user) { setLoading(false); return; }
    const sb = getSupabase();
    if (!sb) { setLoading(false); return; }
    sb.from("subscriptions").select("*").eq("user_id", user.id).single()
      .then(({ data }) => { setSubscription(data as Subscription | null); setLoading(false); });
  }, [user, authLoading]);

  const isActive = subscription?.status === "active" &&
    new Date(subscription.current_period_end) > new Date();

  return { subscription, loading: loading || authLoading, isActive };
}

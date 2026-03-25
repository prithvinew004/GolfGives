"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { getSupabase } from "@/lib/supabase/client";
import { PageLoader } from "@/components/shared/spinner";

export default function CallbackPage() {
  const router = useRouter();

  useEffect(() => {
    const sb = getSupabase();
    if (!sb) return;

    // Supabase puts tokens in the URL hash after OAuth redirect.
    // getSession() will automatically pick them up and establish the session.
    sb.auth.getSession().then(({ data: { session } }) => {
      router.replace(session ? "/dashboard" : "/login");
    });
  }, [router]);

  return <PageLoader />;
}

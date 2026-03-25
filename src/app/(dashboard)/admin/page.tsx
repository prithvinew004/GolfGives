"use client";

import { useAuth } from "@/hooks/use-auth";
import { useEffect, useState } from "react";
import { getSupabase } from "@/lib/supabase/client";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { FadeIn } from "@/components/magic-ui/fade-in";
import { PageLoader } from "@/components/shared/spinner";
import { UserManagement } from "@/components/admin/user-management";
import { CharityManagement } from "@/components/admin/charity-management";
import { DrawEnginePanel } from "@/components/admin/draw-engine-panel";
import { WinnerVerification } from "@/components/admin/winner-verification";
import { AnalyticsOverview } from "@/components/admin/analytics-overview";
import { ProofReview } from "@/components/admin/proof-review";
import { Users, Heart, Dices, ShieldCheck, BarChart3, ImageIcon } from "lucide-react";

export default function AdminPage() {
  const { user, loading } = useAuth();
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);

  useEffect(() => {
    if (!loading && !user) { window.location.href = "/login"; return; }
    if (!user) return;
    const sb = getSupabase();
    if (!sb) { setIsAdmin(false); return; }
    sb.from("profiles").select("role").eq("id", user.id).single()
      .then(({ data }) => setIsAdmin((data as any)?.role === "admin"));
  }, [user, loading]);

  if (loading || !user || isAdmin === null) return <PageLoader />;
  if (!isAdmin) return (
    <div className="container py-20 text-center">
      <h1 className="text-2xl font-bold">Access Denied</h1>
      <p className="text-muted-foreground mt-2">You do not have admin privileges.</p>
    </div>
  );

  return (
    <div className="container py-8 space-y-6">
      <FadeIn>
        <h1 className="text-3xl font-bold">Admin Dashboard</h1>
        <p className="text-muted-foreground mt-1">Manage users, charities, draws, and platform analytics.</p>
      </FadeIn>

      <FadeIn delay={0.1}>
        <Tabs defaultValue="analytics" className="space-y-6">
          <TabsList className="grid w-full grid-cols-6 h-auto">
            <TabsTrigger value="analytics" className="gap-1.5 text-xs sm:text-sm py-2">
              <BarChart3 className="h-4 w-4 hidden sm:block" />Analytics
            </TabsTrigger>
            <TabsTrigger value="users" className="gap-1.5 text-xs sm:text-sm py-2">
              <Users className="h-4 w-4 hidden sm:block" />Users
            </TabsTrigger>
            <TabsTrigger value="charities" className="gap-1.5 text-xs sm:text-sm py-2">
              <Heart className="h-4 w-4 hidden sm:block" />Charities
            </TabsTrigger>
            <TabsTrigger value="draws" className="gap-1.5 text-xs sm:text-sm py-2">
              <Dices className="h-4 w-4 hidden sm:block" />Draws
            </TabsTrigger>
            <TabsTrigger value="winners" className="gap-1.5 text-xs sm:text-sm py-2">
              <ShieldCheck className="h-4 w-4 hidden sm:block" />Winners
            </TabsTrigger>
            <TabsTrigger value="proofs" className="gap-1.5 text-xs sm:text-sm py-2">
              <ImageIcon className="h-4 w-4 hidden sm:block" />Proofs
            </TabsTrigger>
          </TabsList>
          <TabsContent value="analytics"><FadeIn><AnalyticsOverview /></FadeIn></TabsContent>
          <TabsContent value="users"><FadeIn><UserManagement /></FadeIn></TabsContent>
          <TabsContent value="charities"><FadeIn><CharityManagement /></FadeIn></TabsContent>
          <TabsContent value="draws"><FadeIn><DrawEnginePanel /></FadeIn></TabsContent>
          <TabsContent value="winners"><FadeIn><WinnerVerification /></FadeIn></TabsContent>
          <TabsContent value="proofs"><FadeIn><ProofReview /></FadeIn></TabsContent>
        </Tabs>
      </FadeIn>
    </div>
  );
}

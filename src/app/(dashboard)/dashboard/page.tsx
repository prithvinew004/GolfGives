"use client";

import { useAuth } from "@/hooks/use-auth";
import { useEffect } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { FadeIn } from "@/components/magic-ui/fade-in";
import { PageLoader } from "@/components/shared/spinner";
import { ScoreEntryForm } from "@/components/dashboard/score-entry-form";
import { ScoreHistory } from "@/components/dashboard/score-history";
import { CharitySelection } from "@/components/dashboard/charity-selection";
import { SubscriptionStatus } from "@/components/dashboard/subscription-status";
import { WinningsSummary } from "@/components/dashboard/winnings-summary";
import { DrawParticipation } from "@/components/dashboard/draw-participation";
import { ProofUpload } from "@/components/dashboard/proof-upload";
import { SubscriptionGate } from "@/components/shared/subscription-gate";
import { ClipboardPen, Heart, CreditCard, Trophy, Camera, Dices } from "lucide-react";

export default function DashboardPage() {
  const { user, loading } = useAuth();

  useEffect(() => {
    if (!loading && !user) window.location.href = "/login";
  }, [user, loading]);

  if (loading || !user) return <PageLoader />;

  return (
    <div className="container py-8 space-y-6">
      <FadeIn>
        <h1 className="text-3xl font-bold">
          Welcome back{user.user_metadata?.full_name ? `, ${user.user_metadata.full_name}` : ""}!
        </h1>
        <p className="text-muted-foreground mt-1">Manage your scores, charities, and winnings.</p>
      </FadeIn>

      <FadeIn delay={0.1}>
        <Tabs defaultValue="scores" className="space-y-6">
          <TabsList className="grid w-full grid-cols-6 h-auto">
            <TabsTrigger value="scores" className="gap-1.5 text-xs sm:text-sm py-2">
              <ClipboardPen className="h-4 w-4 hidden sm:block" />Scores
            </TabsTrigger>
            <TabsTrigger value="draws" className="gap-1.5 text-xs sm:text-sm py-2">
              <Dices className="h-4 w-4 hidden sm:block" />Draws
            </TabsTrigger>
            <TabsTrigger value="charity" className="gap-1.5 text-xs sm:text-sm py-2">
              <Heart className="h-4 w-4 hidden sm:block" />Charity
            </TabsTrigger>
            <TabsTrigger value="subscription" className="gap-1.5 text-xs sm:text-sm py-2">
              <CreditCard className="h-4 w-4 hidden sm:block" />Plan
            </TabsTrigger>
            <TabsTrigger value="winnings" className="gap-1.5 text-xs sm:text-sm py-2">
              <Trophy className="h-4 w-4 hidden sm:block" />Winnings
            </TabsTrigger>
            <TabsTrigger value="proofs" className="gap-1.5 text-xs sm:text-sm py-2">
              <Camera className="h-4 w-4 hidden sm:block" />Proofs
            </TabsTrigger>
          </TabsList>

          <TabsContent value="scores">
            <SubscriptionGate>
              <div className="grid lg:grid-cols-2 gap-6">
                <FadeIn><ScoreEntryForm /></FadeIn>
                <FadeIn delay={0.1}><ScoreHistory /></FadeIn>
              </div>
            </SubscriptionGate>
          </TabsContent>

          <TabsContent value="draws">
            <SubscriptionGate>
              <div className="max-w-xl mx-auto">
                <FadeIn><DrawParticipation /></FadeIn>
              </div>
            </SubscriptionGate>
          </TabsContent>

          <TabsContent value="charity">
            <div className="max-w-xl mx-auto">
              <FadeIn><CharitySelection /></FadeIn>
            </div>
          </TabsContent>

          <TabsContent value="subscription">
            <div className="max-w-xl mx-auto">
              <FadeIn><SubscriptionStatus /></FadeIn>
            </div>
          </TabsContent>

          <TabsContent value="winnings">
            <FadeIn><WinningsSummary /></FadeIn>
          </TabsContent>

          <TabsContent value="proofs">
            <div className="max-w-xl mx-auto">
              <FadeIn><ProofUpload /></FadeIn>
            </div>
          </TabsContent>
        </Tabs>
      </FadeIn>
    </div>
  );
}

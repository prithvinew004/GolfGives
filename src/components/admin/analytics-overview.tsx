"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { MagicCard } from "@/components/magic-ui/magic-card";
import { NumberTicker } from "@/components/magic-ui/number-ticker";
import { BorderBeam } from "@/components/magic-ui/border-beam";
import { Progress } from "@/components/ui/progress";
import { Spinner } from "@/components/shared/spinner";
import { adminFetch } from "@/lib/services/admin";
import { BarChart3, Users, Heart, DollarSign, Trophy, Dices, CreditCard } from "lucide-react";

export function AnalyticsOverview() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminFetch("analytics").then(({ analytics }) => setData(analytics)).catch(() => {}).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="flex justify-center py-20"><Spinner className="h-10 w-10" /></div>;
  if (!data) return <p className="text-center text-muted-foreground py-10">Failed to load analytics.</p>;

  const stats = [
    { label: "Total Users", value: data.totalUsers, icon: Users, color: "text-blue-500" },
    { label: "Active Subscriptions", value: data.activeSubscriptions, icon: CreditCard, color: "text-purple-500" },
    { label: "Total Donated", value: data.totalDonated, icon: Heart, color: "text-destructive", prefix: "$" },
    { label: "Prize Pool", value: data.totalPrizePool, icon: DollarSign, color: "text-primary", prefix: "$" },
    { label: "Prizes Paid", value: data.totalPrizesPaid, icon: DollarSign, color: "text-amber-500", prefix: "$" },
    { label: "Draws Completed", value: data.drawsCompleted, icon: Dices, color: "text-amber-500" },
    { label: "Total Winners", value: data.totalWinners, icon: Trophy, color: "text-primary" },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {stats.map((s) => (
          <MagicCard key={s.label} className="p-4">
            <s.icon className={`h-4 w-4 ${s.color}`} />
            <p className="text-2xl font-bold mt-2"><NumberTicker value={s.value || 0} prefix={s.prefix} /></p>
            <p className="text-xs text-muted-foreground">{s.label}</p>
          </MagicCard>
        ))}
      </div>

      <Card className="relative overflow-hidden">
        <BorderBeam size={120} duration={12} colorFrom="#2D5A27" colorTo="#7BC950" />
        <CardHeader className="flex flex-row items-center gap-2 pb-4">
          <BarChart3 className="h-5 w-5 text-primary" />
          <CardTitle className="text-lg">Platform Summary</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-1.5">
            <div className="flex justify-between text-sm">
              <span>Subscription Rate</span>
              <span className="font-medium">{data.totalUsers ? Math.round((data.activeSubscriptions / data.totalUsers) * 100) : 0}%</span>
            </div>
            <Progress value={data.totalUsers ? (data.activeSubscriptions / data.totalUsers) * 100 : 0} className="h-2" />
          </div>
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div><span className="text-muted-foreground">Revenue (est.)</span><p className="font-semibold">${((data.activeSubscriptions || 0) * 79).toLocaleString()}/mo</p></div>
            <div><span className="text-muted-foreground">Charity Impact</span><p className="font-semibold text-primary">${(data.totalDonated || 0).toLocaleString()}</p></div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

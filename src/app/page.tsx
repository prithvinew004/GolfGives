"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ShimmerButton } from "@/components/magic-ui/shimmer-button";
import { FadeIn } from "@/components/magic-ui/fade-in";
import { NumberTicker } from "@/components/magic-ui/number-ticker";
import { MagicCard } from "@/components/magic-ui/magic-card";
import { BorderBeam } from "@/components/magic-ui/border-beam";
import { SectionHeader } from "@/components/shared/section-header";
import { PlanCard } from "@/components/shared/plan-card";
import { plans } from "@/config/site";
import { getSupabase } from "@/lib/supabase/client";
import { Heart, Trophy, Users, Target, Gift, TrendingUp } from "lucide-react";
import { TiltCard } from "@/components/react-bits/tilt-card";
import { Magnetic } from "@/components/react-bits/magnetic";
import { SplitText } from "@/components/react-bits/split-text";
import type { Charity } from "@/types/database";

const stats = [
  { label: "Raised for Charity", value: 2400000, prefix: "$", icon: Heart },
  { label: "Golf Events Hosted", value: 850, icon: Trophy },
  { label: "Active Members", value: 12000, icon: Users },
  { label: "Charities Supported", value: 145, icon: Target },
];

const howItWorks = [
  { step: "1", title: "Subscribe", desc: "Choose a monthly or yearly plan that fits your lifestyle.", icon: "⭐" },
  { step: "2", title: "Enter Scores", desc: "Submit your last 5 Stableford scores (1–45 range).", icon: "📊" },
  { step: "3", title: "Monthly Draw", desc: "Your scores are matched against 5 winning numbers each month.", icon: "🎲" },
  { step: "4", title: "Win & Give", desc: "Winners receive prizes. A portion goes to your chosen charity.", icon: "🏆" },
];

const drawTiers = [
  { match: "5 Numbers", pool: "40%", label: "Jackpot — rolls over if unclaimed", icon: Trophy },
  { match: "4 Numbers", pool: "35%", label: "Major Prize", icon: Gift },
  { match: "3 Numbers", pool: "25%", label: "Minor Prize", icon: TrendingUp },
];

export default function HomePage() {
  const [featured, setFeatured] = useState<Charity | null>(null);

  useEffect(() => {
    const sb = getSupabase();
    if (!sb) return;
    sb.from("charities").select("*").eq("is_active", true).order("total_raised", { ascending: false }).limit(1)
      .then(({ data }) => { if (data?.[0]) setFeatured(data[0]); });
  }, []);

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden py-24 sm:py-32">
        <div className="absolute inset-0 bg-gradient-to-b from-golf-green/5 to-transparent" />
        <div className="container relative text-center">
          <FadeIn>
            <span className="inline-block rounded-full bg-primary/10 px-4 py-1.5 text-sm font-medium text-primary mb-6">
              Where Golf Meets Giving
            </span>
          </FadeIn>
          <FadeIn delay={0.1}>
            <h1 className="text-4xl font-bold tracking-tight sm:text-6xl lg:text-7xl">
              <SplitText text="Play Golf." className="inline" />{" "}
              <span className="text-golf-green"><SplitText text="Change Lives." className="inline" delay={0.3} /></span>
            </h1>
          </FadeIn>
          <FadeIn delay={0.2}>
            <p className="mx-auto mt-6 max-w-2xl text-lg text-muted-foreground">
              Subscribe, enter your scores, compete in monthly draws, and support charities that matter — all in one platform.
            </p>
          </FadeIn>
          <FadeIn delay={0.3}>
            <div className="mt-10 flex items-center justify-center gap-4">
              <Link href="/register">
                <Magnetic>
                  <ShimmerButton className="px-8 py-4 text-base">Start Your Impact</ShimmerButton>
                </Magnetic>
              </Link>
              <Button variant="outline" size="lg" asChild>
                <Link href="/charities">Explore Charities</Link>
              </Button>
            </div>
          </FadeIn>
        </div>
      </section>

      {/* Stats */}
      <section className="border-y bg-muted/30 py-16">
        <div className="container grid grid-cols-2 md:grid-cols-4 gap-8">
          {stats.map((stat, i) => (
            <FadeIn key={stat.label} delay={i * 0.1} className="text-center">
              <stat.icon className="h-8 w-8 mx-auto mb-3 text-golf-green" />
              <p className="text-3xl font-bold">
                <NumberTicker value={stat.value} prefix={stat.prefix} />
              </p>
              <p className="text-sm text-muted-foreground mt-1">{stat.label}</p>
            </FadeIn>
          ))}
        </div>
      </section>

      {/* How It Works */}
      <section className="py-24">
        <div className="container">
          <SectionHeader title="How It Works" subtitle="Four simple steps to combine your love of golf with meaningful charitable impact." />
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {howItWorks.map((f, i) => (
              <FadeIn key={f.title} delay={i * 0.1}>
                <div className="rounded-lg border bg-card p-6 text-center hover:shadow-md transition-shadow">
                  <span className="text-4xl">{f.icon}</span>
                  <Badge variant="secondary" className="mt-3">{f.step}</Badge>
                  <h3 className="mt-3 font-semibold">{f.title}</h3>
                  <p className="mt-2 text-sm text-muted-foreground">{f.desc}</p>
                </div>
              </FadeIn>
            ))}
          </div>
        </div>
      </section>

      {/* Draw Mechanics */}
      <section className="py-24 bg-muted/30">
        <div className="container">
          <SectionHeader title="Monthly Prize Draw" subtitle="Every month, 5 winning numbers are drawn. Match them with your scores to win." />
          <div className="grid md:grid-cols-3 gap-6 max-w-3xl mx-auto">
            {drawTiers.map((t, i) => (
              <FadeIn key={t.match} delay={i * 0.1}>
                <TiltCard>
                  <MagicCard className="p-6 text-center">
                  <t.icon className="h-8 w-8 mx-auto text-primary" />
                  <h3 className="font-bold text-lg mt-3">{t.match}</h3>
                  <p className="text-2xl font-bold text-primary mt-1">{t.pool}</p>
                  <p className="text-xs text-muted-foreground mt-1">of prize pool</p>
                  <p className="text-sm text-muted-foreground mt-2">{t.label}</p>
                  </MagicCard>
                </TiltCard>
              </FadeIn>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Charity */}
      {featured && (
        <section className="py-24">
          <div className="container max-w-3xl">
            <SectionHeader title="Featured Charity" subtitle="This month's spotlight charity making a difference." />
            <FadeIn>
              <Card className="relative overflow-hidden">
                <BorderBeam size={200} duration={12} colorFrom="#ef4444" colorTo="#f59e0b" />
                <CardContent className="p-8 flex flex-col sm:flex-row items-center gap-6">
                  <div className="rounded-full bg-destructive/10 p-6 shrink-0">
                    <Heart className="h-10 w-10 text-destructive" />
                  </div>
                  <div className="text-center sm:text-left flex-1">
                    <h3 className="text-xl font-bold">{featured.name}</h3>
                    <p className="text-muted-foreground mt-1">{featured.description}</p>
                    <p className="text-lg font-bold text-primary mt-3">
                      $<NumberTicker value={featured.total_raised} /> raised
                    </p>
                  </div>
                  <Button asChild>
                    <Link href={`/charities/${featured.id}`}>Learn More</Link>
                  </Button>
                </CardContent>
              </Card>
            </FadeIn>
          </div>
        </section>
      )}

      {/* Pricing */}
      <section className="py-24 bg-muted/30">
        <div className="container">
          <SectionHeader title="Choose Your Plan" subtitle="Every subscription directly funds charitable golf events and community programs." />
          <div className="grid md:grid-cols-3 gap-6 max-w-5xl mx-auto items-start">
            {plans.map((plan, i) => (
              <FadeIn key={plan.id} delay={i * 0.1}>
                <PlanCard {...plan} />
              </FadeIn>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-24">
        <div className="container text-center">
          <FadeIn>
            <h2 className="text-3xl font-bold sm:text-4xl">Ready to Tee Up for Good?</h2>
            <p className="mt-4 text-lg text-muted-foreground max-w-xl mx-auto">
              Join thousands of golfers who are driving change one round at a time.
            </p>
            <div className="mt-8">
              <Link href="/register">
                <ShimmerButton className="px-10 py-4 text-base">Join GolfGives Today</ShimmerButton>
              </Link>
            </div>
          </FadeIn>
        </div>
      </section>
    </>
  );
}

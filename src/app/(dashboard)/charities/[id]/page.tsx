"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { FadeIn } from "@/components/magic-ui/fade-in";
import { MagicCard } from "@/components/magic-ui/magic-card";
import { NumberTicker } from "@/components/magic-ui/number-ticker";
import { BorderBeam } from "@/components/magic-ui/border-beam";
import { getSupabase } from "@/lib/supabase/client";
import { PageLoader } from "@/components/shared/spinner";
import { Heart, ExternalLink, ArrowLeft, Calendar, MapPin } from "lucide-react";
import type { Charity, Event } from "@/types/database";

export default function CharityProfilePage() {
  const { id } = useParams<{ id: string }>();
  const [charity, setCharity] = useState<Charity | null>(null);
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const sb = getSupabase();
    if (!sb || !id) { setLoading(false); return; }
    Promise.all([
      sb.from("charities").select("*").eq("id", id).single(),
      sb.from("events").select("*").eq("charity_id", id).order("date", { ascending: true }).limit(5),
    ]).then(([{ data: c }, { data: e }]) => {
      setCharity(c);
      setEvents(e ?? []);
      setLoading(false);
    });
  }, [id]);

  if (loading) return <PageLoader />;
  if (!charity) return <div className="container py-20 text-center text-muted-foreground">Charity not found.</div>;

  return (
    <div className="container py-16 max-w-3xl">
      <FadeIn>
        <Link href="/charities" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-6">
          <ArrowLeft className="h-4 w-4" />Back to Directory
        </Link>
      </FadeIn>

      <FadeIn delay={0.1}>
        <Card className="relative overflow-hidden">
          <BorderBeam size={200} duration={12} colorFrom="#ef4444" colorTo="#f59e0b" />
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="rounded-full bg-destructive/10 p-3"><Heart className="h-6 w-6 text-destructive" /></div>
              <div>
                <CardTitle className="text-2xl">{charity.name}</CardTitle>
                <Badge variant={charity.is_active ? "default" : "secondary"} className="mt-1">
                  {charity.is_active ? "Active" : "Inactive"}
                </Badge>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            {charity.description && <p className="text-muted-foreground">{charity.description}</p>}

            <div className="grid grid-cols-2 gap-4">
              <MagicCard className="p-4 text-center">
                <p className="text-xs text-muted-foreground">Total Raised</p>
                <p className="text-2xl font-bold text-primary">$<NumberTicker value={charity.total_raised} /></p>
              </MagicCard>
              <MagicCard className="p-4 text-center">
                <p className="text-xs text-muted-foreground">Upcoming Events</p>
                <p className="text-2xl font-bold"><NumberTicker value={events.length} /></p>
              </MagicCard>
            </div>

            {charity.website_url && (
              <a href={charity.website_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-sm text-primary hover:underline">
                <ExternalLink className="h-4 w-4" />Visit Website
              </a>
            )}

            <div className="flex gap-3">
              <Button asChild className="flex-1"><Link href={`/donate`}>Donate to {charity.name}</Link></Button>
              <Button variant="outline" asChild><Link href="/dashboard">Select as My Charity</Link></Button>
            </div>
          </CardContent>
        </Card>
      </FadeIn>

      {events.length > 0 && (
        <FadeIn delay={0.2}>
          <h3 className="text-lg font-semibold mt-8 mb-4">Upcoming Events</h3>
          <div className="space-y-3">
            {events.map((e) => (
              <Card key={e.id} className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">{e.title}</p>
                    <div className="flex items-center gap-4 text-xs text-muted-foreground mt-1">
                      <span className="flex items-center gap-1"><Calendar className="h-3 w-3" />{new Date(e.date).toLocaleDateString()}</span>
                      <span className="flex items-center gap-1"><MapPin className="h-3 w-3" />{e.location}</span>
                    </div>
                  </div>
                  <Badge variant="outline">{e.current_participants}/{e.max_participants}</Badge>
                </div>
              </Card>
            ))}
          </div>
        </FadeIn>
      )}
    </div>
  );
}

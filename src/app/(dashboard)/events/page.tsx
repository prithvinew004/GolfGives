"use client";

import { useEffect, useState } from "react";
import { SectionHeader } from "@/components/shared/section-header";
import { EventCard } from "@/components/shared/event-card";
import { FadeIn } from "@/components/magic-ui/fade-in";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Spinner } from "@/components/shared/spinner";
import { getSupabase } from "@/lib/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import type { Event } from "@/types/database";

export default function EventsPage() {
  const { user } = useAuth();
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const sb = getSupabase();
    if (!sb) { setLoading(false); return; }
    sb.from("events").select("*").order("date", { ascending: true })
      .then(({ data }) => { setEvents(data ?? []); setLoading(false); });
  }, []);

  const handleRegister = async (eventId: string) => {
    if (!user) { window.location.href = "/register"; return; }
    const sb = getSupabase();
    if (!sb) return;
    const { error } = await sb.from("event_registrations").insert({ user_id: user.id, event_id: eventId } as any);
    if (error) {
      alert(error.message.includes("duplicate") ? "Already registered!" : error.message);
    } else {
      alert("Registered successfully!");
      // Refresh events
      const { data } = await sb.from("events").select("*").order("date", { ascending: true });
      setEvents(data ?? []);
    }
  };

  const upcoming = events.filter((e) => new Date(e.date) >= new Date());

  if (loading) return <div className="flex justify-center py-20"><Spinner className="h-10 w-10" /></div>;

  return (
    <div className="container py-16">
      <SectionHeader title="Charity Golf Events" subtitle="Register for upcoming events and make an impact with every round." />

      <Tabs defaultValue="upcoming" className="mt-8">
        <TabsList className="mx-auto flex w-fit">
          <TabsTrigger value="upcoming">Upcoming</TabsTrigger>
          <TabsTrigger value="all">All Events</TabsTrigger>
        </TabsList>
        <TabsContent value="upcoming">
          {upcoming.length === 0 ? (
            <p className="text-center text-muted-foreground py-20">No upcoming events.</p>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6 mt-6">
              {upcoming.map((event, i) => (
                <FadeIn key={event.id} delay={i * 0.1}>
                  <EventCard event={event} onRegister={handleRegister} />
                </FadeIn>
              ))}
            </div>
          )}
        </TabsContent>
        <TabsContent value="all">
          {events.length === 0 ? (
            <p className="text-center text-muted-foreground py-20">No events found.</p>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6 mt-6">
              {events.map((event, i) => (
                <FadeIn key={event.id} delay={i * 0.1}>
                  <EventCard event={event} onRegister={handleRegister} />
                </FadeIn>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}

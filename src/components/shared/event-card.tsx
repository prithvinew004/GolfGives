"use client";

import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { BorderBeam } from "@/components/magic-ui/border-beam";
import { Calendar, MapPin, Users } from "lucide-react";
import type { Event } from "@/types/database";

interface EventCardProps {
  event: Event;
  onRegister?: (eventId: string) => void;
}

export function EventCard({ event, onRegister }: EventCardProps) {
  const spotsLeft = event.max_participants - event.current_participants;
  const isFull = spotsLeft <= 0;

  return (
    <Card className="relative overflow-hidden group hover:shadow-lg transition-shadow">
      <div className="h-40 bg-gradient-to-br from-golf-green to-golf-light flex items-center justify-center">
        <span className="text-5xl">⛳</span>
      </div>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg">{event.title}</CardTitle>
          <Badge variant={isFull ? "destructive" : "default"}>
            {isFull ? "Full" : `${spotsLeft} spots`}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-2 text-sm text-muted-foreground">
        <div className="flex items-center gap-2"><Calendar className="h-4 w-4" />{new Date(event.date).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}</div>
        <div className="flex items-center gap-2"><MapPin className="h-4 w-4" />{event.location}</div>
        <div className="flex items-center gap-2"><Users className="h-4 w-4" />{event.current_participants}/{event.max_participants} registered</div>
      </CardContent>
      <CardFooter>
        <Button className="w-full" disabled={isFull} onClick={() => onRegister?.(event.id)}>
          {isFull ? "Join Waitlist" : "Register Now"}
        </Button>
      </CardFooter>
      <BorderBeam size={250} duration={12} />
    </Card>
  );
}

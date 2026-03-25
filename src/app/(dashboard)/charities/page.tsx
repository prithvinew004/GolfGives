"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { SectionHeader } from "@/components/shared/section-header";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { FadeIn } from "@/components/magic-ui/fade-in";
import { NumberTicker } from "@/components/magic-ui/number-ticker";
import { MagicCard } from "@/components/magic-ui/magic-card";
import { getSupabase } from "@/lib/supabase/client";
import { Spinner } from "@/components/shared/spinner";
import { Heart, Search, ExternalLink } from "lucide-react";
import type { Charity } from "@/types/database";

export default function CharitiesPage() {
  const [charities, setCharities] = useState<Charity[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  useEffect(() => {
    const sb = getSupabase();
    if (!sb) { setLoading(false); return; }
    sb.from("charities").select("*").eq("is_active", true).order("total_raised", { ascending: false })
      .then(({ data }) => { setCharities(data ?? []); setLoading(false); });
  }, []);

  const filtered = charities.filter((c) =>
    c.name.toLowerCase().includes(search.toLowerCase()) ||
    c.description?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="container py-16">
      <SectionHeader title="Charity Directory" subtitle="Explore the charities making a difference through our platform." />

      <div className="max-w-md mx-auto mb-10 relative">
        <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
        <Input placeholder="Search charities..." className="pl-10" value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>

      {loading ? (
        <div className="flex justify-center py-20"><Spinner className="h-10 w-10" /></div>
      ) : filtered.length === 0 ? (
        <p className="text-center text-muted-foreground py-20">No charities found.</p>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((c, i) => (
            <FadeIn key={c.id} delay={i * 0.05}>
              <Link href={`/charities/${c.id}`}>
                <MagicCard className="p-6 h-full hover:shadow-md transition-shadow cursor-pointer">
                  <div className="flex items-start justify-between">
                    <div className="rounded-full bg-destructive/10 p-3">
                      <Heart className="h-5 w-5 text-destructive" />
                    </div>
                    {c.website_url && (
                      <ExternalLink className="h-4 w-4 text-muted-foreground" />
                    )}
                  </div>
                  <h3 className="font-semibold mt-4">{c.name}</h3>
                  <p className="text-sm text-muted-foreground mt-1 line-clamp-2">{c.description}</p>
                  <div className="mt-4 pt-4 border-t flex items-center justify-between">
                    <div>
                      <p className="text-xs text-muted-foreground">Total Raised</p>
                      <p className="text-lg font-bold text-primary">
                        $<NumberTicker value={c.total_raised} />
                      </p>
                    </div>
                    <Badge variant="default">Active</Badge>
                  </div>
                </MagicCard>
              </Link>
            </FadeIn>
          ))}
        </div>
      )}
    </div>
  );
}

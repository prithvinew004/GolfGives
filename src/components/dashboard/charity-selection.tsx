"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { BorderBeam } from "@/components/magic-ui/border-beam";
import { MagicCard } from "@/components/magic-ui/magic-card";
import { NumberTicker } from "@/components/magic-ui/number-ticker";
import { getSupabase } from "@/lib/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { Spinner } from "@/components/shared/spinner";
import { Heart, ExternalLink } from "lucide-react";
import type { Charity } from "@/types/database";

export function CharitySelection() {
  const { user } = useAuth();
  const [charities, setCharities] = useState<Charity[]>([]);
  const [selectedId, setSelectedId] = useState<string>("");
  const [donationPct, setDonationPct] = useState([10]);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const sb = getSupabase();
    if (!sb || !user) { setLoading(false); return; }
    Promise.all([
      sb.from("charities").select("*").eq("is_active", true).order("name"),
      sb.from("profiles").select("selected_charity_id, donation_percentage").eq("id", user.id).single(),
    ]).then(([{ data: c }, { data: p }]) => {
      setCharities(c ?? []);
      const profile = p as any;
      if (profile?.selected_charity_id) setSelectedId(profile.selected_charity_id);
      if (profile?.donation_percentage) setDonationPct([profile.donation_percentage]);
      setLoading(false);
    });
  }, [user]);

  const selected = charities.find((c) => c.id === selectedId);

  useEffect(() => { setSaved(false); }, [selectedId, donationPct]);

  const handleSave = async () => {
    if (!user || !selectedId) return;
    setSaving(true);
    const sb = getSupabase();
    if (sb) {
      await (sb.from("profiles") as any).update({
        selected_charity_id: selectedId,
        donation_percentage: donationPct[0],
      }).eq("id", user.id);
    }
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  if (loading) return <Card className="flex items-center justify-center min-h-[200px]"><Spinner /></Card>;

  return (
    <div className="space-y-4">
      <Card className="relative overflow-hidden">
        <BorderBeam size={150} duration={12} colorFrom="#e74c3c" colorTo="#f39c12" />
        <CardHeader className="flex flex-row items-center gap-2 pb-4">
          <Heart className="h-5 w-5 text-destructive" />
          <CardTitle className="text-lg">Choose Your Charity</CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="space-y-2">
            <Label>Charity</Label>
            <Select value={selectedId} onValueChange={setSelectedId}>
              <SelectTrigger><SelectValue placeholder="Select a charity..." /></SelectTrigger>
              <SelectContent>
                {charities.map((c) => (
                  <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label>Donation Percentage</Label>
              <span className="text-sm font-semibold text-primary">{donationPct[0]}%</span>
            </div>
            <Slider value={donationPct} onValueChange={setDonationPct} min={10} max={100} step={5} />
            <p className="text-xs text-muted-foreground">Minimum 10% of winnings donated to your selected charity</p>
          </div>
          {saved && <p className="text-sm text-primary">Preferences saved!</p>}
          <Button onClick={handleSave} disabled={!selectedId || saving} className="w-full">
            {saving ? "Saving..." : "Save Preferences"}
          </Button>
        </CardContent>
      </Card>

      {selected && (
        <MagicCard className="p-5">
          <div className="flex items-start justify-between">
            <div>
              <h3 className="font-semibold">{selected.name}</h3>
              <p className="text-sm text-muted-foreground mt-1">{selected.description}</p>
            </div>
            {selected.website_url && (
              <a href={selected.website_url} target="_blank" rel="noopener noreferrer">
                <ExternalLink className="h-4 w-4 text-muted-foreground hover:text-primary" />
              </a>
            )}
          </div>
          <div className="mt-3 pt-3 border-t">
            <p className="text-xs text-muted-foreground">Total Raised</p>
            <p className="text-lg font-bold text-primary">$<NumberTicker value={selected.total_raised} /></p>
          </div>
        </MagicCard>
      )}
    </div>
  );
}

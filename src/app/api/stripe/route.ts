import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import Stripe from "stripe";
import { sendNotification } from "@/lib/email/notifications";

const getStripe = () => {
  if (!process.env.STRIPE_SECRET_KEY) return null;
  return new Stripe(process.env.STRIPE_SECRET_KEY, { apiVersion: "2024-06-20" as any });
};

function getAuthClient(req: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  const token = req.headers.get("authorization")?.replace("Bearer ", "");
  if (!token) return null;
  return createClient(url, key, { global: { headers: { Authorization: `Bearer ${token}` } } });
}

const PLAN_PRICES: Record<string, { monthly: string; yearly: string }> = {
  birdie: {
    monthly: process.env.STRIPE_PRICE_BIRDIE_MONTHLY || "",
    yearly: process.env.STRIPE_PRICE_BIRDIE_YEARLY || "",
  },
  eagle: {
    monthly: process.env.STRIPE_PRICE_EAGLE_MONTHLY || "",
    yearly: process.env.STRIPE_PRICE_EAGLE_YEARLY || "",
  },
  albatross: {
    monthly: process.env.STRIPE_PRICE_ALBATROSS_MONTHLY || "",
    yearly: process.env.STRIPE_PRICE_ALBATROSS_YEARLY || "",
  },
};

// POST /api/stripe — create checkout session
export async function POST(req: NextRequest) {
  const auth = getAuthClient(req);
  if (!auth) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { data: { user } } = await auth.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let body: { plan?: string; yearly?: boolean };
  try { body = await req.json(); } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const { plan, yearly } = body;
  if (!plan || !PLAN_PRICES[plan]) {
    return NextResponse.json({ error: "Invalid plan" }, { status: 400 });
  }

  const priceId = yearly ? PLAN_PRICES[plan].yearly : PLAN_PRICES[plan].monthly;

  // If no Stripe price IDs configured, fall back to direct DB subscription
  if (!priceId || !process.env.STRIPE_SECRET_KEY) {
    // Fallback: create subscription record directly (dev mode)
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (url && key) {
      const service = createClient(url, key);
      const periodEnd = new Date();
      periodEnd.setMonth(periodEnd.getMonth() + (yearly ? 12 : 1));
      await service.from("subscriptions").upsert({
        user_id: user.id,
        plan,
        status: "active",
        current_period_end: periodEnd.toISOString(),
      }, { onConflict: "user_id" });
      await sendNotification("subscription_created", { email: user.email, plan });
    }
    return NextResponse.json({ fallback: true, message: "Subscription created (dev mode — no Stripe keys configured)" });
  }

  try {
    const stripe = getStripe();
    if (!stripe) throw new Error("Stripe not configured");
    const session = await stripe.checkout.sessions.create({
      customer_email: user.email!,
      mode: "subscription",
      line_items: [{ price: priceId, quantity: 1 }],
      success_url: `${req.nextUrl.origin}/dashboard?subscription=success`,
      cancel_url: `${req.nextUrl.origin}/subscriptions?cancelled=true`,
      metadata: { user_id: user.id, plan },
    });

    return NextResponse.json({ url: session.url });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

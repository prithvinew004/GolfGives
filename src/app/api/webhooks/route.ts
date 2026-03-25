import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import Stripe from "stripe";
import { sendNotification } from "@/lib/email/notifications";

const getStripe = () => {
  if (!process.env.STRIPE_SECRET_KEY) return null;
  return new Stripe(process.env.STRIPE_SECRET_KEY, { apiVersion: "2024-06-20" as any });
};

function getServiceClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key);
}

export async function POST(req: NextRequest) {
  const body = await req.text();
  const sig = req.headers.get("stripe-signature");

  const stripe = getStripe();
  if (!process.env.STRIPE_WEBHOOK_SECRET || !sig || !stripe) {
    console.log("Webhook received (no signature verification):", body.substring(0, 100));
    return NextResponse.json({ received: true });
  }

  let event: Stripe.Event;
  try {
    event = stripe!.webhooks.constructEvent(body, sig, process.env.STRIPE_WEBHOOK_SECRET);
  } catch (err: any) {
    return NextResponse.json({ error: `Webhook Error: ${err.message}` }, { status: 400 });
  }

  const service = getServiceClient();
  if (!service) return NextResponse.json({ error: "Server error" }, { status: 500 });

  switch (event.type) {
    case "checkout.session.completed": {
      const session = event.data.object as Stripe.Checkout.Session;
      const userId = session.metadata?.user_id;
      const plan = session.metadata?.plan;
      if (userId && plan) {
        const sub = await stripe.subscriptions.retrieve(session.subscription as string) as any;
        await service.from("subscriptions").upsert({
          user_id: userId,
          plan,
          status: "active",
          current_period_end: new Date(sub.current_period_end * 1000).toISOString(),
        }, { onConflict: "user_id" });
        await sendNotification("subscription_created", { email: session.customer_email, plan });
      }
      break;
    }
    case "customer.subscription.updated": {
      const sub = event.data.object as any;
      const userId = sub.metadata?.user_id;
      if (userId) {
        const status = sub.status === "active" ? "active" : sub.status === "past_due" ? "past_due" : "cancelled";
        await service.from("subscriptions").update({
          status,
          current_period_end: new Date(sub.current_period_end * 1000).toISOString(),
        }).eq("user_id", userId);
      }
      break;
    }
    case "customer.subscription.deleted": {
      const sub = event.data.object as any;
      const userId = sub.metadata?.user_id;
      if (userId) {
        await service.from("subscriptions").update({ status: "cancelled" }).eq("user_id", userId);
      }
      break;
    }
  }

  return NextResponse.json({ received: true });
}

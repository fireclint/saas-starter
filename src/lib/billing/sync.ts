import "server-only";
import type Stripe from "stripe";
import { paidPlan, plans, type PlanKey } from "@/config/site";
import { createAdminClient } from "@/lib/supabase/admin";
import { sendToGa4, sendToMeta, sendToPostHog } from "@/lib/tracking/server";
import { logServerEvent } from "@/lib/tracking/server-log";
import type { EventParams, Outcome, SaleEvent } from "@/lib/tracking/events";
import { fromStripeAmount } from "./prices";
import { getStripe, idOf } from "./stripe";

/** Postgres's code for "that person no longer exists". */
const MISSING_USER = "23503";

/**
 * Copies one subscription from Stripe into our database. We always ask Stripe
 * for the latest version, so it does not matter if messages arrive late, twice,
 * or in the wrong order.
 */
export async function syncSubscription(subscriptionId: string): Promise<void> {
  const subscription = await getStripe().subscriptions.retrieve(subscriptionId);
  const userId = await findUserId(subscription);
  const item = subscription.items.data[0];
  if (!userId || !item) {
    console.warn(`[billing] ${subscriptionId} does not belong to anyone here. Skipped.`);
    return;
  }

  const { error } = await createAdminClient()
    .from("subscriptions")
    .upsert({
      id: subscription.id,
      user_id: userId,
      livemode: subscription.livemode,
      status: subscription.status,
      plan: planOf(item.price),
      billing_interval: item.price.recurring?.interval === "year" ? "year" : "month",
      price_id: item.price.id,
      current_period_end: toIso(item.current_period_end),
      cancel_at: toIso(
        subscription.cancel_at ??
          (subscription.cancel_at_period_end ? item.current_period_end : null),
      ),
      created_at: toIso(subscription.created) ?? undefined,
    });

  // They deleted their account. There is nothing left to update.
  if (error?.code === MISSING_USER) return;
  if (error) throw new Error(`Could not save subscription ${subscriptionId}: ${error.message}`);
}

async function findUserId(subscription: Stripe.Subscription): Promise<string | null> {
  const customerId = idOf(subscription.customer);
  if (!customerId) return null;
  const { data, error } = await createAdminClient()
    .from("billing_customers")
    .select("user_id")
    .eq("stripe_customer_id", customerId)
    .maybeSingle();
  if (error) throw new Error(`Could not look up customer ${customerId}: ${error.message}`);
  return data?.user_id ?? null;
}

/** `npm run stripe:setup` writes the plan on each price, so old prices keep working. */
function planOf(price: Stripe.Price): PlanKey {
  const plan = price.metadata?.plan;
  return plan && plan in plans ? (plan as PlanKey) : paidPlan;
}

function toIso(seconds: number | null | undefined): string | null {
  return seconds ? new Date(seconds * 1000).toISOString() : null;
}

/** What we tell GA4, Meta and PostHog about a sale. */
export function describeSale(session: Stripe.Checkout.Session): {
  name: SaleEvent;
  params: EventParams;
} {
  const currency = session.currency ?? "usd";
  const value = fromStripeAmount(session.amount_total ?? 0, currency);
  return {
    // A free trial starts at $0. Calling that a purchase would mislead your ads.
    name: value > 0 ? "purchase" : "start_trial",
    params: {
      value,
      currency: currency.toUpperCase(),
      plan: session.metadata?.plan,
      interval: session.metadata?.interval,
    },
  };
}

/**
 * Runs when someone finishes paying. Both Stripe's webhook and the thank-you
 * page call it, and whichever comes first does the work.
 */
export async function completeCheckout(session: Stripe.Checkout.Session): Promise<void> {
  const subscriptionId = idOf(session.subscription);
  if (session.mode !== "subscription" || !subscriptionId) return;
  await syncSubscription(subscriptionId);
  await reportSale(session);
}

async function reportSale(session: Stripe.Checkout.Session): Promise<void> {
  const db = createAdminClient();

  // Claim the sale. Only one caller gets the row back, so it is reported once.
  const { data: visit } = await db
    .from("checkout_tracking")
    .update({ reported_at: new Date().toISOString() })
    .eq("session_id", session.id)
    .is("reported_at", null)
    .select()
    .maybeSingle();
  if (!visit) return; // No consent, or already reported.

  const { name, params } = describeSale(session);
  const skipped: Outcome = "no consent";
  const [ga4, meta, postHog] = await Promise.all([
    visit.allow_analytics
      ? sendToGa4({
          name,
          id: session.id,
          params,
          clientId: visit.ga_client_id,
          sessionId: visit.ga_session_id,
          allowAds: visit.allow_marketing,
        })
      : skipped,
    visit.allow_marketing
      ? sendToMeta({
          name,
          id: session.id,
          url: visit.source_url,
          params,
          person: {
            id: visit.user_id,
            email: session.customer_details?.email,
            ip: visit.ip_address,
            userAgent: visit.user_agent,
            fbp: visit.fbp,
            fbc: visit.fbc,
          },
        })
      : skipped,
    visit.allow_analytics ? sendToPostHog({ name, userId: visit.user_id, params }) : skipped,
  ]);

  logServerEvent({
    id: session.id,
    name,
    at: Date.now(),
    from: "server",
    params,
    deliveries: [
      { to: "GA4", outcome: ga4 },
      { to: "Meta", outcome: meta },
      { to: "PostHog", outcome: postHog },
    ],
  });

  // The sale is reported, so the personal details have done their job.
  await db
    .from("checkout_tracking")
    .update({
      ga_client_id: null,
      ga_session_id: null,
      fbp: null,
      fbc: null,
      ip_address: null,
      user_agent: null,
      source_url: null,
    })
    .eq("session_id", session.id);
}

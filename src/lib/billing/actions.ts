"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { anyTracking } from "@/config/services";
import { billing, paidPlan, type BillingInterval } from "@/config/site";
import { getUser, requireUser } from "@/lib/auth";
import { serverServices } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/admin";
import { getRequestConsent, getVisitorDetails } from "@/lib/tracking/request";
import { siteUrl } from "@/lib/url";
import { getCustomerId } from "./customer";
import { PORTAL_MARK, lookupKey } from "./prices";
import { getStripe } from "./stripe";
import { getSubscription, hadSubscription } from "./subscription";

/** Where to send the person next, or what went wrong. */
export type BillingResult = { url: string } | { error: string };

const Interval = z.enum(["month", "year"]);

/** Creates a Stripe payment page. The price comes from our settings, never from the browser. */
export async function startCheckout(chosen: BillingInterval): Promise<BillingResult> {
  const interval = Interval.safeParse(chosen);
  if (!interval.success) return { error: "Pick monthly or yearly and try again." };

  const user = await getUser();
  if (!user) redirect("/signup?next=/pricing");
  if (!serverServices.stripe || !serverServices.database) {
    return { error: "Payments aren't switched on yet." };
  }
  // Already paying? Let them manage that instead of paying twice.
  if (await getSubscription()) redirect("/dashboard/settings");

  try {
    const stripe = getStripe();
    const prices = await stripe.prices.list({
      lookup_keys: [lookupKey(paidPlan, interval.data)],
      active: true,
      limit: 1,
    });
    const price = prices.data[0];
    if (!price) {
      console.error("[billing] No price found in Stripe. Run `npm run stripe:setup`.");
      return { error: "This plan isn't ready to buy yet. Please try again later." };
    }

    // One free trial each. Otherwise people could cancel and start over forever.
    const getsTrial = billing.trialDays > 0 && !(await hadSubscription());

    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      customer: await getCustomerId(user),
      client_reference_id: user.id,
      line_items: [{ price: price.id, quantity: 1 }],
      allow_promotion_codes: true,
      automatic_tax: { enabled: billing.automaticTax },
      ...(billing.automaticTax && { customer_update: { address: "auto" as const } }),
      subscription_data: {
        metadata: { user_id: user.id },
        ...(getsTrial && { trial_period_days: billing.trialDays }),
      },
      metadata: { plan: paidPlan, interval: interval.data },
      success_url: `${siteUrl()}/checkout/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${siteUrl()}/pricing`,
    });
    if (!session.url) throw new Error("Stripe did not return a payment page.");

    await rememberVisit(session.id, user.id);
    return { url: session.url };
  } catch (error) {
    console.error("[billing] Could not start checkout:", error);
    return { error: "We couldn't open the payment page. Please try again in a minute." };
  }
}

/** Creates a link to Stripe's page for cards, invoices, switching plans and cancelling. */
export async function openBillingPortal(): Promise<BillingResult> {
  const user = await requireUser();
  if (!serverServices.stripe || !serverServices.database) {
    return { error: "Payments aren't switched on yet." };
  }

  try {
    const stripe = getStripe();
    const configurations = await stripe.billingPortal.configurations.list({
      active: true,
      limit: 100,
    });
    const ours = configurations.data.find((config) => config.metadata?.app === PORTAL_MARK);
    const session = await stripe.billingPortal.sessions.create({
      customer: await getCustomerId(user),
      return_url: `${siteUrl()}/dashboard/settings`,
      ...(ours && { configuration: ours.id }),
    });
    return { url: session.url };
  } catch (error) {
    console.error("[billing] Could not open the billing portal:", error);
    return { error: "We couldn't open your billing page. Please try again in a minute." };
  }
}

/** Saves what we need to report the sale later, and only if the visitor agreed. */
async function rememberVisit(sessionId: string, userId: string): Promise<void> {
  const consent = await getRequestConsent();
  const isDev = process.env.NODE_ENV === "development";
  if (!consent.analytics && !consent.marketing) return;
  if (!anyTracking && !isDev) return;

  const visitor = await getVisitorDetails();
  const { error } = await createAdminClient()
    .from("checkout_tracking")
    .insert({
      session_id: sessionId,
      user_id: userId,
      allow_analytics: consent.analytics,
      allow_marketing: consent.marketing,
      ga_client_id: consent.analytics ? visitor.gaClientId : null,
      ga_session_id: consent.analytics ? visitor.gaSessionId : null,
      fbp: consent.marketing ? visitor.fbp : null,
      fbc: consent.marketing ? visitor.fbc : null,
      ip_address: consent.marketing ? visitor.ip : null,
      user_agent: consent.marketing ? visitor.userAgent : null,
      source_url: consent.marketing ? `${siteUrl()}/pricing` : null,
    });
  // Losing one tracking row is better than losing a sale.
  if (error) console.error("[tracking] Could not save the visit:", error.message);
}

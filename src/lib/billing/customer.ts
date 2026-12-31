import "server-only";
import Stripe from "stripe";
import type { CurrentUser } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { getStripe, isLiveMode } from "./stripe";

/**
 * Stripe keeps a "customer" for everyone who pays. We save which one belongs to
 * whom, once for test mode and once for live mode, because Stripe never mixes them.
 */

/** Finds this person's Stripe customer, or creates one the first time. */
export async function getCustomerId(user: CurrentUser): Promise<string> {
  const previous = await savedCustomerId(user.id);
  if (previous && (await stillExists(previous))) return previous;

  // The key means two clicks at once still create only one customer.
  const customer = await getStripe().customers.create(
    { email: user.email, metadata: { user_id: user.id } },
    { idempotencyKey: `customer_${user.id}_${previous ?? "first"}` },
  );
  const { error } = await createAdminClient()
    .from("billing_customers")
    .upsert({ user_id: user.id, livemode: isLiveMode, stripe_customer_id: customer.id });
  if (error) throw new Error(`Could not save customer ${customer.id}: ${error.message}`);
  return customer.id;
}

/** Stops every subscription this person has, right away. */
export async function cancelSubscriptions(userId: string): Promise<void> {
  const customer = await savedCustomerId(userId);
  if (!customer || !(await stillExists(customer))) return;
  const stripe = getStripe();
  const subscriptions = await stripe.subscriptions.list({ customer, limit: 100 });
  for (const { id } of subscriptions.data) await stripe.subscriptions.cancel(id);
}

async function savedCustomerId(userId: string): Promise<string | null> {
  const { data, error } = await createAdminClient()
    .from("billing_customers")
    .select("stripe_customer_id")
    .eq("user_id", userId)
    .eq("livemode", isLiveMode)
    .maybeSingle();
  if (error) throw new Error(`Could not look up a customer: ${error.message}`);
  return data?.stripe_customer_id ?? null;
}

/** False if the customer was deleted in the Stripe dashboard, or you switched Stripe accounts. */
async function stillExists(customerId: string): Promise<boolean> {
  try {
    return !(await getStripe().customers.retrieve(customerId)).deleted;
  } catch (error) {
    if (error instanceof Stripe.errors.StripeError && error.code === "resource_missing")
      return false;
    throw error;
  }
}

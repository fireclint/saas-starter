import "server-only";
import { cache } from "react";
import { plans, type PlanKey } from "@/config/site";
import { services } from "@/config/services";
import { getUser, requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { isLiveMode } from "./stripe";

/**
 * Statuses that keep the paid plan. "past_due" is included because Stripe is
 * still retrying the card. People see a warning, but keep access meanwhile.
 */
const PAID_STATUSES = ["active", "trialing", "past_due"];

/** The current person's paid subscription, or null. */
export const getSubscription = cache(async () => {
  if (!services.supabase) return null;
  const user = await getUser();
  if (!user) return null;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("subscriptions")
    .select("id, status, plan, billing_interval, current_period_end, cancel_at")
    .eq("user_id", user.id)
    // A test card must never unlock the paid plan on your live site.
    .eq("livemode", isLiveMode)
    .in("status", PAID_STATUSES)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) throw new Error(`Could not load the subscription: ${error.message}`);
  return data;
});

/** True once they've had the paid plan or a free trial, even if it ended. */
export async function hadSubscription(): Promise<boolean> {
  const user = await requireUser();
  const supabase = await createClient();
  const { count, error } = await supabase
    .from("subscriptions")
    .select("id", { count: "exact", head: true })
    .eq("user_id", user.id)
    .eq("livemode", isLiveMode);
  if (error) throw new Error(`Could not look for an earlier plan: ${error.message}`);
  return (count ?? 0) > 0;
}

/** The current person's plan. Use this to decide what they may do. */
export async function getPlan(): Promise<PlanKey> {
  const subscription = await getSubscription();
  return subscription && subscription.plan in plans ? (subscription.plan as PlanKey) : "free";
}

import "server-only";
import Stripe from "stripe";
import { secrets } from "@/lib/env";
import { stripeMode } from "./mode";

/** True when real cards get charged. */
export const isLiveMode = stripeMode(secrets.stripeSecretKey) === "live";

let client: Stripe | null = null;

export function getStripe(): Stripe {
  if (!secrets.stripeSecretKey) {
    throw new Error("Stripe is off. Add STRIPE_SECRET_KEY to .env.local to turn it on.");
  }
  client ??= new Stripe(secrets.stripeSecretKey, { maxNetworkRetries: 2 });
  return client;
}

/** Stripe sends either an id or the whole object. This always gives you the id. */
export function idOf(value: string | { id: string } | null | undefined): string | null {
  if (!value) return null;
  return typeof value === "string" ? value : value.id;
}

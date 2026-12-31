import { billing, type BillingInterval, type PlanKey } from "@/config/site";

/**
 * The name we give each price in Stripe. The app finds prices by name, so there
 * are no price ids to copy around, and test and live mode work the same.
 */
export function lookupKey(plan: PlanKey, interval: BillingInterval): string {
  return `saas_${plan}_${interval}`;
}

/** Marks the billing portal settings that `npm run stripe:setup` creates. */
export const PORTAL_MARK = "saas-starter";

/** Currencies Stripe counts in whole units. For the rest, $19 is sent as 1900. */
const NO_CENTS = new Set(
  "BIF CLP DJF GNF JPY KMF KRW MGA PYG RWF UGX VND VUV XAF XOF XPF".split(" "),
);

function unitsPerWhole(currency: string): number {
  return NO_CENTS.has(currency.toUpperCase()) ? 1 : 100;
}

export function toStripeAmount(amount: number, currency = billing.currency): number {
  return Math.round(amount * unitsPerWhole(currency));
}

export function fromStripeAmount(amount: number, currency = billing.currency): number {
  return amount / unitsPerWhole(currency);
}

/** 19 becomes "$19", 19.5 becomes "$19.50". */
export function formatPrice(amount: number, currency = billing.currency): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
  }).format(amount);
}

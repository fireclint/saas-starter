/**
 * Every event we track. Each one goes to GA4, Meta and PostHog, under the name
 * each of them expects. To add one, add a line here and call track("your_event").
 */
export type EventName = "sign_up" | "begin_checkout" | "start_trial" | "purchase";

/** Meta only optimizes ads for its own event names. */
export const metaEventNames: Record<EventName, string> = {
  sign_up: "CompleteRegistration",
  begin_checkout: "InitiateCheckout",
  start_trial: "StartTrial",
  purchase: "Purchase",
};

/**
 * Events the browser may ask our server to pass on to Meta. Sales are left out
 * on purpose: only Stripe can tell us about those, so nobody can fake one.
 */
export const browserEvents = ["sign_up", "begin_checkout"] as const satisfies EventName[];
export type BrowserEvent = (typeof browserEvents)[number];
export type SaleEvent = "purchase" | "start_trial";

export type EventParams = {
  value?: number;
  currency?: string;
  plan?: string;
  interval?: string;
};

/** GA4 wants the plan listed as an item, like a product in a cart. */
export function ga4Params({ value, currency, plan, interval }: EventParams) {
  if (value === undefined) return {};
  return {
    value,
    currency,
    items: [{ item_id: plan, item_name: plan, item_variant: interval, price: value, quantity: 1 }],
  };
}

export function metaParams({ value, currency, plan }: EventParams) {
  return { value, currency, content_name: plan };
}

export type Outcome = "sent" | "off" | "no consent" | "failed";
export type Delivery = { to: string; outcome: Outcome };

/** One line in the developer panel. */
export type LoggedEvent = {
  id: string;
  name: string;
  at: number;
  from: "browser" | "server";
  params: EventParams;
  deliveries: Delivery[];
};

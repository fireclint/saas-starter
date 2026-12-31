import type Stripe from "stripe";

/** What Stripe should tell us about. The handler is src/app/api/stripe/webhook/route.ts. */
export const webhookEvents = [
  "checkout.session.completed",
  "checkout.session.expired",
  "customer.subscription.created",
  "customer.subscription.updated",
  "customer.subscription.deleted",
  "customer.subscription.paused",
  "customer.subscription.resumed",
  "invoice.payment_failed",
] as const satisfies Stripe.WebhookEndpointCreateParams.EnabledEvent[];

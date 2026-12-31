import type Stripe from "stripe";
import { paidPlan, plans } from "@/config/site";
import { completeCheckout, syncSubscription } from "@/lib/billing/sync";
import { getStripe, idOf } from "@/lib/billing/stripe";
import { sendEmail } from "@/lib/email/send";
import { paidEmail, paymentFailedEmail } from "@/lib/email/templates";
import { secrets, serverServices } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Stripe calls this when something happens: a payment, a renewal, a cancellation.
 * If we answer with an error, Stripe tries again for up to three days.
 */
export async function POST(request: Request) {
  if (!serverServices.stripe || !serverServices.database || !secrets.stripeWebhookSecret) {
    return Response.json({ error: "Stripe webhooks are not set up." }, { status: 503 });
  }

  // Prove the message is from Stripe. Without this, anyone could post
  // "this person paid" and get a free account.
  let event: Stripe.Event;
  try {
    event = getStripe().webhooks.constructEvent(
      await request.text(),
      request.headers.get("stripe-signature") ?? "",
      secrets.stripeWebhookSecret,
    );
  } catch {
    return Response.json({ error: "Invalid signature." }, { status: 400 });
  }

  const db = createAdminClient();
  const seen = await db.from("stripe_events").select("id").eq("id", event.id).maybeSingle();
  if (seen.data) return Response.json({ received: true, duplicate: true });

  try {
    await handle(event);
  } catch (error) {
    console.error(`[billing] ${event.type} (${event.id}) failed:`, error);
    return Response.json({ error: "Something went wrong. Please retry." }, { status: 500 });
  }

  await db.from("stripe_events").upsert({ id: event.id, type: event.type });
  return Response.json({ received: true });
}

async function handle(event: Stripe.Event): Promise<void> {
  switch (event.type) {
    case "checkout.session.completed": {
      const session = event.data.object;
      await completeCheckout(session);
      const email = session.customer_details?.email;
      if (session.mode === "subscription" && email) {
        await sendEmail({
          to: email,
          email: paidEmail(plans[paidPlan].name),
          key: `paid_${session.id}`,
        });
      }
      return;
    }

    case "checkout.session.expired":
      // They never paid, so forget the visit.
      await createAdminClient()
        .from("checkout_tracking")
        .delete()
        .eq("session_id", event.data.object.id);
      return;

    case "customer.subscription.created":
    case "customer.subscription.updated":
    case "customer.subscription.deleted":
    case "customer.subscription.paused":
    case "customer.subscription.resumed":
      await syncSubscription(event.data.object.id);
      return;

    case "invoice.payment_failed": {
      const invoice = event.data.object;
      const subscriptionId = idOf(invoice.parent?.subscription_details?.subscription);
      if (!subscriptionId) return;
      await syncSubscription(subscriptionId);
      // Only for renewals. During the first payment they are still on Stripe's page.
      if (invoice.billing_reason === "subscription_cycle" && invoice.customer_email) {
        await sendEmail({
          to: invoice.customer_email,
          email: paymentFailedEmail(),
          key: `payment_failed_${event.id}`,
        });
      }
      return;
    }
  }
}

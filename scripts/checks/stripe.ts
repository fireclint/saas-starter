import Stripe from "stripe";
import { billing, paidPlan, plans, type BillingInterval } from "@/config/site";
import { stripeMode } from "@/lib/billing/mode";
import { PORTAL_MARK, formatPrice, lookupKey, toStripeAmount } from "@/lib/billing/prices";
import { webhookEvents } from "@/lib/billing/webhook-events";
import { couldNotReach, note, ok, problem, type Line } from "../lib/report";
import { liveAddress, type Settings } from "../lib/settings";

export async function checkStripe(settings: Settings, live: boolean): Promise<Line[]> {
  const key = settings.STRIPE_SECRET_KEY;
  if (!key) return [];
  const mode = stripeMode(key);
  if (key.startsWith("pk_")) {
    return [
      problem(
        "STRIPE_SECRET_KEY holds the publishable key",
        "You need the secret key. It starts with sk_ or rk_.",
      ),
    ];
  }
  if (!mode)
    return [
      problem(
        "STRIPE_SECRET_KEY doesn't look like a Stripe key",
        "Copy it again from dashboard.stripe.com/apikeys.",
      ),
    ];
  if (mode === "live" && !live) {
    return [
      problem(
        "The Stripe key in .env.local is a live one, so testing would charge real cards",
        "Put your test key there. The live key goes in .env.live.",
      ),
    ];
  }

  const lines: Line[] = [];
  if (!settings.SUPABASE_SECRET_KEY) {
    lines.push(problem("Payments need Supabase to remember who paid", "Add SUPABASE_SECRET_KEY."));
  }

  const setUp = live ? "npm run stripe:setup:live" : "npm run stripe:setup";
  const stripe = new Stripe(key, { maxNetworkRetries: 1, timeout: 15_000 });
  try {
    lines.push(...(await checkPrices(stripe, setUp)));
    lines.push(
      ok(mode === "live" ? "Live mode: real cards get charged" : "Test mode: no real money moves"),
    );
    if (live && mode === "test") {
      lines.push(
        note(
          "Your live site can't take real payments yet",
          "That's step 7 in SETUP.md, when you're ready.",
        ),
      );
    }
    lines.push(...(await checkPortal(stripe, setUp)));
    lines.push(...(live ? await checkLiveWebhook(stripe, settings) : checkLocalWebhook(settings)));
  } catch (error) {
    if (error instanceof Stripe.errors.StripeAuthenticationError) {
      return [
        problem(
          "Stripe didn't accept your key",
          "Copy it again from dashboard.stripe.com/apikeys.",
        ),
      ];
    }
    if (error instanceof Stripe.errors.StripePermissionError) {
      return [problem("Your Stripe key is missing a permission", error.message)];
    }
    return [couldNotReach("Stripe", error)];
  }
  return lines;
}

async function checkPrices(stripe: Stripe, setUp: string): Promise<Line[]> {
  const intervals: BillingInterval[] = ["month", "year"];
  const { data } = await stripe.prices.list({
    lookup_keys: intervals.map((interval) => lookupKey(paidPlan, interval)),
    active: true,
  });
  if (data.length === 0) return [problem("Your plan isn't in Stripe yet", `Run \`${setUp}\`.`)];

  return intervals.map((interval) => {
    const expected = plans[paidPlan].prices?.[interval] ?? 0;
    const price = data.find((item) => item.lookup_key === lookupKey(paidPlan, interval));
    const matches =
      price?.unit_amount === toStripeAmount(expected) && price.currency === billing.currency;
    return matches
      ? ok(`${plans[paidPlan].name} is ${formatPrice(expected)} a ${interval}`)
      : problem(
          `Your site says ${formatPrice(expected)} a ${interval}, but Stripe charges something else`,
          `Run \`${setUp}\` to make them match.`,
        );
  });
}

async function checkPortal(stripe: Stripe, setUp: string): Promise<Line[]> {
  const { data } = await stripe.billingPortal.configurations.list({ active: true, limit: 100 });
  return data.some((configuration) => configuration.metadata?.app === PORTAL_MARK)
    ? [ok("Customers can manage their billing")]
    : [problem("The page where customers manage their billing isn't set up", `Run \`${setUp}\`.`)];
}

function checkLocalWebhook(settings: Settings): Line[] {
  return settings.STRIPE_WEBHOOK_SECRET?.startsWith("whsec_")
    ? [ok("Ready for Stripe's messages while `npm run stripe:listen` is open")]
    : [
        note(
          "Stripe can't tell your app about renewals and cancellations yet",
          "Run `npm run stripe:listen` and leave it open while you test.",
        ),
      ];
}

async function checkLiveWebhook(stripe: Stripe, settings: Settings): Promise<Line[]> {
  const fix = "Run `npm run stripe:setup:live`.";
  if (!settings.STRIPE_WEBHOOK_SECRET?.startsWith("whsec_")) {
    return [
      problem("STRIPE_WEBHOOK_SECRET is missing, so your app won't hear about payments", fix),
    ];
  }
  const address = liveAddress(settings);
  if (!address) return [];
  const { data } = await stripe.webhookEndpoints.list({ limit: 100 });
  const endpoint = data.find((item) => item.url === `${address}/api/stripe/webhook`);
  if (!endpoint) return [problem(`Stripe doesn't know about ${address} yet`, fix)];
  if (endpoint.status !== "enabled")
    return [problem("Stripe stopped sending messages to your site", fix)];
  const isComplete =
    endpoint.enabled_events.includes("*") ||
    webhookEvents.every((event) => endpoint.enabled_events.includes(event));
  return isComplete
    ? [ok("Stripe tells your live site about payments")]
    : [problem("Stripe isn't sending your site everything it needs", fix)];
}

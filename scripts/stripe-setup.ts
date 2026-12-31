/**
 * Creates your paid plan in Stripe from the prices in src/config/site.ts, and
 * the page where customers change their card or cancel. Run it again whenever
 * you change a price. It only touches what is different.
 *
 *   npm run stripe:setup        reads .env.local, for testing
 *   npm run stripe:setup:live   reads .env.live, and connects Stripe to your live site
 */
import { existsSync } from "node:fs";
import Stripe from "stripe";
import { billing, paidPlan, plans, site, siteName, type BillingInterval } from "@/config/site";
import { stripeMode } from "@/lib/billing/mode";
import { PORTAL_MARK, formatPrice, lookupKey, toStripeAmount } from "@/lib/billing/prices";
import { webhookEvents } from "@/lib/billing/webhook-events";
import { countPlaceholders } from "@/lib/placeholders";
import { liveAddress, readSettings, saveSetting, stop } from "./lib/settings";

const PRODUCT_ID = `saas_${paidPlan}`;

const forLiveSite = process.argv.includes("--live");
const file = forLiveSite ? ".env.live" : ".env.local";
const settings = readSettings(file);
const mode = stripeMode(settings.STRIPE_SECRET_KEY);
const plan = plans[paidPlan];

if (!mode) stop(`Add STRIPE_SECRET_KEY to ${file} first. It starts with sk_ or rk_.`);
if (mode === "live" && !forLiveSite) {
  stop(
    "The Stripe key in .env.local is a live one, so testing would charge real cards. Put your test key there. The live key goes in .env.live.",
  );
}
if (mode === "live" && countPlaceholders(site.name) > 0) {
  stop(
    "Your app still has a placeholder name, and customers would see it when they pay. Change it in src/config/site.ts first.",
  );
}

const stripe = new Stripe(settings.STRIPE_SECRET_KEY!, { maxNetworkRetries: 2 });

async function main() {
  console.log(
    `\nSetting up Stripe in ${mode === "live" ? "LIVE mode (real money)" : "test mode"}\n`,
  );

  await saveProduct();
  const month = await savePrice("month");
  const year = await savePrice("year");
  await savePortal([month.id, year.id]);
  // Last, because the old prices were in use until now. People who already pay keep theirs.
  for (const old of [month.replaces, year.replaces]) {
    if (old) await stripe.prices.update(old, { active: false });
  }
  if (forLiveSite) await connectLiveSite();

  console.log("\nStripe is ready.\n");
}

async function saveProduct() {
  const details = { name: `${siteName} ${plan.name}`, description: plan.description, active: true };
  const existing = await findProduct();
  if (!existing) {
    await stripe.products.create({ id: PRODUCT_ID, ...details, metadata: { plan: paidPlan } });
    console.log(`  Created the plan "${details.name}"`);
    return;
  }
  if (existing.name !== details.name) {
    console.log(`  Renamed the plan "${existing.name}" to "${details.name}"`);
  }
  await stripe.products.update(PRODUCT_ID, details);
}

async function findProduct(): Promise<Stripe.Product | null> {
  try {
    return await stripe.products.retrieve(PRODUCT_ID);
  } catch (error) {
    if (error instanceof Stripe.errors.StripeError && error.code === "resource_missing")
      return null;
    throw error;
  }
}

async function savePrice(interval: BillingInterval): Promise<{ id: string; replaces?: string }> {
  const amount = plan.prices?.[interval];
  if (!amount) stop(`The ${plan.name} plan has no price for a ${interval} in src/config/site.ts.`);
  const lookup_key = lookupKey(paidPlan, interval);
  const unit_amount = toStripeAmount(amount);
  const label = `${formatPrice(amount)} a ${interval}`;

  const { data } = await stripe.prices.list({ lookup_keys: [lookup_key], active: true, limit: 1 });
  const existing = data[0];
  if (existing?.unit_amount === unit_amount && existing.currency === billing.currency) {
    console.log(`  ${label} is already there`);
    return { id: existing.id };
  }

  // Stripe prices can't be edited, so a new price takes over the old one's name.
  const created = await stripe.prices.create({
    product: PRODUCT_ID,
    currency: billing.currency,
    unit_amount,
    recurring: { interval },
    lookup_key,
    transfer_lookup_key: true,
    metadata: { plan: paidPlan },
  });
  console.log(`  Created the price ${label}`);
  return { id: created.id, replaces: existing?.id };
}

/** The page where customers change their card, switch plans, get invoices or cancel. */
async function savePortal(prices: string[]) {
  const features = {
    customer_update: { enabled: true, allowed_updates: ["name", "email", "address", "tax_id"] },
    invoice_history: { enabled: true },
    payment_method_update: { enabled: true },
    subscription_cancel: { enabled: true, mode: "at_period_end" },
    subscription_update: {
      enabled: true,
      default_allowed_updates: ["price"],
      proration_behavior: "always_invoice",
      products: [{ product: PRODUCT_ID, prices }],
    },
  } satisfies Stripe.BillingPortal.ConfigurationCreateParams.Features;

  const { data } = await stripe.billingPortal.configurations.list({ active: true, limit: 100 });
  const existing = data.find((configuration) => configuration.metadata?.app === PORTAL_MARK);
  if (existing) await stripe.billingPortal.configurations.update(existing.id, { features });
  else
    await stripe.billingPortal.configurations.create({ features, metadata: { app: PORTAL_MARK } });
  console.log("  The billing page for customers is ready");
}

/** Tells Stripe where your live site is, and saves the secret that proves messages are real. */
async function connectLiveSite() {
  const address = liveAddress(settings);
  if (!address) {
    stop(
      "Your real address isn't in .env.live yet. Add it with npm run live:setup https://yourapp.com, then run this again.",
    );
  }
  const url = `${address}/api/stripe/webhook`;
  const enabled_events = [...webhookEvents];

  const { data } = await stripe.webhookEndpoints.list({ limit: 100 });
  const existing = data.find((endpoint) => endpoint.url === url);
  if (!existing) {
    const created = await stripe.webhookEndpoints.create({
      url,
      enabled_events,
      api_version: Stripe.API_VERSION,
      description: `${siteName}: keeps plans up to date`,
    });
    if (!created.secret) stop("Stripe didn't return a webhook secret. Please run this again.");
    saveSetting(".env.live", "STRIPE_WEBHOOK_SECRET", created.secret);
    console.log(`  Connected ${url}`);
    console.log("  Saved STRIPE_WEBHOOK_SECRET in .env.live. Vercel needs it too (see SETUP.md).");
    if (mode === "live") await disconnectSandbox(url);
    return;
  }

  await stripe.webhookEndpoints.update(existing.id, { enabled_events, disabled: false });
  console.log(`  ${url} is already connected`);
  // Stripe only hands out the secret once, so we can't look it up again here.
  console.log(
    "  If .env.live doesn't have its secret, copy it from Stripe > Webhooks > Signing secret",
  );
}

/**
 * While you were testing, your Stripe sandbox sent messages to your live site.
 * The site now only trusts live mode, so without this Stripe would email you
 * about failed deliveries.
 */
async function disconnectSandbox(url: string) {
  const testKey = existsSync(".env.local")
    ? readSettings(".env.local").STRIPE_SECRET_KEY
    : undefined;
  if (!testKey || stripeMode(testKey) !== "test") return;
  try {
    const sandbox = new Stripe(testKey);
    const { data } = await sandbox.webhookEndpoints.list({ limit: 100 });
    for (const endpoint of data) {
      if (endpoint.url === url) await sandbox.webhookEndpoints.del(endpoint.id);
    }
  } catch {
    console.log(`  Couldn't tidy up your sandbox. Delete ${url} there, under Webhooks.`);
  }
}

main().catch((error: unknown) => {
  if (error instanceof Stripe.errors.StripeAuthenticationError) {
    stop(
      `Stripe didn't accept the key in ${file}. Copy it again from dashboard.stripe.com/apikeys.`,
    );
  }
  if (error instanceof Stripe.errors.StripePermissionError) {
    stop(`Your Stripe key isn't allowed to do this. Stripe says: ${error.message}`);
  }
  if (error instanceof Stripe.errors.StripeConnectionError) {
    stop("Couldn't reach Stripe. Check your internet and try again.");
  }
  stop(error instanceof Error ? error.message : String(error));
});

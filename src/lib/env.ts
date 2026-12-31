import "server-only";
import { services } from "@/config/services";

/**
 * Secret keys. This file can only be used on the server. If browser code
 * imports it by mistake, the build stops instead of leaking a key.
 */
export const secrets = {
  supabaseSecretKey: process.env.SUPABASE_SECRET_KEY || "",
  stripeSecretKey: process.env.STRIPE_SECRET_KEY || "",
  stripeWebhookSecret: process.env.STRIPE_WEBHOOK_SECRET || "",
  resendApiKey: process.env.RESEND_API_KEY || "",
  emailFrom: process.env.EMAIL_FROM || "",
  anthropicApiKey: process.env.ANTHROPIC_API_KEY || "",
  ga4ApiSecret: process.env.GA4_API_SECRET || "",
  metaAccessToken: process.env.META_ACCESS_TOKEN || "",
  metaTestEventCode: process.env.META_TEST_EVENT_CODE || "",
};

/** Which server-side services are on. */
export const serverServices = {
  /** Billing and AI need to write to the database as the server. */
  database: services.supabase && Boolean(secrets.supabaseSecretKey),
  stripe: Boolean(secrets.stripeSecretKey),
  resend: Boolean(secrets.resendApiKey && secrets.emailFrom),
  claude: Boolean(secrets.anthropicApiKey),
  ga4Server: services.ga4 && Boolean(secrets.ga4ApiSecret),
  metaServer: services.meta && Boolean(secrets.metaAccessToken),
};

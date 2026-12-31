import "server-only";
import { services } from "@/config/services";
import { secrets, serverServices } from "@/lib/env";

export type ServiceStatus = {
  name: string;
  does: string;
  /** Where SETUP.md, and so the guide at /guide, explains it. */
  guide: string;
  state: "on" | "off" | "half";
  /** What is missing, in terms of .env.local. */
  missing?: string;
};

/** What the developer panel lists. "half" means a key is there but another is missing. */
export function getServiceStatus(): ServiceStatus[] {
  return [
    status(
      "Supabase",
      "Login, database, files",
      "step-3-login-database-and-files",
      services.supabase,
      serverServices.database,
      "SUPABASE_SECRET_KEY",
    ),
    status(
      "Stripe",
      "Payments",
      "step-4-pretend-payments",
      serverServices.stripe,
      Boolean(secrets.stripeWebhookSecret),
      "STRIPE_WEBHOOK_SECRET",
    ),
    status(
      "Resend",
      "Emails",
      "step-6-emails-to-real-people",
      Boolean(secrets.resendApiKey),
      serverServices.resend,
      "EMAIL_FROM",
    ),
    status("Claude", "AI ad scripts", "ai-ad-writer", serverServices.claude),
    status(
      "GA4",
      "Visitor numbers",
      "google-analytics",
      services.ga4,
      serverServices.ga4Server,
      "GA4_API_SECRET",
    ),
    status(
      "Meta",
      "Facebook and Instagram ads",
      "meta-ads",
      services.meta,
      serverServices.metaServer,
      "META_ACCESS_TOKEN",
    ),
    status("PostHog", "Recordings and A/B tests", "posthog", services.posthog),
    status("Turnstile", "Bot protection", "bot-protection", services.turnstile),
  ];
}

function status(
  name: string,
  does: string,
  guide: string,
  on: boolean,
  complete = true,
  missing?: string,
): ServiceStatus {
  if (!on) return { name, does, guide, state: "off" };
  return complete
    ? { name, does, guide, state: "on" }
    : { name, does, guide, state: "half", missing };
}

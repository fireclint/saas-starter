import "server-only";
import { services } from "@/config/services";
import { secrets, serverServices } from "@/lib/env";

export type ServiceStatus = {
  name: string;
  does: string;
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
      services.supabase,
      serverServices.database,
      "SUPABASE_SECRET_KEY",
    ),
    status(
      "Stripe",
      "Payments",
      serverServices.stripe,
      Boolean(secrets.stripeWebhookSecret),
      "STRIPE_WEBHOOK_SECRET",
    ),
    status("Resend", "Emails", Boolean(secrets.resendApiKey), serverServices.resend, "EMAIL_FROM"),
    status("Claude", "AI ad scripts", serverServices.claude),
    status("GA4", "Visitor numbers", services.ga4, serverServices.ga4Server, "GA4_API_SECRET"),
    status(
      "Meta",
      "Facebook and Instagram ads",
      services.meta,
      serverServices.metaServer,
      "META_ACCESS_TOKEN",
    ),
    status("PostHog", "Recordings and A/B tests", services.posthog),
    status("Turnstile", "Bot protection", services.turnstile),
  ];
}

function status(
  name: string,
  does: string,
  on: boolean,
  complete = true,
  missing?: string,
): ServiceStatus {
  if (!on) return { name, does, state: "off" };
  return complete ? { name, does, state: "on" } : { name, does, state: "half", missing };
}

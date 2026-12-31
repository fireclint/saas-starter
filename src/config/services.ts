/**
 * Which services are switched on. A service is on when its key is in .env.local.
 * Safe to import anywhere: it only reads values the browser is allowed to see.
 * For secret keys, see src/lib/env.ts.
 */
export const services = {
  supabase: Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  ),
  googleLogin: process.env.NEXT_PUBLIC_GOOGLE_LOGIN === "true",
  turnstile: Boolean(process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY),
  ga4: Boolean(process.env.NEXT_PUBLIC_GA4_ID),
  meta: Boolean(process.env.NEXT_PUBLIC_META_PIXEL_ID),
  posthog: Boolean(process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN),
};

/** True when at least one tracking service is on, so visitors need a cookie choice. */
export const anyTracking = services.ga4 || services.meta || services.posthog;

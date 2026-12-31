import { plain } from "@/lib/placeholders";

/**
 * START HERE. Your app's name, prices and limits live in this one file.
 * Replace everything in [[double brackets]], brackets included.
 * The words on the landing page are next door, in landing.ts.
 */
export const site = {
  name: "[[Your App]]",
  description: "[[One sentence that says what your app does and who it is for.]]",
  supportEmail: "[[you@yourdomain.com]]",
  /** The person or business behind the app. Shown on the legal pages. */
  company: "[[Your Company]]",
  /** The date you last changed your privacy policy or terms. */
  legalUpdated: "[[January 1, 2027]]",
  /** "light", "dark", or "auto" to match each visitor's device. */
  theme: "light" as "light" | "dark" | "auto",
};

/** The name without brackets, for page titles and emails. */
export const siteName = plain(site.name);

// -----------------------------------------------------------------------------
// Plans and prices
// After changing a price, run `npm run stripe:setup` so Stripe matches.
// -----------------------------------------------------------------------------

export type PlanKey = "free" | "pro";
export type BillingInterval = "month" | "year";

export type Plan = {
  name: string;
  description: string;
  /** Whole currency units: 19 means $19. Null means free. */
  prices: Record<BillingInterval, number> | null;
  limits: { adScriptsPerMonth: number };
  features: string[];
};

export const billing = {
  currency: "usd",
  /** Days before the first charge. 0 means no trial. */
  trialDays: 0,
  /** Turn on after you set up Stripe Tax in your Stripe dashboard. */
  automaticTax: false,
};

const limits = {
  free: { adScriptsPerMonth: 3 },
  pro: { adScriptsPerMonth: 100 },
};

export const plans: Record<PlanKey, Plan> = {
  free: {
    name: "Free",
    description: "Try it and see if it fits.",
    prices: null,
    limits: limits.free,
    features: [
      `${limits.free.adScriptsPerMonth} AI ad scripts a month`,
      "File storage",
      "No card needed",
    ],
  },
  pro: {
    name: "Pro",
    description: "For people who use it every week.",
    prices: { month: 19, year: 190 },
    limits: limits.pro,
    features: [
      `${limits.pro.adScriptsPerMonth} AI ad scripts a month`,
      "File storage",
      "Email support",
      "Cancel any time",
    ],
  },
};

/** The plan people get when they pay. */
export const paidPlan = "pro" satisfies PlanKey;

// -----------------------------------------------------------------------------
// File storage
// These match the rules in supabase/migrations. If you change one, change both.
// -----------------------------------------------------------------------------

export const files = {
  maxSizeMb: 25,
  maxCount: 20,
};

// -----------------------------------------------------------------------------
// The example AI feature
// -----------------------------------------------------------------------------

export const ai = {
  model: "claude-opus-5-6",
  /** How hard Claude thinks: low, medium, high. Higher costs more. */
  effort: "medium",
  /**
   * The most Claude may write for one script, thinking included. This caps your
   * cost: at $20 per million output tokens, 6,000 tokens is about 12 cents. So
   * someone on Pro who writes all 100 scripts costs you about $12 at most.
   */
  maxTokens: 6000,
} as const;

/**
 * Cookie rules. Works the same in the browser and on the server.
 *
 * - Visitors in Europe and the UK are asked first. Nothing loads until they agree.
 * - Everyone else starts with tracking on and can turn it off in "Cookie settings".
 * - If we cannot tell where someone is, we ask first.
 *
 * This is a sensible starting point, not legal advice. Check the rules for the
 * places you sell to.
 */
export type Consent = {
  /** Google Analytics and PostHog. */
  analytics: boolean;
  /** Meta (Facebook and Instagram) ads. */
  marketing: boolean;
};

export type Region = "ask-first" | "on-by-default";

export const CONSENT_COOKIE = "cookie_choice";
export const REGION_COOKIE = "cookie_rules";

/** EU countries, Iceland, Liechtenstein, Norway, the UK and Switzerland. Add more if you need to. */
const ASK_FIRST = new Set(
  (
    "AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE " +
    "IS LI NO GB CH"
  ).split(" "),
);

export function regionFor(country: string | null | undefined): Region {
  if (!country) return "ask-first";
  return ASK_FIRST.has(country.toUpperCase()) ? "ask-first" : "on-by-default";
}

/** Reads the saved choice, stored as "a1m0" (analytics yes, marketing no). */
export function parseChoice(value: string | null | undefined): Consent | null {
  const match = /^a([01])m([01])$/.exec(value ?? "");
  return match ? { analytics: match[1] === "1", marketing: match[2] === "1" } : null;
}

export function serializeChoice(consent: Consent): string {
  return `a${consent.analytics ? 1 : 0}m${consent.marketing ? 1 : 0}`;
}

/** What we may do right now, from the visitor's choice and where they are. */
export function resolveConsent(input: {
  choice: Consent | null;
  region: Region;
  /** "Do not sell or share my data", a signal some browsers send. */
  privacySignal: boolean;
}): Consent {
  if (input.choice) return input.choice;
  if (input.region === "ask-first") return { analytics: false, marketing: false };
  return { analytics: true, marketing: !input.privacySignal };
}

/** Whether to show the cookie banner. */
export function mustAsk(choice: Consent | null, region: Region): boolean {
  return choice === null && region === "ask-first";
}

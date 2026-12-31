import "server-only";
import { cookies, headers } from "next/headers";
import {
  CONSENT_COOKIE,
  REGION_COOKIE,
  parseChoice,
  resolveConsent,
  type Consent,
} from "./consent";

/** What this visitor agreed to, read on the server. */
export async function getRequestConsent(): Promise<Consent> {
  const [jar, head] = await Promise.all([cookies(), headers()]);
  return resolveConsent({
    choice: parseChoice(jar.get(CONSENT_COOKIE)?.value),
    region: jar.get(REGION_COOKIE)?.value === "on-by-default" ? "on-by-default" : "ask-first",
    privacySignal: head.get("sec-gpc") === "1",
  });
}

/** The details ad platforms use to match a sale to a click. Only call this with consent. */
export async function getVisitorDetails() {
  const [jar, head] = await Promise.all([cookies(), headers()]);
  const streamId = process.env.NEXT_PUBLIC_GA4_ID?.replace(/^G-/, "");
  return {
    ip: head.get("x-forwarded-for")?.split(",")[0]?.trim() || head.get("x-real-ip"),
    userAgent: head.get("user-agent"),
    fbp: jar.get("_fbp")?.value ?? null,
    fbc: jar.get("_fbc")?.value ?? null,
    gaClientId: gaClientId(jar.get("_ga")?.value),
    gaSessionId: streamId ? gaSessionId(jar.get(`_ga_${streamId}`)?.value) : null,
  };
}

/** "GA1.1.1234567890.1700000000" becomes "1234567890.1700000000". */
export function gaClientId(cookie: string | undefined): string | null {
  return /^GA\d\.\d+\.(\d+\.\d+)$/.exec(cookie ?? "")?.[1] ?? null;
}

/** Google has two formats: "GS1.1.1700000000.1.0..." and "GS2.1.s1700000000$o1$g0...". */
export function gaSessionId(cookie: string | undefined): string | null {
  return /^GS\d\.\d+\.s?(\d+)/.exec(cookie ?? "")?.[1] ?? null;
}

import type { PostHog } from "posthog-js";
import { services } from "@/config/services";
import {
  CONSENT_COOKIE,
  REGION_COOKIE,
  mustAsk,
  parseChoice,
  resolveConsent,
  serializeChoice,
  type Consent,
  type Region,
} from "./consent";
import {
  ga4Params,
  metaEventNames,
  metaParams,
  type BrowserEvent,
  type Delivery,
  type EventParams,
  type LoggedEvent,
  type SaleEvent,
} from "./events";

/**
 * Tracking in the browser. Nothing here loads until the visitor's cookie rules
 * allow it, and a service with no ID in .env.local never loads at all.
 */

type Fbq = {
  (...args: unknown[]): void;
  callMethod?: (...args: unknown[]) => void;
  queue: unknown[];
  push: unknown;
  loaded: boolean;
  version: string;
  disablePushState: boolean;
};

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
    fbq?: Fbq;
    _fbq?: Fbq;
  }
}

const isDev = process.env.NODE_ENV === "development";

// -----------------------------------------------------------------------------
// The visitor's choice
// -----------------------------------------------------------------------------

export type ConsentState = { allowed: Consent; ask: boolean };

let state: ConsentState | null = null;
const consentListeners = new Set<() => void>();

function readCookie(name: string): string | null {
  const found = document.cookie.split("; ").find((cookie) => cookie.startsWith(`${name}=`));
  return found ? decodeURIComponent(found.slice(name.length + 1)) : null;
}

function writeCookie(name: string, value: string, days: number) {
  const secure = location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${name}=${value}; Path=/; Max-Age=${days * 86400}; SameSite=Lax${secure}`;
}

export function getConsent(): ConsentState {
  if (state) return state;
  const choice = parseChoice(readCookie(CONSENT_COOKIE));
  const region: Region =
    readCookie(REGION_COOKIE) === "on-by-default" ? "on-by-default" : "ask-first";
  const privacySignal =
    (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl === true;
  state = {
    allowed: resolveConsent({ choice, region, privacySignal }),
    ask: mustAsk(choice, region),
  };
  return state;
}

export function subscribeToConsent(listener: () => void) {
  consentListeners.add(listener);
  return () => consentListeners.delete(listener);
}

/** Saves the visitor's choice and turns services on or off to match. */
export function saveConsent(choice: Consent) {
  writeCookie(CONSENT_COOKIE, serializeChoice(choice), 180);
  state = { allowed: choice, ask: false };
  applyConsent(choice);
  consentListeners.forEach((listener) => listener());
}

/** Runs once when the page loads, from src/instrumentation-client.ts. */
export function startTracking() {
  // Links in login emails carry a secret code. Tracking tools save web
  // addresses, so nothing may load on those pages.
  if (location.pathname.startsWith("/auth/")) return;
  applyConsent(getConsent().allowed);
}

function applyConsent(allowed: Consent) {
  if (allowed.analytics) {
    startGa4(allowed);
    startPostHog();
  } else {
    window.gtag?.("consent", "update", googleConsent(allowed));
    postHog?.then((client) => client.opt_out_capturing());
  }

  if (allowed.marketing) startMeta();
  else window.fbq?.("consent", "revoke");
}

function loadScript(src: string) {
  const script = document.createElement("script");
  script.async = true;
  script.src = src;
  document.head.append(script);
}

// -----------------------------------------------------------------------------
// Google Analytics 4
// -----------------------------------------------------------------------------

function googleConsent(allowed: Consent) {
  const ads = allowed.marketing ? "granted" : "denied";
  return {
    analytics_storage: allowed.analytics ? "granted" : "denied",
    ad_storage: ads,
    ad_user_data: ads,
    ad_personalization: ads,
  };
}

function startGa4(allowed: Consent) {
  const id = process.env.NEXT_PUBLIC_GA4_ID;
  if (!id) return;
  if (window.gtag) {
    window.gtag("consent", "update", googleConsent(allowed));
    return;
  }
  window.dataLayer = window.dataLayer ?? [];
  window.gtag = function gtag() {
    // Google's script needs the real `arguments` object here, not an array.
    // eslint-disable-next-line prefer-rest-params
    window.dataLayer!.push(arguments);
  };
  window.gtag("consent", "default", googleConsent(allowed));
  window.gtag("js", new Date());
  // Page views on later clicks are counted by GA4 itself ("Enhanced measurement").
  window.gtag("config", id, isDev ? { debug_mode: true } : {});
  loadScript(`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(id)}`);
}

// -----------------------------------------------------------------------------
// Meta Pixel
// -----------------------------------------------------------------------------

/** The ad click id from the link people arrived on, kept until they agree to cookies. */
const adClickId =
  typeof location === "undefined" ? null : new URLSearchParams(location.search).get("fbclid");

function startMeta() {
  const id = process.env.NEXT_PUBLIC_META_PIXEL_ID;
  if (!id) return;
  if (window.fbq) {
    window.fbq("consent", "grant");
    return;
  }
  const fbq = function () {
    // Meta's script replays these calls once it loads.
    // eslint-disable-next-line prefer-rest-params
    const args = arguments as unknown as unknown[];
    if (fbq.callMethod) fbq.callMethod(...args);
    else fbq.queue.push(args);
  } as Fbq;
  fbq.push = fbq;
  fbq.loaded = true;
  fbq.version = "2.0";
  fbq.queue = [];
  // We send page views ourselves, so Meta must not guess them too.
  fbq.disablePushState = true;
  window.fbq = window._fbq = fbq;

  if (adClickId && !readCookie("_fbc")) {
    writeCookie("_fbc", `fb.1.${Date.now()}.${encodeURIComponent(adClickId)}`, 90);
  }
  loadScript("https://connect.facebook.net/en_US/fbevents.js");
  fbq("init", id);
  fbq("track", "PageView");
}

/** Tells Meta about a page change. GA4 and PostHog notice those on their own. */
export function trackPageView() {
  if (services.meta && getConsent().allowed.marketing) window.fbq?.("track", "PageView");
}

// -----------------------------------------------------------------------------
// PostHog
// -----------------------------------------------------------------------------

let postHog: Promise<PostHog> | null = null;

function startPostHog() {
  const token = process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN;
  if (!token) return;
  if (postHog) {
    postHog.then((client) => client.opt_in_capturing());
    return;
  }
  postHog = import("posthog-js").then(({ default: client }) => {
    client.init(token, {
      api_host: process.env.NEXT_PUBLIC_POSTHOG_HOST || "https://us.i.posthog.com",
      defaults: "2026-08-30",
      person_profiles: "identified_only",
      capture_exceptions: true,
    });
    // They may have said no before and yes now.
    if (client.has_opted_out_capturing()) client.opt_in_capturing();
    return client;
  });
}

/** PostHog, if it is on and allowed. Used for A/B tests and error reports. */
export function getPostHog(): Promise<PostHog> | null {
  return getConsent().allowed.analytics ? postHog : null;
}

/**
 * Connects what someone did before signing up to their account. We only send
 * their id. Look it up in Supabase to see who it is.
 */
export function identify(userId: string) {
  getPostHog()?.then((client) => client.identify(userId));
}

/** Forgets who was logged in, so the next person on this computer starts fresh. */
export async function forgetUser() {
  (await postHog)?.reset();
}

// -----------------------------------------------------------------------------
// Tracking an event
// -----------------------------------------------------------------------------

/**
 * Tracks something a visitor did, everywhere at once:
 *   track("begin_checkout", { value: 19, currency: "USD", plan: "pro" })
 */
export function track(name: BrowserEvent, params: EventParams = {}) {
  const id = crypto.randomUUID();
  const { analytics, marketing } = getConsent().allowed;
  const deliveries: Delivery[] = [];

  if (!services.ga4) deliveries.push({ to: "GA4", outcome: "off" });
  else if (!analytics) deliveries.push({ to: "GA4", outcome: "no consent" });
  else {
    window.gtag?.("event", name, ga4Params(params));
    deliveries.push({ to: "GA4", outcome: "sent" });
  }

  if (!services.meta) deliveries.push({ to: "Meta", outcome: "off" });
  else if (!marketing) deliveries.push({ to: "Meta", outcome: "no consent" });
  else {
    window.fbq?.("track", metaEventNames[name], metaParams(params), { eventID: id });
    deliveries.push({ to: "Meta", outcome: "sent" });
  }

  if (!services.posthog) deliveries.push({ to: "PostHog", outcome: "off" });
  else if (!analytics) deliveries.push({ to: "PostHog", outcome: "no consent" });
  else {
    postHog?.then((client) => client.capture(name, params));
    deliveries.push({ to: "PostHog", outcome: "sent" });
  }

  // Send Meta a second copy from our server, because ad blockers stop the first.
  // Both carry the same id, so Meta counts them once.
  if (marketing || isDev) {
    void fetch("/api/track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, id, params, url: location.href }),
      keepalive: true,
    }).catch(() => {});
  }

  logEvent({ id, name, at: Date.now(), from: "browser", params, deliveries });
}

/**
 * The browser's half of a sale, on the thank-you page. The server already
 * reported it to PostHog and Meta, and to GA4 if it has an API secret.
 */
export function trackSale(sale: {
  id: string;
  name: SaleEvent;
  params: EventParams;
  serverReportsGa4: boolean;
}) {
  // Reloading the thank-you page must not count the sale again.
  const key = `sale_${sale.id}`;
  if (sessionStorage.getItem(key)) return;
  sessionStorage.setItem(key, "1");

  const { analytics, marketing } = getConsent().allowed;
  const deliveries: Delivery[] = [];

  if (!services.meta) deliveries.push({ to: "Meta", outcome: "off" });
  else if (!marketing) deliveries.push({ to: "Meta", outcome: "no consent" });
  else {
    window.fbq?.("track", metaEventNames[sale.name], metaParams(sale.params), { eventID: sale.id });
    deliveries.push({ to: "Meta", outcome: "sent" });
  }

  if (!sale.serverReportsGa4) {
    if (!services.ga4) deliveries.push({ to: "GA4", outcome: "off" });
    else if (!analytics) deliveries.push({ to: "GA4", outcome: "no consent" });
    else {
      window.gtag?.("event", sale.name, { ...ga4Params(sale.params), transaction_id: sale.id });
      deliveries.push({ to: "GA4", outcome: "sent" });
    }
  }

  logEvent({
    id: sale.id,
    name: sale.name,
    at: Date.now(),
    from: "browser",
    params: sale.params,
    deliveries,
  });
}

// -----------------------------------------------------------------------------
// The event list in the developer panel (only while you are building)
// -----------------------------------------------------------------------------

const NO_EVENTS: LoggedEvent[] = [];
let eventLog = NO_EVENTS;
const logListeners = new Set<() => void>();

function logEvent(event: LoggedEvent) {
  if (!isDev) return;
  eventLog = [event, ...eventLog].slice(0, 50);
  logListeners.forEach((listener) => listener());
}

export const getEventLog = () => eventLog;
export const getEmptyEventLog = () => NO_EVENTS;
export function subscribeToEventLog(listener: () => void) {
  logListeners.add(listener);
  return () => logListeners.delete(listener);
}

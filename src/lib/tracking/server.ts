import "server-only";
import { createHash } from "node:crypto";
import { PostHog } from "posthog-node";
import { services } from "@/config/services";
import { secrets, serverServices } from "@/lib/env";
import {
  ga4Params,
  metaEventNames,
  metaParams,
  type EventName,
  type EventParams,
  type Outcome,
} from "./events";

/**
 * Tracking from the server. Ad blockers cannot stop these, and only the server
 * hears about sales. Nothing here ever throws: a tracking problem must not
 * break signup or checkout.
 */

const META_API = "https://graph.facebook.com/v27.0";
const GA4_API = "https://www.google-analytics.com/mp/collect";
const TIMEOUT_MS = 5000;

/** Meta wants personal details scrambled this way so it can match without reading them. */
function hash(value: string): string {
  return createHash("sha256").update(value.trim().toLowerCase()).digest("hex");
}

export async function sendToMeta(event: {
  name: EventName;
  /** The same id the browser used, so Meta counts the pair once. */
  id: string;
  url?: string | null;
  params: EventParams;
  person: {
    id?: string | null;
    email?: string | null;
    ip?: string | null;
    userAgent?: string | null;
    fbp?: string | null;
    fbc?: string | null;
  };
}): Promise<Outcome> {
  if (!serverServices.metaServer) return "off";
  const { person, params } = event;

  const body = {
    data: [
      {
        event_name: metaEventNames[event.name],
        event_time: Math.floor(Date.now() / 1000),
        event_id: event.id,
        action_source: "website",
        event_source_url: event.url || undefined,
        user_data: {
          em: person.email ? [hash(person.email)] : undefined,
          external_id: person.id ? [hash(person.id)] : undefined,
          client_ip_address: person.ip || undefined,
          client_user_agent: person.userAgent || undefined,
          fbp: person.fbp || undefined,
          fbc: person.fbc || undefined,
        },
        custom_data: metaParams(params),
      },
    ],
    access_token: secrets.metaAccessToken,
    test_event_code: secrets.metaTestEventCode || undefined,
  };

  return post("Meta", `${META_API}/${process.env.NEXT_PUBLIC_META_PIXEL_ID}/events`, body);
}

export async function sendToGa4(event: {
  name: EventName;
  id: string;
  params: EventParams;
  clientId: string | null;
  sessionId: string | null;
  allowAds: boolean;
}): Promise<Outcome> {
  if (!serverServices.ga4Server) return "off";
  // Without this id, GA4 would count the sale as a brand-new visitor.
  if (!event.clientId) return "failed";

  const url = new URL(GA4_API);
  url.searchParams.set("measurement_id", process.env.NEXT_PUBLIC_GA4_ID!);
  url.searchParams.set("api_secret", secrets.ga4ApiSecret);
  const ads = event.allowAds ? "GRANTED" : "DENIED";

  return post("GA4", url.toString(), {
    client_id: event.clientId,
    consent: { ad_user_data: ads, ad_personalization: ads },
    events: [
      {
        name: event.name,
        params: {
          ...ga4Params(event.params),
          transaction_id: event.id,
          session_id: event.sessionId ?? undefined,
          engagement_time_msec: 1,
        },
      },
    ],
  });
}

export async function sendToPostHog(event: {
  name: EventName;
  userId: string;
  params: EventParams;
}): Promise<Outcome> {
  if (!services.posthog) return "off";
  try {
    const client = getPostHog();
    let outcome: Outcome = "sent";
    // PostHog doesn't throw when a message gets lost. It calls this instead.
    const stopListening = client.on("error", () => {
      outcome = "failed";
    });
    await client.captureImmediate({
      distinctId: event.userId,
      event: event.name,
      properties: event.params,
    });
    stopListening();
    return outcome;
  } catch (error) {
    console.error("[tracking] PostHog:", error instanceof Error ? error.message : error);
    return "failed";
  }
}

/** Sends a server error to PostHog, so you hear about it before a customer tells you. */
export async function reportServerError(error: unknown, details: Record<string, string>) {
  if (!services.posthog) return;
  try {
    await getPostHog().captureExceptionImmediate(error, { properties: details });
  } catch {
    // Reporting an error must never cause another one.
  }
}

let postHog: PostHog | null = null;

function getPostHog(): PostHog {
  postHog ??= new PostHog(process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN!, {
    host: process.env.NEXT_PUBLIC_POSTHOG_HOST || "https://us.i.posthog.com",
    requestTimeout: TIMEOUT_MS,
    fetchRetryCount: 1,
  });
  return postHog;
}

async function post(service: string, url: string, body: unknown): Promise<Outcome> {
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (response.ok) return "sent";
    // Print the reason but never the web address, which can hold a secret.
    console.error(
      `[tracking] ${service} said ${response.status}:`,
      (await response.text()).slice(0, 300),
    );
    return "failed";
  } catch (error) {
    console.error(`[tracking] ${service}:`, error instanceof Error ? error.message : error);
    return "failed";
  }
}

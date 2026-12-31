import { couldNotReach, note, ok, problem, type Line } from "../lib/report";
import type { Settings } from "../lib/settings";

const META_API = "https://graph.facebook.com/v27.0";

/** Google doesn't offer a way to test an id, so this only checks how it looks. */
export function checkGa4(settings: Settings): Line[] {
  const id = settings.NEXT_PUBLIC_GA4_ID;
  if (!id) return [];
  if (!/^G-[A-Z0-9]{6,}$/.test(id)) {
    return [
      problem(
        "NEXT_PUBLIC_GA4_ID isn't a measurement ID",
        "In Google Analytics, open Admin > Data streams > your site. It starts with G-.",
      ),
    ];
  }
  const lines = [
    note(
      `${id} looks right`,
      "Google can't confirm it from here. Open your site, accept cookies, and look for yourself in Reports > Realtime.",
    ),
  ];
  if (!settings.GA4_API_SECRET) {
    lines.push(
      note(
        "Sales are reported from the thank-you page only",
        "Add GA4_API_SECRET so they still count when someone closes that page early.",
      ),
    );
  }
  return lines;
}

export async function checkMeta(settings: Settings, live: boolean): Promise<Line[]> {
  const pixel = settings.NEXT_PUBLIC_META_PIXEL_ID;
  const token = settings.META_ACCESS_TOKEN;
  const testCode = settings.META_TEST_EVENT_CODE;
  if (!pixel) return [];
  if (!/^\d{10,20}$/.test(pixel)) {
    return [
      problem(
        "NEXT_PUBLIC_META_PIXEL_ID should be a long number",
        "Copy the ID of your dataset (your pixel) from Meta's Events Manager.",
      ),
    ];
  }
  if (!token) {
    return [
      note(
        "Only the browser reports to Meta, so ad blockers hide some sales",
        "Add META_ACCESS_TOKEN: Events Manager > your dataset > Settings > Conversions API > Generate access token.",
      ),
    ];
  }
  if (live && testCode) {
    return [
      problem(
        "META_TEST_EVENT_CODE is still set for your live site",
        "It's only for testing. Empty it in .env.live.",
      ),
    ];
  }

  try {
    const response = await fetch(`${META_API}/${pixel}/events`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        // Without a test code we send no event at all, only the question "is this key OK?"
        data: testCode ? [testEvent()] : [],
        access_token: token,
        test_event_code: testCode || undefined,
      }),
      signal: AbortSignal.timeout(15_000),
    });
    const reply = (await response.json()) as {
      events_received?: number;
      error?: { code: number; error_subcode?: number; message: string };
    };
    if (reply.events_received) {
      return [ok("Meta received a test event. Look for PageView in Events Manager > Test events.")];
    }
    if (reply.error?.code === 190) {
      return [
        problem(
          "Meta didn't accept META_ACCESS_TOKEN",
          "Generate a new one: Events Manager > your dataset > Settings > Conversions API.",
        ),
      ];
    }
    if (reply.error?.error_subcode === 33) {
      return [
        problem(
          "That token can't reach this pixel",
          "Make sure META_ACCESS_TOKEN and NEXT_PUBLIC_META_PIXEL_ID come from the same dataset.",
        ),
      ];
    }
    if (testCode) return [problem("Meta turned down the test event", reply.error?.message)];
    return [
      note(
        "Meta didn't reject your token",
        "To see a test event arrive, add META_TEST_EVENT_CODE from Events Manager > Test events and run this again.",
      ),
    ];
  } catch (error) {
    return [couldNotReach("Meta", error)];
  }
}

function testEvent() {
  return {
    event_name: "PageView",
    event_time: Math.floor(Date.now() / 1000),
    event_id: crypto.randomUUID(),
    action_source: "website",
    event_source_url: "http://localhost:3000/",
    user_data: { client_ip_address: "127.0.0.1", client_user_agent: "setup check" },
  };
}

const POSTHOG_HOSTS = { US: "https://us.i.posthog.com", EU: "https://eu.i.posthog.com" };

export async function checkPostHog(settings: Settings): Promise<Line[]> {
  const token = settings.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN;
  if (!token) return [];
  const host = settings.NEXT_PUBLIC_POSTHOG_HOST || POSTHOG_HOSTS.US;
  if (!token.startsWith("phc_")) {
    return [
      problem(
        "NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN isn't a project token",
        "Copy it from Settings > Project in PostHog. It starts with phc_.",
      ),
    ];
  }
  try {
    if (await postHogAccepts(host, token)) return [ok("PostHog accepted your token")];
    for (const [place, other] of Object.entries(POSTHOG_HOSTS)) {
      if (other !== host && (await postHogAccepts(other, token))) {
        return [
          problem(
            `Your PostHog project is in the ${place}`,
            `Set NEXT_PUBLIC_POSTHOG_HOST=${other}`,
          ),
        ];
      }
    }
    return [problem("PostHog didn't accept your token", "Copy it again from Settings > Project.")];
  } catch (error) {
    return [couldNotReach("PostHog", error)];
  }
}

/** Asks which A/B tests are running. That doesn't count as a visitor. */
async function postHogAccepts(host: string, token: string): Promise<boolean> {
  const response = await fetch(`${host}/flags/?v=2`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ api_key: token, distinct_id: "setup-check" }),
    signal: AbortSignal.timeout(15_000),
  });
  if (response.status >= 500) throw new Error(`PostHog answered ${response.status}`);
  return response.ok;
}

export function checkTurnstile(settings: Settings, live: boolean): Line[] {
  const key = settings.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
  if (!key) return [];
  const isTestKey = /^[123]x0{10,}/.test(key);
  if (isTestKey && live) {
    return [
      problem(
        "Turnstile is using a test key, which lets bots in",
        "Use the site key from your Cloudflare dashboard.",
      ),
    ];
  }
  return /^[0-3]x/.test(key)
    ? [ok(isTestKey ? "Using Cloudflare's test key" : "Your site key looks right")]
    : [
        problem(
          "NEXT_PUBLIC_TURNSTILE_SITE_KEY doesn't look like a site key",
          "Copy it from Cloudflare > Turnstile. It starts with 0x4.",
        ),
      ];
}

import Stripe from "stripe";
import { note, ok, problem, type Line } from "../lib/report";
import { liveAddress, type Settings } from "../lib/settings";

const REDEPLOY =
  "Copy what changed in .env.live to Vercel (Settings > Environment Variables), then redeploy.";

/** Visits your live site the way a customer, Stripe and Supabase would. */
export async function checkLiveSite(settings: Settings): Promise<Line[]> {
  const address = liveAddress(settings);
  if (!address) return [];

  let home: Response;
  try {
    home = await visit(address);
  } catch {
    return [
      note(
        `${address} isn't online yet`,
        "Run this again after you put it on Vercel and connect your domain.",
      ),
    ];
  }
  const moved = home.headers.get("location");
  if (moved) {
    const real = new URL(moved, address).origin;
    return [
      problem(
        `${address} sends people on to ${real}`,
        `Use ${real} everywhere: NEXT_PUBLIC_SITE_URL here and in Vercel, and in Supabase. Then run \`npm run stripe:setup:live\` again, because Stripe won't follow the detour.`,
      ),
    ];
  }
  if (home.status === 401 || home.status === 403) {
    return [
      problem(
        "Visitors are asked to log in to Vercel",
        "Turn off Deployment Protection for production in your Vercel project's settings.",
      ),
    ];
  }
  if (!home.ok)
    return [
      problem(
        `${address} answered with an error (${home.status})`,
        "Look at the latest deployment in Vercel.",
      ),
    ];

  const [placeholders, login, sitemap, stripe, supabase] = await Promise.all([
    home.text().then((html) => html.includes("placeholder-text")),
    visit(`${address}/login`).then((response) => response.text()),
    visit(`${address}/sitemap.xml`).then((response) => response.text()),
    checkStripeDoor(address, settings),
    checkLoginLinks(address, settings),
  ]);

  return [
    ok(`${address} is online`),
    ...(placeholders
      ? [
          problem(
            "Visitors can see placeholder words on green",
            "Fill them in, push to GitHub, and Vercel updates your site.",
          ),
        ]
      : []),
    login.includes('type="password"')
      ? ok("People can log in")
      : problem("The login page isn't working", REDEPLOY),
    ...(sitemap.includes(address)
      ? []
      : [
          problem(
            "Your site doesn't know its own address, so emailed links would be wrong",
            REDEPLOY,
          ),
        ]),
    ...stripe,
    ...supabase,
  ];
}

function visit(url: string, init?: RequestInit): Promise<Response> {
  return fetch(url, { redirect: "manual", signal: AbortSignal.timeout(20_000), ...init });
}

/**
 * Knocks where Stripe knocks, with a message signed the way Stripe signs it. If
 * your site turns it away, it has a different secret than .env.live, and it would
 * turn Stripe away too. The message itself does nothing.
 */
async function checkStripeDoor(address: string, settings: Settings): Promise<Line[]> {
  const secret = settings.STRIPE_WEBHOOK_SECRET;
  if (!settings.STRIPE_SECRET_KEY || !secret) return [];
  const body = JSON.stringify({
    id: "evt_setup_check",
    object: "event",
    type: "setup.check",
    data: { object: {} },
  });
  const response = await visit(`${address}/api/stripe/webhook`, {
    method: "POST",
    headers: {
      "stripe-signature": Stripe.webhooks.generateTestHeaderString({ payload: body, secret }),
    },
    body,
  });
  if (response.ok) return [ok("Your site hears Stripe")];
  return [
    problem(
      response.status === 400
        ? "Your site has old Stripe settings, so it ignores what Stripe tells it"
        : "Your site can't hear Stripe, so it won't know about renewals and cancellations",
      REDEPLOY,
    ),
  ];
}

/**
 * Asks Supabase to send a fake login link back to your site. If it sends us
 * somewhere else, real links would go there too.
 */
async function checkLoginLinks(address: string, settings: Settings): Promise<Line[]> {
  const supabase = settings.NEXT_PUBLIC_SUPABASE_URL;
  if (!supabase) return [];
  const whereItGoes = async (sendTo: string) => {
    const link = new URL("/auth/v1/verify", supabase);
    link.search = new URLSearchParams({
      token: "setup-check",
      type: "signup",
      redirect_to: sendTo,
    }).toString();
    return new URL((await visit(link.toString())).headers.get("location") ?? "about:blank").origin;
  };

  const [allowed, siteUrl] = await Promise.all([
    whereItGoes(`${address}/auth/callback?next=/dashboard`),
    whereItGoes("https://not-allowed.example/"),
  ]);
  if (allowed === address && siteUrl === address)
    return [ok("Login emails lead back to your live site")];
  return [
    problem(
      `Login emails lead to ${siteUrl === address ? allowed : siteUrl} instead of your live site`,
      `Open supabase.com/dashboard/project/_/auth/url-configuration. Set Site URL to ${address}, and under Redirect URLs add ${address}/** and http://localhost:3000/**`,
    ),
  ];
}

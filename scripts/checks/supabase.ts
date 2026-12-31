import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";
import { note, ok, problem, type Line } from "../lib/report";
import type { Settings } from "../lib/settings";

type Table = keyof Database["public"]["Tables"];

/** The tables the migration creates. */
const TABLES: Table[] = [
  "profiles",
  "billing_customers",
  "subscriptions",
  "stripe_events",
  "checkout_tracking",
  "ai_usage",
  "ad_scripts",
];

const options = { auth: { persistSession: false, autoRefreshToken: false } };

export async function checkSupabase(settings: Settings): Promise<Line[]> {
  const url = settings.NEXT_PUBLIC_SUPABASE_URL;
  const publishable = settings.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const secret = settings.SUPABASE_SECRET_KEY;
  if (!url && !publishable && !secret) return [];

  const urlProblem = checkUrl(url);
  if (urlProblem) return [urlProblem];
  if (!publishable) {
    return [
      problem(
        "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY is empty",
        "Copy it from Connect at the top of your Supabase project.",
      ),
    ];
  }

  try {
    const login = await getLoginSettings(url!, publishable);
    if ("level" in login) return [login];
    const lines = [ok("Connected to your project"), ...checkLogin(login, settings)];
    lines.push(...(await checkCaptcha(url!, publishable, settings)));
    lines.push(...(await checkDatabase(url!, publishable, secret)));
    return lines;
  } catch {
    return [
      problem(
        `Couldn't reach ${url}`,
        "Check the address. If it's right, open supabase.com: free projects pause after a week without visitors, and you can restore yours there.",
      ),
    ];
  }
}

function checkUrl(value: string | undefined): Line | null {
  const fix = "Copy the project URL from Connect. It looks like https://abcdefgh.supabase.co.";
  if (!value) return problem("NEXT_PUBLIC_SUPABASE_URL is empty", fix);
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return problem("NEXT_PUBLIC_SUPABASE_URL isn't a web address", fix);
  }
  if (/(^|\.)supabase\.com$/.test(url.hostname)) {
    return problem(
      "NEXT_PUBLIC_SUPABASE_URL is the address of the dashboard, not of your project",
      fix,
    );
  }
  if (url.pathname !== "/") {
    return problem(
      "NEXT_PUBLIC_SUPABASE_URL has something extra at the end",
      `Use just ${url.origin}`,
    );
  }
  return null;
}

type LoginSettings = {
  disable_signup?: boolean;
  mailer_autoconfirm?: boolean;
  external?: Record<string, boolean>;
};

async function getLoginSettings(url: string, publishable: string): Promise<LoginSettings | Line> {
  const response = await fetch(`${url}/auth/v1/settings`, { headers: { apikey: publishable } });
  if (response.status === 401 || response.status === 403) {
    return problem(
      "Supabase didn't accept NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
      "Copy it again from Connect. It starts with sb_publishable_ and must be from the same project as the URL.",
    );
  }
  if (!response.ok) throw new Error(`Supabase answered ${response.status}`);
  return (await response.json()) as LoginSettings;
}

function checkLogin(login: LoginSettings, settings: Settings): Line[] {
  const lines: Line[] = [];
  if (login.disable_signup) {
    lines.push(
      problem(
        "New signups are turned off in Supabase",
        "Turn them on in Authentication > Sign In / Providers.",
      ),
    );
  }
  if (login.external?.email === false) {
    lines.push(
      problem(
        "Email login is turned off in Supabase",
        "Turn it on in Authentication > Sign In / Providers.",
      ),
    );
  }
  if (login.mailer_autoconfirm) {
    lines.push(
      note(
        "People can sign up without confirming their email",
        "Turn on Confirm email in Authentication > Sign In / Providers > Email.",
      ),
    );
  }
  const wantsGoogle = settings.NEXT_PUBLIC_GOOGLE_LOGIN === "true";
  if (wantsGoogle && !login.external?.google) {
    lines.push(
      problem(
        "The Google button is on, but Google login is off in Supabase",
        "Turn it on in Authentication > Sign In / Providers > Google, or set NEXT_PUBLIC_GOOGLE_LOGIN=false.",
      ),
    );
  } else if (wantsGoogle) {
    lines.push(ok("Google login is on"));
  }
  return lines;
}

/** Tries a login that can't work, to see whether Supabase asks for a bot check first. */
async function checkCaptcha(url: string, publishable: string, settings: Settings): Promise<Line[]> {
  const response = await fetch(`${url}/auth/v1/token?grant_type=password`, {
    method: "POST",
    headers: { apikey: publishable, "Content-Type": "application/json" },
    body: JSON.stringify({ email: "setup-check@example.com", password: "not-a-real-password" }),
  });
  const { error_code } = (await response.json().catch(() => ({}))) as { error_code?: string };
  const supabaseAsks = error_code === "captcha_failed";
  const siteHasKey = Boolean(settings.NEXT_PUBLIC_TURNSTILE_SITE_KEY);

  if (supabaseAsks && siteHasKey) return [ok("Bot protection is on")];
  if (supabaseAsks) {
    return [
      problem(
        "Nobody can log in: Supabase wants a bot check, but your site doesn't have one",
        "Add NEXT_PUBLIC_TURNSTILE_SITE_KEY, or turn the check off in Supabase > Authentication > Bot and Abuse Protection.",
      ),
    ];
  }
  if (siteHasKey) {
    return [
      problem(
        "Turnstile is only half on, so bots still get in",
        "Paste its SECRET key into Supabase > Authentication > Bot and Abuse Protection, and switch it on there.",
      ),
    ];
  }
  return [];
}

async function checkDatabase(
  url: string,
  publishable: string,
  secret: string | undefined,
): Promise<Line[]> {
  if (!secret) {
    return [
      note(
        "SUPABASE_SECRET_KEY is empty. Login works, but payments, the AI writer and deleting accounts don't.",
        "Copy it from Settings > API Keys in Supabase.",
      ),
    ];
  }
  if (secret.startsWith("sb_publishable_")) {
    return [
      problem(
        "SUPABASE_SECRET_KEY holds the publishable key",
        "You need the other one. It starts with sb_secret_.",
      ),
    ];
  }

  const server = createClient<Database>(url, secret, options);
  const results = await Promise.all(TABLES.map((table) => server.from(table).select("*").limit(1)));
  if (results.some((result) => result.status === 401)) {
    return [
      problem(
        "Supabase didn't accept SUPABASE_SECRET_KEY",
        "Copy it again from Settings > API Keys.",
      ),
    ];
  }
  const missing = TABLES.filter((_, index) => results[index].error);
  if (missing.length > 0) {
    return [
      problem(
        missing.length === TABLES.length
          ? "Your database is empty"
          : `Your database is missing: ${missing.join(", ")}`,
        "Run the file in supabase/migrations (step 3 in SETUP.md).",
      ),
    ];
  }

  return [
    ok("Your database tables are there"),
    ...(await checkPrivacy(url, publishable, secret)),
    ...(await checkFiles(server)),
  ];
}

/** Looks at the database the way a stranger would. They should see nothing. */
async function checkPrivacy(url: string, publishable: string, secret: string): Promise<Line[]> {
  const everyTable = new Set<string>([...TABLES, ...(await listTables(url, secret))]);
  const stranger = createClient(url, publishable, options);
  const results = await Promise.all(
    [...everyTable].map(async (table) => ({
      table,
      ...(await stranger.from(table).select("*").limit(1)),
    })),
  );

  const isOurs = (table: string) => TABLES.some((ours) => ours === table);
  // 42501 is the database saying "permission denied", which is what we want to hear.
  const open = results.filter(({ table, error }) => isOurs(table) && error?.code !== "42501");
  const yours = results.filter(({ table, data }) => !isOurs(table) && data && data.length > 0);
  const names = (list: { table: string }[]) => list.map(({ table }) => table).join(", ");

  return [
    open.length === 0
      ? ok("Strangers can't read your customers' data")
      : problem(
          `Strangers can reach these tables: ${names(open)}`,
          "Ask your AI to compare their access rules with supabase/migrations and fix them now.",
        ),
    // Fine for a blog, terrible for customer messages. Only you know which it is.
    ...(yours.length > 0
      ? [
          note(
            `Anyone can read these tables without logging in: ${names(yours)}`,
            "If any of that is private, ask your AI to add row level security to it.",
          ),
        ]
      : []),
  ];
}

async function listTables(url: string, secret: string): Promise<string[]> {
  const response = await fetch(`${url}/rest/v1/`, { headers: { apikey: secret } });
  const description = (await response.json()) as { definitions?: Record<string, unknown> };
  return Object.keys(description.definitions ?? {});
}

async function checkFiles(server: SupabaseClient<Database>): Promise<Line[]> {
  const { data, error } = await server.storage.getBucket("files");
  if (error || !data)
    return [
      problem(
        "The file storage is missing",
        "Run the file in supabase/migrations (step 3 in SETUP.md).",
      ),
    ];
  if (data.public)
    return [
      problem(
        "Your customers' files are public",
        'Open Storage in Supabase, edit the "files" bucket, and turn Public off.',
      ),
    ];
  return [ok("File storage is private")];
}

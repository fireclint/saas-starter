import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { parseEnv } from "node:util";
import { landing } from "@/config/landing";
import { site } from "@/config/site";
import { countPlaceholders } from "@/lib/placeholders";
import { note, ok, problem, type Line } from "../lib/report";
import { liveAddress, type Settings } from "../lib/settings";

const OLDEST_NODE = [22, 22, 0];

/** These keep their words in the page itself, not in src/config. */
const LEGAL_PAGES = [
  "src/components/marketing/legal-page.tsx",
  "src/app/(marketing)/privacy/page.tsx",
  "src/app/(marketing)/terms/page.tsx",
];

export function checkApp(settings: Settings, live: boolean): Line[] {
  return [
    checkNode(process.versions.node),
    ...checkPlaceholders(live),
    ...(live ? checkAddress(settings) : []),
    ...findExposedSecrets(settings),
    ...(existsSync(".env.example")
      ? findKeysInExample(parseEnv(readFileSync(".env.example", "utf8")))
      : []),
    ...checkNotInGit(),
  ];
}

function checkNode(version: string): Line {
  const parts = version.split(".").map(Number);
  const firstDifference = OLDEST_NODE.findIndex((number, index) => parts[index] !== number);
  const isNewEnough =
    firstDifference === -1 || parts[firstDifference] > OLDEST_NODE[firstDifference];
  return isNewEnough
    ? ok(`Node ${version}`)
    : problem(
        `Node ${version} is too old`,
        "Install the LTS version from nodejs.org, then run `npm install` again.",
      );
}

function checkPlaceholders(live: boolean): Line[] {
  const legalText = LEGAL_PAGES.filter((file) => existsSync(file)).map((file) =>
    readFileSync(file, "utf8"),
  );
  const places = [
    {
      left: countPlaceholders([site, landing]),
      where: "src/config/site.ts and src/config/landing.ts",
    },
    {
      left: countPlaceholders(legalText),
      where: "your privacy policy and terms, in src/app/(marketing)",
    },
  ].filter(({ left }) => left > 0);
  if (places.length === 0) return [ok("All your words are filled in")];

  return places.map(({ left, where }) => {
    const text = `${left === 1 ? "1 placeholder" : `${left} placeholders`} left in ${where}`;
    return live
      ? problem(`${text}. Visitors see them on green.`)
      : note(text, "They're the words in [[double brackets]].");
  });
}

function checkAddress(settings: Settings): Line[] {
  const address = liveAddress(settings);
  return address
    ? [ok(`Your address is ${address}`)]
    : [
        problem(
          "NEXT_PUBLIC_SITE_URL isn't a live address",
          "Run `npm run live:setup https://yourapp.com` with your own address.",
        ),
      ];
}

/** What secret keys look like, so we can spot one in a place the browser can see. */
const SECRET_SHAPES: [RegExp, string][] = [
  [/^sb_secret_/, "a Supabase secret key"],
  [/^(sk|rk)_(test|live)_/, "a Stripe secret key"],
  [/^whsec_/, "a Stripe webhook secret"],
  [/^re_/, "a Resend key"],
  [/^sk-/, "an AI key"],
  [/^phx_/, "a PostHog personal key"],
  [/^EAA/, "a Meta access token"],
  // Cloudflare's site keys are 24 characters. Its secret keys are longer.
  [/^0x4[\w-]{27,}$/, "a Turnstile secret key"],
];

/** Says what kind of secret a value is, or null if it's fine to show in public. */
export function describeSecret(value: string): string | null {
  const match = SECRET_SHAPES.find(([shape]) => shape.test(value));
  if (match) return match[1];
  return jwtRole(value) === "service_role" ? "a Supabase secret key" : null;
}

/** Supabase's older keys are tokens with the role written inside. */
function jwtRole(value: string): string | null {
  if (!value.startsWith("eyJ")) return null;
  try {
    return JSON.parse(Buffer.from(value.split(".")[1], "base64url").toString()).role ?? null;
  } catch {
    return null;
  }
}

/** Anything named NEXT_PUBLIC_ ends up in the browser. A secret there is a leak. */
export function findExposedSecrets(settings: Settings): Line[] {
  return Object.entries(settings).flatMap(([name, value]) => {
    const kind = name.startsWith("NEXT_PUBLIC_") && value ? describeSecret(value) : null;
    if (!kind) return [];
    return [
      problem(
        `${name} holds ${kind}, and anyone who opens your site could read it`,
        "Take it out. If your site was already online, make a new key in that service and delete this one.",
      ),
    ];
  });
}

/** .env.example goes to GitHub, and it looks just like the file your keys belong in. */
export function findKeysInExample(example: Settings): Line[] {
  const names = Object.keys(example).filter((name) => describeSecret(example[name] ?? ""));
  if (names.length === 0) return [];
  return [
    problem(
      `There's a secret in .env.example (${names.join(", ")}), and that file goes to GitHub`,
      "Move it to .env.local. If it's already on GitHub, make a new key in that service and delete this one.",
    ),
  ];
}

function checkNotInGit(): Line[] {
  try {
    const tracked = execFileSync("git", ["ls-files", ".env.local", ".env.live"], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
    if (!tracked) return [];
    return [
      problem(
        `Your keys are saved in git (${tracked.split("\n").join(", ")}), so they would go to GitHub`,
        "Run `git rm --cached` on that file. If you already pushed it, make new keys in every service.",
      ),
    ];
  } catch {
    // No git here, so nothing can leak that way.
    return [];
  }
}

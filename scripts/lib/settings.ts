import { copyFileSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { parseEnv, styleText } from "node:util";

/**
 * Your keys live in two files that never go to GitHub:
 *   .env.local   your own computer, with test keys
 *   .env.live    the values you import into Vercel for your live site
 */
export type SettingsFile = ".env.local" | ".env.live";
export type Settings = Record<string, string | undefined>;

/** These only work on your own computer, so they don't come along to your live site. */
const onlyForTesting = ["STRIPE_WEBHOOK_SECRET", "META_TEST_EVENT_CODE"];

/** Reads a settings file. If .env.local isn't there yet, this makes a blank one. */
export function readSettings(file: SettingsFile): Settings {
  if (!existsSync(file)) {
    if (file === ".env.live") {
      stop(
        "There's no .env.live file yet. Make it with your own address: npm run live:setup https://yourapp.com",
      );
    }
    copyFileSync(".env.example", file);
    console.log("\nMade .env.local. That's where your keys go.");
  }
  const saved = parseEnv(readFileSync(file, "utf8"));
  // On your computer, Next.js lets values from your terminal win. Do the same here.
  return file === ".env.local" ? { ...saved, ...process.env } : saved;
}

/** Writes one value into a settings file and leaves the rest alone. */
export function saveSetting(file: SettingsFile, name: string, value: string): void {
  const text = readFileSync(file, "utf8");
  const line = `${name}=${value}`;
  const existing = new RegExp(`^${name}=.*$`, "m");
  writeFileSync(
    file,
    existing.test(text) ? text.replace(existing, () => line) : `${text.trimEnd()}\n${line}\n`,
  );
}

/**
 * Makes .env.live from .env.local, with your real address. If you already have
 * one, only the address changes, so your live keys are safe.
 */
export function makeLiveSettings(address: string): { isNew: boolean } {
  const isNew = !existsSync(".env.live");
  if (isNew) {
    readSettings(".env.local");
    copyFileSync(".env.local", ".env.live");
    for (const name of onlyForTesting) saveSetting(".env.live", name, "");
  }
  saveSetting(".env.live", "NEXT_PUBLIC_SITE_URL", address);
  return { isNew };
}

/** Your live address without a slash at the end, or null if it isn't a real one yet. */
export function liveAddress(settings: Settings): string | null {
  try {
    const url = new URL(settings.NEXT_PUBLIC_SITE_URL ?? "");
    const isReal = url.protocol === "https:" && url.hostname.includes(".");
    return isReal && url.pathname === "/" ? url.origin : null;
  } catch {
    return null;
  }
}

/** Ends the script with a message instead of a wall of error text. */
export function stop(message: string): never {
  console.error(`\n${styleText("red", "✗")} ${message}\n`);
  process.exit(1);
}

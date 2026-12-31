/**
 * Tests everything you've switched on and tells you how to fix what's broken.
 * It never changes your settings, and it never prints a key. The first time, it
 * makes .env.local for you.
 *
 *   npm run check        your own computer (.env.local)
 *   npm run check:live   your live site (.env.live)
 */
import { checkApp } from "./checks/app";
import { checkClaude } from "./checks/claude";
import { checkEmail } from "./checks/email";
import { checkLiveSite } from "./checks/live-site";
import { checkStripe } from "./checks/stripe";
import { checkSupabase } from "./checks/supabase";
import { checkGa4, checkMeta, checkPostHog, checkTurnstile } from "./checks/tracking";
import { printReport, type Section } from "./lib/report";
import { readSettings } from "./lib/settings";

const live = process.argv.includes("--live");
const file = live ? ".env.live" : ".env.local";
const settings = readSettings(file);

async function main() {
  console.log(`\nChecking your ${live ? "live site" : "setup"} (${file})`);

  const services: Section[] = await Promise.all(
    [
      { name: "Supabase", check: checkSupabase(settings) },
      { name: "Stripe", check: checkStripe(settings, live) },
      { name: "Resend", check: checkEmail(settings, live) },
      { name: "Claude", check: checkClaude(settings) },
      { name: "Google Analytics", check: checkGa4(settings) },
      { name: "Meta", check: checkMeta(settings, live) },
      { name: "PostHog", check: checkPostHog(settings) },
      { name: "Turnstile", check: checkTurnstile(settings, live) },
    ].map(async ({ name, check }) => ({ name, lines: await check })),
  );
  const sections: Section[] = [{ name: "Your app", lines: checkApp(settings, live) }, ...services];
  if (live) sections.push({ name: "Your live site", lines: await checkLiveSite(settings) });

  const { problems, notes } = printReport(sections);
  const off = services
    .filter((service) => service.lines.length === 0)
    .map((service) => service.name);
  if (off.length > 0)
    console.log(`\nSwitched off: ${off.join(", ")}. That's fine. Add a key to turn one on.`);
  if (problems > 0) {
    console.log(
      `\n${problems === 1 ? "1 thing" : `${problems} things`} to fix. Start with the first ✗.\n`,
    );
  } else {
    console.log(`\nNothing is broken.${notes > 0 ? " The ○ lines are worth reading." : ""}\n`);
  }
  process.exitCode = problems === 0 ? 0 : 1;
}

void main();

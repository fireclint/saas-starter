/**
 * Passes Stripe's messages on to the app running on your computer. Stripe can't
 * reach localhost by itself, so keep this open while you test payments.
 *
 *   npm run stripe:listen
 *
 * It uses the Stripe key in .env.local, so there is no extra login.
 */
import { execSync, spawn } from "node:child_process";
import { stripeMode } from "@/lib/billing/mode";
import { webhookEvents } from "@/lib/billing/webhook-events";
import { readSettings, saveSetting, stop } from "./lib/settings";

const STRIPE = "npx --yes @stripe/cli@1.57.0 listen";
const SEND_TO = "localhost:3000/api/stripe/webhook";

const settings = readSettings(".env.local");
if (stripeMode(settings.STRIPE_SECRET_KEY) !== "test") {
  stop(
    "Add your Stripe TEST key to .env.local first, as STRIPE_SECRET_KEY. It starts with sk_test_.",
  );
}
// Stripe's tool reads the key from here, so it never shows up in the command.
const env = { ...process.env, STRIPE_API_KEY: settings.STRIPE_SECRET_KEY };

let secret: string;
try {
  secret = execSync(`${STRIPE} --print-secret`, {
    env,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "ignore"],
  }).trim();
} catch {
  stop(
    "Stripe didn't accept your key, or it couldn't be reached. Run `npm run check` to see which.",
  );
}
if (!secret.startsWith("whsec_")) stop("Stripe didn't return a webhook secret. Please try again.");
if (secret !== settings.STRIPE_WEBHOOK_SECRET) {
  saveSetting(".env.local", "STRIPE_WEBHOOK_SECRET", secret);
  console.log("Saved STRIPE_WEBHOOK_SECRET in .env.local.");
}

const listener = spawn(
  `${STRIPE} --latest --events ${webhookEvents.join(",")} --forward-to ${SEND_TO}`,
  {
    env,
    shell: true,
    stdio: ["inherit", "pipe", "pipe"],
  },
);
// Stripe's tool prints the secret when it starts. It's saved already, so keep it off the screen.
for (const output of [listener.stdout, listener.stderr]) {
  output.setEncoding("utf8").on("data", (text: string) => {
    process.stdout.write(text.replace(/whsec_\w+/g, "whsec_(hidden)"));
  });
}
for (const signal of ["SIGINT", "SIGTERM"] as const)
  process.on(signal, () => listener.kill(signal));
listener.on("exit", (code) => process.exit(code ?? 0));

import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { beforeEach, expect, test, vi } from "vitest";
import { makeLiveSettings, readSettings, saveSetting } from "../scripts/lib/settings";

// The scripts write keys into the owner's settings file. A mistake here could wipe their other keys.
beforeEach(() => process.chdir(mkdtempSync(join(tmpdir(), "settings-"))));

const settings = (secret: string) =>
  `# Stripe\nSTRIPE_SECRET_KEY=sk_test_1\nSTRIPE_WEBHOOK_SECRET=${secret}\n\nEMAIL_FROM=Me <me@example.com>\n`;

test("saving a key changes one line and leaves the rest alone", () => {
  writeFileSync(".env.live", settings(""));
  saveSetting(".env.live", "STRIPE_WEBHOOK_SECRET", "whsec_$&1");
  expect(readFileSync(".env.live", "utf8")).toBe(settings("whsec_$&1"));
});

test("a key without a line yet gets one at the end", () => {
  writeFileSync(".env.live", "STRIPE_SECRET_KEY=sk_test_1");
  saveSetting(".env.live", "STRIPE_WEBHOOK_SECRET", "whsec_1");
  expect(readFileSync(".env.live", "utf8")).toBe(
    "STRIPE_SECRET_KEY=sk_test_1\nSTRIPE_WEBHOOK_SECRET=whsec_1\n",
  );
});

test("a missing .env.local is made once, and never replaced", () => {
  vi.spyOn(console, "log").mockImplementation(() => {});
  writeFileSync(".env.example", settings(""));
  readSettings(".env.local");
  expect(readFileSync(".env.local", "utf8")).toBe(settings(""));

  writeFileSync(".env.local", settings("whsec_1"));
  readSettings(".env.local");
  expect(readFileSync(".env.local", "utf8")).toBe(settings("whsec_1"));
});

test("live settings leave the testing parts behind, and later keep the live keys", () => {
  const file = (address: string, stripeSecret: string, metaTestCode: string) =>
    `NEXT_PUBLIC_SITE_URL=${address}\nRESEND_API_KEY=re_1\nSTRIPE_WEBHOOK_SECRET=${stripeSecret}\nMETA_TEST_EVENT_CODE=${metaTestCode}\n`;

  writeFileSync(".env.local", file("http://localhost:3000", "whsec_local", "TEST1"));
  expect(makeLiveSettings("https://one.example").isNew).toBe(true);
  expect(readFileSync(".env.live", "utf8")).toBe(file("https://one.example", "", ""));

  writeFileSync(".env.live", file("https://one.example", "whsec_live", ""));
  expect(makeLiveSettings("https://two.example").isNew).toBe(false);
  expect(readFileSync(".env.live", "utf8")).toBe(file("https://two.example", "whsec_live", ""));
});

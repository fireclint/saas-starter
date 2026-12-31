import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { anchor, isCopyable, isDoneWhen, isForTheAi, isPastedFile, parseGuide } from "@/lib/guide";
import { getServiceStatus } from "@/lib/service-status";

const markdown = readFileSync("SETUP.md", "utf8");
const guide = parseGuide(markdown);
const steps = guide.sections.filter((section) => section.kind === "step");

describe("the setup guide at /guide", () => {
  test("finds every step, in order, with what it gives you", () => {
    expect(steps.map(({ step }) => step)).toEqual([1, 2, 3, 4, 5, 6, 7]);
    for (const step of steps) {
      expect(step.gets, step.title).toBeTruthy();
      expect(step.needs, step.title).toBeTruthy();
    }
  });

  test("every step ends with something to tick off", () => {
    for (const step of steps) {
      expect(step.tokens.filter(isDoneWhen), step.title).toHaveLength(1);
    }
  });

  test("leaves out what's written for the AI", () => {
    expect(guide.sections.map(({ title }) => title)).not.toContain("If you're the AI");
    expect(isForTheAi(steps[1].tokens.find((token) => token.raw.startsWith("For the AI:"))!)).toBe(
      true,
    );
  });

  test("links inside SETUP.md lead somewhere", () => {
    const anchors = guide.sections.map(({ id }) => id);
    const links = [...markdown.matchAll(/\]\(#([^)]+)\)/g)].map(([, id]) => id);
    expect(links.length).toBeGreaterThan(0);
    for (const link of links) expect(anchors).toContain(link);
  });

  test("the Setup panel links to parts that exist", () => {
    const anchors = guide.sections.map(({ id }) => id);
    for (const service of getServiceStatus()) expect(anchors).toContain(service.guide);
  });

  test("makes the same anchors as GitHub", () => {
    expect(anchor("Step 3. Login, database and files")).toBe("step-3-login-database-and-files");
    expect(anchor("If you're the AI")).toBe("if-youre-the-ai");
  });
});

describe("copy buttons", () => {
  test("go on things you paste, not on names", () => {
    expect(isCopyable("npm run check")).toBe(true);
    expect(isCopyable("/get-started")).toBe(true);
    expect(isCopyable("STRIPE_SECRET_KEY")).toBe(false);
    expect(isCopyable("src/config/site.ts")).toBe(false);
  });

  test("only copy whole files that belong in Supabase", () => {
    expect(isPastedFile("supabase/migrations/20260101000000_init.sql")).toBe(true);
    expect(isPastedFile("supabase/templates/confirm-signup.html")).toBe(true);
    expect(isPastedFile(".env.local")).toBe(false);
    expect(isPastedFile("supabase/migrations/../../.env.local")).toBe(false);
  });
});

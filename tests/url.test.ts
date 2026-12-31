import { afterEach, describe, expect, test, vi } from "vitest";
import { safeNext, siteUrl } from "@/lib/url";

afterEach(() => vi.unstubAllEnvs());

describe("safeNext: where people land after logging in", () => {
  test("keeps pages on this site", () => {
    expect(safeNext("/dashboard/files")).toBe("/dashboard/files");
    expect(safeNext("/pricing?plan=pro")).toBe("/pricing?plan=pro");
  });

  test("falls back to the dashboard", () => {
    for (const empty of [null, undefined, "", "/"]) expect(safeNext(empty)).toBe("/dashboard");
  });

  test("never leaves this site", () => {
    const attacks = [
      "https://evil.example/login",
      "//evil.example",
      "/\\evil.example",
      "\\\\evil.example",
      "javascript:alert(1)",
      "/\tevil.example",
      "http://localhost:3000.evil.example/dashboard",
      "http://localhost:3000@evil.example/",
      "http://localhost:3000/auth/callback?next=https://evil.example",
      "http://localhost:3000/auth/callback?next=//evil.example",
    ];
    for (const attack of attacks) expect(safeNext(attack), attack).toBe("/dashboard");
  });

  test("unpacks the full address Supabase puts in its emails", () => {
    expect(safeNext("http://localhost:3000/auth/callback?next=%2Fdashboard%2Ffiles")).toBe(
      "/dashboard/files",
    );
    expect(safeNext("http://localhost:3000/pricing")).toBe("/pricing");
  });
});

describe("siteUrl", () => {
  test("uses your address without a slash at the end", () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://yourapp.com/");
    expect(siteUrl()).toBe("https://yourapp.com");
  });

  test("ignores a leftover localhost address on Vercel", () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "http://localhost:3000");
    vi.stubEnv("VERCEL_PROJECT_PRODUCTION_URL", "yourapp.vercel.app");
    expect(siteUrl()).toBe("https://yourapp.vercel.app");
  });
});

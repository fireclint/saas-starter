import { describe, expect, test } from "vitest";
import { stripeMode } from "@/lib/billing/mode";
import { formatPrice, fromStripeAmount, lookupKey, toStripeAmount } from "@/lib/billing/prices";
import { cleanFileName, formatSize } from "@/lib/file-names";
import { countPlaceholders, plain, splitPlaceholders } from "@/lib/placeholders";
import { gaClientId, gaSessionId } from "@/lib/tracking/request";

describe("prices", () => {
  test("Stripe gets cents, except in currencies that have none", () => {
    expect(toStripeAmount(19, "usd")).toBe(1900);
    expect(toStripeAmount(19.99, "usd")).toBe(1999);
    expect(toStripeAmount(1900, "jpy")).toBe(1900);
    expect(fromStripeAmount(1999, "usd")).toBe(19.99);
  });

  test("people see a tidy price", () => {
    expect(formatPrice(19, "usd")).toBe("$19");
    expect(formatPrice(19.5, "usd")).toBe("$19.50");
  });

  test("the names Stripe knows our prices by never change", () => {
    expect(lookupKey("pro", "month")).toBe("saas_pro_month");
  });
});

describe("Stripe keys", () => {
  test("tells pretend money and real money apart", () => {
    expect(stripeMode("sk_test_abc")).toBe("test");
    expect(stripeMode("rk_live_abc")).toBe("live");
    expect(stripeMode("pk_live_abc")).toBeNull();
    expect(stripeMode(undefined)).toBeNull();
  });
});

describe("placeholders", () => {
  test("splits, counts and strips them", () => {
    const text = "[[What people get]] without [[the hassle]]";
    expect(plain(text)).toBe("What people get without the hassle");
    expect(countPlaceholders({ list: [text, "Done"] })).toBe(2);
    expect(splitPlaceholders(text)).toEqual([
      { text: "What people get", isPlaceholder: true },
      { text: " without ", isPlaceholder: false },
      { text: "the hassle", isPlaceholder: true },
    ]);
  });
});

describe("files", () => {
  test("cleans names so storage accepts them", () => {
    expect(cleanFileName("Été clip (1).MP4")).toBe("Ete-clip-1.mp4");
    expect(cleanFileName("../../secret.png")).toBe("secret.png");
    expect(cleanFileName("日本.png")).toBe("file.png");
    expect(cleanFileName(".env")).toBe("env");
  });

  test("shows sizes people understand", () => {
    expect(formatSize(1_536_000)).toBe("1.5 MB");
    expect(formatSize(120)).toBe("1 KB");
  });
});

describe("Google Analytics cookies", () => {
  test("reads both cookie formats Google uses", () => {
    expect(gaClientId("GA1.1.1234567890.1700000000")).toBe("1234567890.1700000000");
    expect(gaSessionId("GS1.1.1700000000.1.0.1700000000.0.0.0")).toBe("1700000000");
    expect(gaSessionId("GS2.1.s1700000000$o1$g0$t1700000000")).toBe("1700000000");
  });

  test("ignores anything else", () => {
    expect(gaClientId("nonsense")).toBeNull();
    expect(gaSessionId(undefined)).toBeNull();
  });
});

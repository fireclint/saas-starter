import { readFileSync } from "node:fs";
import { parseEnv } from "node:util";
import { describe, expect, test } from "vitest";
import { describeSecret, findExposedSecrets, findKeysInExample } from "../scripts/checks/app";
import { emailDomain } from "../scripts/checks/email";
import { liveAddress } from "../scripts/lib/settings";

describe("npm run check", () => {
  test("spots secret keys in places the browser can see", () => {
    for (const secret of ["sb_secret_abc", "sk_live_abc", "whsec_abc", "sk-ant-abc", "phx_abc"]) {
      expect(findExposedSecrets({ NEXT_PUBLIC_OOPS: secret }), secret).toHaveLength(1);
      expect(findExposedSecrets({ SOME_SECRET: secret }), secret).toHaveLength(0);
    }
  });

  test("spots Supabase's older secret key, which looks like the public one", () => {
    const token = (role: string) =>
      `eyJhbGciOiJIUzI1NiJ9.${Buffer.from(JSON.stringify({ role })).toString("base64url")}.signature`;
    expect(describeSecret(token("service_role"))).toBe("a Supabase secret key");
    expect(describeSecret(token("anon"))).toBeNull();
  });

  test("leaves keys that are meant to be public alone", () => {
    for (const value of [
      "sb_publishable_abc",
      "pk_live_abc",
      "G-ABC123",
      "phc_abc",
      "0x4AAAAAAADnPIDROrmt1Wwj",
    ]) {
      expect(describeSecret(value), value).toBeNull();
    }
  });

  test("spots a key pasted into the file that goes to GitHub", () => {
    const example = parseEnv(readFileSync(".env.example", "utf8"));
    expect(findKeysInExample(example)).toHaveLength(0);
    expect(findKeysInExample({ ...example, RESEND_API_KEY: "re_abc" })).toHaveLength(1);
  });

  test("only accepts a real live address", () => {
    expect(liveAddress({ NEXT_PUBLIC_SITE_URL: "https://yourapp.com/" })).toBe(
      "https://yourapp.com",
    );
    for (const wrong of ["", "http://localhost:3000", "yourapp.com", "https://yourapp.com/home"]) {
      expect(liveAddress({ NEXT_PUBLIC_SITE_URL: wrong }), wrong).toBeNull();
    }
  });

  test("finds the domain in a sender address", () => {
    expect(emailDomain("Your App <hello@YourApp.com>")).toBe("yourapp.com");
    expect(emailDomain("hello@mail.yourapp.com")).toBe("mail.yourapp.com");
    expect(emailDomain("Your App")).toBeNull();
  });
});

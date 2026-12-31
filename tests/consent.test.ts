import { describe, expect, test } from "vitest";
import {
  mustAsk,
  parseChoice,
  regionFor,
  resolveConsent,
  serializeChoice,
} from "@/lib/tracking/consent";

const everything = { analytics: true, marketing: true };
const nothing = { analytics: false, marketing: false };

describe("cookie rules", () => {
  test("visitors in Europe and the UK are asked first", () => {
    for (const country of ["DE", "FR", "GB", "NO", "CH", "de"]) {
      expect(regionFor(country)).toBe("ask-first");
    }
    expect(regionFor("US")).toBe("on-by-default");
  });

  test("an unknown country is asked first", () => {
    expect(regionFor(null)).toBe("ask-first");
    expect(regionFor("")).toBe("ask-first");
  });

  test("nothing is tracked before someone in an ask-first region agrees", () => {
    expect(resolveConsent({ choice: null, region: "ask-first", privacySignal: false })).toEqual(
      nothing,
    );
    expect(mustAsk(null, "ask-first")).toBe(true);
  });

  test("elsewhere tracking starts on, but a privacy signal turns ads off", () => {
    expect(resolveConsent({ choice: null, region: "on-by-default", privacySignal: false })).toEqual(
      everything,
    );
    expect(resolveConsent({ choice: null, region: "on-by-default", privacySignal: true })).toEqual({
      analytics: true,
      marketing: false,
    });
    expect(mustAsk(null, "on-by-default")).toBe(false);
  });

  test("a saved choice beats everything else", () => {
    expect(
      resolveConsent({ choice: nothing, region: "on-by-default", privacySignal: false }),
    ).toEqual(nothing);
    expect(
      resolveConsent({ choice: everything, region: "ask-first", privacySignal: true }),
    ).toEqual(everything);
    expect(mustAsk(nothing, "ask-first")).toBe(false);
  });

  test("a choice survives being saved, and a damaged one is ignored", () => {
    const choice = { analytics: true, marketing: false };
    expect(parseChoice(serializeChoice(choice))).toEqual(choice);
    for (const damaged of [undefined, "", "yes", "a2m0", "a1m1x"])
      expect(parseChoice(damaged)).toBeNull();
  });
});

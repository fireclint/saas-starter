"use client";

import { useEffect, useState, type ReactNode } from "react";
import { cn } from "cn";
import { services } from "@/config/services";
import { getPostHog } from "@/lib/tracking/client";

/** The name ("flag key") of the A/B test in PostHog. */
const TEST_NAME = "landing-headline";
/** What PostHog calls the second version. The first one is "control". */
const SECOND_VERSION = "test";

/**
 * A working A/B test. PostHog picks a headline for each visitor and remembers
 * it, then tells you which one gets more signups. Copy this for other tests.
 *
 * Without PostHog, or if the visitor said no to cookies, everyone sees "a".
 */
export function HeadlineTest({
  a,
  b,
  className,
}: {
  a: ReactNode;
  b: ReactNode;
  className?: string;
}) {
  const [version, setVersion] = useState<"a" | "b" | "waiting">(services.posthog ? "waiting" : "a");

  useEffect(() => {
    let active = true;
    const show = (picked: "a" | "b") => active && setVersion(picked);

    if (new URLSearchParams(location.search).get("headline") === "b") {
      show("b");
      return;
    }
    const postHog = getPostHog();
    if (!postHog) {
      show("a");
      return;
    }
    postHog
      .then((client) =>
        client.onFeatureFlags(() =>
          show(client.getFeatureFlag(TEST_NAME) === SECOND_VERSION ? "b" : "a"),
        ),
      )
      .catch(() => show("a"));
    // If PostHog is blocked or slow, stop waiting and settle on "a".
    const timer = setTimeout(() => {
      if (active) setVersion((current) => (current === "waiting" ? "a" : current));
      active = false;
    }, 800);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, []);

  return (
    <h1 className={cn(className, version === "waiting" && "headline-waiting")}>
      {version === "b" ? b : a}
    </h1>
  );
}

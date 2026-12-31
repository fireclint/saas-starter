"use client";

import { useEffect } from "react";
import { identify, subscribeToConsent } from "@/lib/tracking/client";

/** Tells PostHog who is logged in, now or as soon as they accept cookies. */
export function Identify({ userId }: { userId: string }) {
  useEffect(() => {
    identify(userId);
    const unsubscribe = subscribeToConsent(() => identify(userId));
    return () => {
      unsubscribe();
    };
  }, [userId]);

  return null;
}

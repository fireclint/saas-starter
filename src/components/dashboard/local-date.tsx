"use client";

import { useSyncExternalStore } from "react";

/** A date in the visitor's own time zone. The server doesn't know it, so it shows UTC first. */
export function LocalDate({ value }: { value: string }) {
  const inBrowser = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  return (
    <time dateTime={value}>
      {new Date(value).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
        timeZone: inBrowser ? undefined : "UTC",
      })}
    </time>
  );
}

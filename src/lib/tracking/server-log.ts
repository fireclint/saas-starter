import "server-only";
import type { LoggedEvent } from "./events";

/**
 * Remembers the last few server events while you are building, so the developer
 * panel can show them. Does nothing on your live site.
 */
const store = globalThis as typeof globalThis & { __trackedEvents?: LoggedEvent[] };

export function logServerEvent(event: LoggedEvent) {
  if (process.env.NODE_ENV !== "development") return;
  store.__trackedEvents = [event, ...(store.__trackedEvents ?? [])].slice(0, 50);
}

export function getServerEvents(): LoggedEvent[] {
  return store.__trackedEvents ?? [];
}

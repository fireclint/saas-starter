import { startTracking } from "@/lib/tracking/client";

// Runs once in the browser, before the page becomes interactive.
try {
  startTracking();
} catch (error) {
  // Tracking must never break the site.
  console.error("[tracking] could not start:", error);
}

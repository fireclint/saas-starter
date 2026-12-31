"use client";

import { openCookieSettings } from "./cookie-banner";

export function CookieSettingsButton() {
  return (
    <button type="button" onClick={openCookieSettings} className="hover:text-foreground">
      Cookie settings
    </button>
  );
}

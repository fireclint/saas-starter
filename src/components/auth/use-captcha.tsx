"use client";

import { useRef, useState } from "react";
import { Turnstile, type TurnstileInstance } from "@marsidev/react-turnstile";
import { site } from "@/config/site";

const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;

/**
 * The bot check. When Turnstile is off it does nothing. When it's on, put
 * `captcha.widget` in the form and send `captcha.token` to Supabase, which
 * checks it. Each token works once, so call `captcha.reset()` after every try.
 */
export function useCaptcha() {
  const widget = useRef<TurnstileInstance>(null);
  const [token, setToken] = useState<string>();

  return {
    token,
    missing: Boolean(siteKey) && !token,
    reset() {
      setToken(undefined);
      widget.current?.reset();
    },
    widget: siteKey ? (
      <Turnstile
        ref={widget}
        siteKey={siteKey}
        onSuccess={setToken}
        onExpire={() => setToken(undefined)}
        onError={() => setToken(undefined)}
        options={{ size: "flexible", theme: site.theme }}
      />
    ) : null,
  };
}

export const CAPTCHA_MISSING =
  "Wait for the human check to finish, then try again. If it doesn't show up, turn off your ad blocker for this site.";

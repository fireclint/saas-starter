"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { explainAuthError } from "@/lib/auth-errors";
import { createClient } from "@/lib/supabase/client";
import { AuthTitle } from "./auth-title";
import { FormError } from "./fields";
import { CAPTCHA_MISSING, useCaptcha } from "./use-captcha";

/** "We sent you an email", with a way to get another one. */
export function CheckEmail({
  email,
  next,
  onChangeEmail,
  children,
}: {
  email: string;
  /** Given for signup emails, which can be sent again from here. */
  next?: string;
  onChangeEmail: () => void;
  children: React.ReactNode;
}) {
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState<string>();
  const captcha = useCaptcha();

  async function sendAgain() {
    if (captcha.missing) return setError(CAPTCHA_MISSING);
    setState("sending");
    setError(undefined);
    const { error } = await createClient().auth.resend({
      type: "signup",
      email,
      options: {
        emailRedirectTo: `${location.origin}/auth/callback?next=${encodeURIComponent(next ?? "")}`,
        captchaToken: captcha.token,
      },
    });
    captcha.reset();
    setState(error ? "idle" : "sent");
    if (error) setError(explainAuthError(error));
  }

  return (
    <div className="space-y-4 leading-relaxed">
      <AuthTitle>Check your email</AuthTitle>
      <p role="status">
        We sent an email to <b className="ph-no-capture font-semibold break-words">{email}</b>.{" "}
        {children}
      </p>
      <p className="text-muted-foreground">
        It can take a minute to arrive. Check your spam folder too.
      </p>
      <LocalInboxHint />
      {next !== undefined && captcha.widget}
      <FormError>{error}</FormError>
      <div className="flex flex-wrap gap-2 pt-2">
        {next !== undefined && (
          <Button variant="outline" onClick={sendAgain} disabled={state !== "idle"}>
            {state === "sent" ? "Sent again" : "Send it again"}
          </Button>
        )}
        <Button variant="ghost" onClick={onChangeEmail}>
          Use a different email
        </Button>
      </div>
    </div>
  );
}

/** With Supabase running on your own computer, emails land in a pretend inbox. */
function LocalInboxHint() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
  if (process.env.NODE_ENV !== "development" || !/localhost|127\.0\.0\.1/.test(url)) return null;
  return (
    <p className="rounded-lg bg-secondary p-3 text-sm">
      You&apos;re running Supabase on your computer, so the email is at{" "}
      <a href="http://localhost:54324" target="_blank" className="underline underline-offset-2">
        localhost:54324
      </a>
      .
    </p>
  );
}

"use client";

import { useState, type FormEvent } from "react";
import { explainAuthError } from "@/lib/auth-errors";
import { createClient } from "@/lib/supabase/client";
import { AuthTitle } from "./auth-title";
import { CheckEmail } from "./check-email";
import { EmailField, FormError, SubmitButton } from "./fields";
import { CAPTCHA_MISSING, useCaptcha } from "./use-captcha";

export function ForgotPasswordForm() {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string>();
  const [sentTo, setSentTo] = useState<string>();
  const captcha = useCaptcha();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (captcha.missing) return setError(CAPTCHA_MISSING);
    const email = String(new FormData(event.currentTarget).get("email")).trim();
    setPending(true);
    setError(undefined);

    const { error } = await createClient().auth.resetPasswordForEmail(email, {
      redirectTo: `${location.origin}/auth/callback?next=/update-password`,
      captchaToken: captcha.token,
    });
    captcha.reset();
    setPending(false);
    if (error) setError(explainAuthError(error));
    else setSentTo(email);
  }

  if (sentTo) {
    return (
      <CheckEmail email={sentTo} onChangeEmail={() => setSentTo(undefined)}>
        If you have an account, there&apos;s a link in it to choose a new password. Open it in this
        browser.
      </CheckEmail>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      <AuthTitle>Reset your password</AuthTitle>
      <p className="leading-relaxed text-muted-foreground">
        Enter your email and we&apos;ll send you a link to choose a new one.
      </p>
      <EmailField />
      {captcha.widget}
      <FormError>{error}</FormError>
      <SubmitButton pending={pending}>Send me a link</SubmitButton>
    </form>
  );
}

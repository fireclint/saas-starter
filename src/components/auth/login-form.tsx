"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { explainAuthError } from "@/lib/auth-errors";
import { createClient } from "@/lib/supabase/client";
import { AuthTitle } from "./auth-title";
import { CheckEmail } from "./check-email";
import { EmailField, FormError, PasswordField, SubmitButton } from "./fields";
import { GoogleButton } from "./google-button";
import { CAPTCHA_MISSING, useCaptcha } from "./use-captcha";

export function LoginForm({ next }: { next: string }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string>();
  const [unconfirmed, setUnconfirmed] = useState<string>();
  const captcha = useCaptcha();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (captcha.missing) return setError(CAPTCHA_MISSING);
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email")).trim();
    setPending(true);
    setError(undefined);

    const { error } = await createClient().auth.signInWithPassword({
      email,
      password: String(form.get("password")),
      options: { captchaToken: captcha.token },
    });

    if (!error) {
      // A full page load, so the server sees the new login right away.
      location.assign(next);
      return;
    }
    captcha.reset();
    setPending(false);
    if (error.code === "email_not_confirmed") setUnconfirmed(email);
    else setError(explainAuthError(error));
  }

  if (unconfirmed) {
    return (
      <CheckEmail email={unconfirmed} next={next} onChangeEmail={() => setUnconfirmed(undefined)}>
        Click the link in it to confirm your account, then you can log in.
      </CheckEmail>
    );
  }

  return (
    <>
      <AuthTitle>Log in</AuthTitle>
      <GoogleButton next={next} />
      <form onSubmit={submit} className="space-y-5">
        <EmailField />
        <PasswordField
          aside={
            <Link
              href="/forgot-password"
              className="text-sm text-muted-foreground underline underline-offset-2 hover:text-foreground"
            >
              Forgot it?
            </Link>
          }
        />
        {captcha.widget}
        <FormError>{error}</FormError>
        <SubmitButton pending={pending}>Log in</SubmitButton>
      </form>
    </>
  );
}

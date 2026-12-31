"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { explainAuthError } from "@/lib/auth-errors";
import { createClient } from "@/lib/supabase/client";
import { AuthTitle } from "./auth-title";
import { CheckEmail } from "./check-email";
import { EmailField, FormError, PasswordField, SubmitButton } from "./fields";
import { GoogleButton } from "./google-button";
import { CAPTCHA_MISSING, useCaptcha } from "./use-captcha";

export function SignupForm({ next }: { next: string }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string>();
  const [sentTo, setSentTo] = useState<string>();
  const captcha = useCaptcha();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (captcha.missing) return setError(CAPTCHA_MISSING);
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email")).trim();
    setPending(true);
    setError(undefined);

    const { data, error } = await createClient().auth.signUp({
      email,
      password: String(form.get("password")),
      options: {
        data: { full_name: String(form.get("name")).trim() },
        emailRedirectTo: `${location.origin}/auth/callback?next=${encodeURIComponent(next)}`,
        captchaToken: captcha.token,
      },
    });
    captcha.reset();

    if (error) {
      setError(explainAuthError(error));
      setPending(false);
    } else if (data.session) {
      // Only happens if you turned off "Confirm email" in Supabase.
      location.assign(next);
    } else {
      setSentTo(email);
      setPending(false);
    }
  }

  if (sentTo) {
    return (
      <CheckEmail email={sentTo} onChangeEmail={() => setSentTo(undefined)} next={next}>
        Click the link in it to finish signing up. Already have an account with this email?{" "}
        <Link href="/login" className="font-medium underline underline-offset-2">
          Log in
        </Link>{" "}
        instead.
      </CheckEmail>
    );
  }

  return (
    <>
      <AuthTitle>Create your account</AuthTitle>
      <GoogleButton next={next} />
      <form onSubmit={submit} className="space-y-5">
        <div className="space-y-2">
          <Label htmlFor="name">Name</Label>
          <Input id="name" name="name" autoComplete="name" required maxLength={120} />
        </div>
        <EmailField />
        <PasswordField isNew />
        {captcha.widget}
        <FormError>{error}</FormError>
        <SubmitButton pending={pending}>Create my account</SubmitButton>
        <p className="text-sm leading-relaxed text-muted-foreground">
          By signing up you agree to the{" "}
          <Link href="/terms" className="underline underline-offset-2">
            terms
          </Link>{" "}
          and{" "}
          <Link href="/privacy" className="underline underline-offset-2">
            privacy policy
          </Link>
          .
        </p>
      </form>
    </>
  );
}

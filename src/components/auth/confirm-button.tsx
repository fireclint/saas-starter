"use client";

import { useState } from "react";
import Link from "next/link";
import type { EmailOtpType } from "@supabase/supabase-js";
import { explainAuthError } from "@/lib/auth-errors";
import { createClient } from "@/lib/supabase/client";
import { AuthTitle } from "./auth-title";
import { FormError, SubmitButton } from "./fields";

/**
 * Finishes an email link. It waits for a click on purpose: some email apps open
 * links by themselves to check them, which would use up the one-time code.
 */
export function ConfirmButton({
  tokenHash,
  type,
  next,
}: {
  tokenHash: string;
  type: EmailOtpType;
  next: string;
}) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string>();

  async function confirm(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    const { error } = await createClient().auth.verifyOtp({ token_hash: tokenHash, type });
    if (error) {
      setError(explainAuthError(error));
      setPending(false);
      return;
    }
    // replace, so the Back button can't return to a used link.
    location.replace(next);
  }

  if (error) {
    return (
      <div className="space-y-4">
        <AuthTitle>That link didn&apos;t work</AuthTitle>
        <FormError>{error}</FormError>
        <p className="leading-relaxed">
          Already confirmed?{" "}
          <Link href="/login" className="font-medium underline underline-offset-2">
            Log in
          </Link>
          . Resetting your password?{" "}
          <Link href="/forgot-password" className="font-medium underline underline-offset-2">
            Get a new link
          </Link>
          .
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={confirm}>
      <AuthTitle>One more click</AuthTitle>
      <SubmitButton pending={pending}>
        {type === "recovery" ? "Choose a new password" : "Confirm my email"}
      </SubmitButton>
    </form>
  );
}

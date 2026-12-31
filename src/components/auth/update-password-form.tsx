"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { explainAuthError } from "@/lib/auth-errors";
import { createClient } from "@/lib/supabase/client";
import { AuthTitle } from "./auth-title";
import { FormError, PasswordField, SubmitButton } from "./fields";

export function UpdatePasswordForm() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string>();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const password = String(new FormData(event.currentTarget).get("password"));
    setPending(true);
    setError(undefined);

    const { error } = await createClient().auth.updateUser({ password });
    if (error) {
      setError(explainAuthError(error));
      setPending(false);
      return;
    }
    toast.success("Your password is changed.");
    router.push("/dashboard");
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      <AuthTitle>Choose a new password</AuthTitle>
      <PasswordField label="New password" isNew />
      <FormError>{error}</FormError>
      <SubmitButton pending={pending}>Save my new password</SubmitButton>
    </form>
  );
}

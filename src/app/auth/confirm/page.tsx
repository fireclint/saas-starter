import type { Metadata } from "next";
import { redirect } from "next/navigation";
import type { EmailOtpType } from "@supabase/supabase-js";
import { AuthPage } from "@/components/auth/auth-page";
import { ConfirmButton } from "@/components/auth/confirm-button";
import { safeNext } from "@/lib/url";

export const metadata: Metadata = { title: "One more click", robots: { index: false } };

/**
 * Where links from our own email templates (supabase/templates) land. Unlike
 * the default Supabase emails, these work on any device.
 */
export default async function ConfirmPage({ searchParams }: PageProps<"/auth/confirm">) {
  const { token_hash: tokenHash, type, next } = await searchParams;
  if (typeof tokenHash !== "string" || (type !== "email" && type !== "recovery")) {
    redirect("/login?message=link-expired");
  }

  return (
    <AuthPage>
      <ConfirmButton
        tokenHash={tokenHash}
        type={type satisfies EmailOtpType}
        next={type === "recovery" ? "/update-password" : safeNext(String(next ?? ""))}
      />
    </AuthPage>
  );
}

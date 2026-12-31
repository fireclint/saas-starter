import type { Metadata } from "next";
import { AuthPage } from "@/components/auth/auth-page";
import { UpdatePasswordForm } from "@/components/auth/update-password-form";
import { services } from "@/config/services";
import { requireUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Choose a new password" };

export default async function UpdatePasswordPage() {
  // The link in the reset email logs people in first, then sends them here.
  if (services.supabase) await requireUser();

  return (
    <AuthPage>
      <UpdatePasswordForm />
    </AuthPage>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { AuthPage } from "@/components/auth/auth-page";
import { ForgotPasswordForm } from "@/components/auth/forgot-password-form";

export const metadata: Metadata = { title: "Reset your password" };

export default async function ForgotPasswordPage({ searchParams }: PageProps<"/forgot-password">) {
  const { message } = await searchParams;

  return (
    <AuthPage
      notice={
        message === "new-link"
          ? "That link didn't work. It may have expired, or you opened it in a different browser. Get a new one here and open it in this browser."
          : undefined
      }
      footer={
        <Link href="/login" className="font-medium text-foreground underline underline-offset-2">
          Back to log in
        </Link>
      }
    >
      <ForgotPasswordForm />
    </AuthPage>
  );
}

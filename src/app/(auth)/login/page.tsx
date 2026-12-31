import type { Metadata } from "next";
import Link from "next/link";
import { AuthPage } from "@/components/auth/auth-page";
import { LoginForm } from "@/components/auth/login-form";
import { safeNext } from "@/lib/url";

export const metadata: Metadata = { title: "Log in" };

/** Short notes other pages can send people here with, as /login?message=... */
const notices: Record<string, string> = {
  confirmed: "Your email is confirmed. Log in to continue.",
  "link-expired":
    "That link has expired or was already used. Log in, or sign up again to get a new one.",
  cancelled: "Google login was cancelled. Try again or use your email.",
  failed: "We couldn't log you in. Please try again.",
};

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { next, message } = await searchParams;
  const signup = next ? `/signup?next=${encodeURIComponent(String(next))}` : "/signup";

  return (
    <AuthPage
      notice={notices[String(message)]}
      footer={
        <>
          New here?{" "}
          <Link href={signup} className="font-medium text-foreground underline underline-offset-2">
            Create an account
          </Link>
        </>
      }
    >
      <LoginForm next={safeNext(String(next ?? ""))} />
    </AuthPage>
  );
}

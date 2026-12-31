import type { Metadata } from "next";
import Link from "next/link";
import { AuthPage } from "@/components/auth/auth-page";
import { SignupForm } from "@/components/auth/signup-form";
import { safeNext } from "@/lib/url";

export const metadata: Metadata = { title: "Create your account" };

export default async function SignupPage({ searchParams }: PageProps<"/signup">) {
  const { next } = await searchParams;
  const login = next ? `/login?next=${encodeURIComponent(String(next))}` : "/login";

  return (
    <AuthPage
      footer={
        <>
          Already have an account?{" "}
          <Link href={login} className="font-medium text-foreground underline underline-offset-2">
            Log in
          </Link>
        </>
      }
    >
      <SignupForm next={safeNext(String(next ?? ""))} />
    </AuthPage>
  );
}

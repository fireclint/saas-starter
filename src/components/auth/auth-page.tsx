import Link from "next/link";
import { services } from "@/config/services";
import { site } from "@/config/site";
import { Words } from "@/components/words";
import { AuthTitle } from "./auth-title";

/** The frame around login, signup and password pages. */
export function AuthPage({
  notice,
  footer,
  children,
}: {
  notice?: string;
  footer?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <main className="flex flex-1 flex-col items-center bg-muted px-4 py-10 sm:justify-center">
      <Link href="/" className="mb-8 font-heading text-xl font-semibold tracking-tight">
        <Words>{site.name}</Words>
      </Link>
      <div className="w-full max-w-md rounded-2xl border bg-card p-6 sm:p-8">
        {notice && (
          <p role="status" className="mb-6 rounded-lg bg-secondary p-3 text-sm leading-relaxed">
            {notice}
          </p>
        )}
        {services.supabase ? children : <ConnectSupabase />}
      </div>
      {services.supabase && footer && (
        <p className="mt-6 text-sm text-muted-foreground">{footer}</p>
      )}
    </main>
  );
}

/** Shown in place of the login form until Supabase is connected. */
function ConnectSupabase() {
  if (process.env.NODE_ENV !== "development") {
    return (
      <>
        <AuthTitle>Not open yet</AuthTitle>
        <p className="leading-relaxed">You can&apos;t log in yet. Please check back soon.</p>
      </>
    );
  }
  return (
    <div className="space-y-3 leading-relaxed">
      <AuthTitle>Connect Supabase first</AuthTitle>
      <p>Login needs Supabase, and it isn&apos;t connected yet.</p>
      <p>
        Ask your AI to <b className="font-semibold">connect Supabase</b>, or follow{" "}
        <Link
          href="/guide#step-3-login-database-and-files"
          className="font-medium underline underline-offset-4"
        >
          step 3 in the setup guide
        </Link>
        . It&apos;s free.
      </p>
    </div>
  );
}

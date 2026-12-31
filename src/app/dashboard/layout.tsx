import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { FirstVisit } from "@/components/dashboard/first-visit";
import { LogoutButton } from "@/components/dashboard/logout-button";
import { Nav } from "@/components/dashboard/nav";
import { Identify } from "@/components/tracking/identify";
import { Words } from "@/components/words";
import { services } from "@/config/services";
import { site } from "@/config/site";
import { getProfile } from "@/lib/account/profile";
import { requireUser } from "@/lib/auth";

export const metadata: Metadata = {
  title: { default: "Dashboard", template: `%s | Dashboard` },
  robots: { index: false },
};

export default async function DashboardLayout({ children }: LayoutProps<"/dashboard">) {
  if (!services.supabase) redirect("/login");
  const [user, profile] = await Promise.all([requireUser(), getProfile()]);

  return (
    <>
      <header className="border-b">
        <div className="page-width">
          <div className="flex h-16 items-center justify-between gap-4">
            <Link href="/dashboard" className="font-heading text-lg font-semibold tracking-tight">
              <Words>{site.name}</Words>
            </Link>
            <LogoutButton />
          </div>
          <Nav />
        </div>
      </header>
      <main className="page-width flex-1 py-10">{children}</main>
      <Identify userId={user.id} />
      {profile.isFirstVisit && <FirstVisit />}
    </>
  );
}

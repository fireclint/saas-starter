import Link from "next/link";
import { Words } from "@/components/words";
import { site } from "@/config/site";
import { HeaderActions } from "./header-actions";

export function Header() {
  return (
    <header className="page-width flex h-18 items-center justify-between gap-6">
      <Link href="/" className="font-heading text-xl font-semibold tracking-tight">
        <Words>{site.name}</Words>
      </Link>
      <nav aria-label="Main" className="flex items-center gap-1 sm:gap-2">
        <Link href="/pricing" className="nav-link">
          Pricing
        </Link>
        <Link href="/#questions" className="nav-link hidden sm:inline-flex">
          Questions
        </Link>
        <HeaderActions />
      </nav>
    </header>
  );
}

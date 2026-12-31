"use client";

import Link from "next/link";
import { LinkButton } from "@/components/link-button";
import { useLooksLoggedIn } from "@/lib/use-looks-logged-in";

export function HeaderActions() {
  const loggedIn = useLooksLoggedIn();

  if (loggedIn) {
    return (
      <LinkButton href="/dashboard" className="ml-1">
        Dashboard
      </LinkButton>
    );
  }
  return (
    <>
      <Link href="/login" className="nav-link">
        Log in
      </Link>
      <LinkButton href="/signup" className="ml-1 hidden sm:inline-flex">
        Sign up
      </LinkButton>
    </>
  );
}

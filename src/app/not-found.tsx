import type { Metadata } from "next";
import { LinkButton } from "@/components/link-button";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <main className="page-width flex flex-1 flex-col items-start justify-center py-20">
      <h1 className="section-heading">We can&apos;t find that page</h1>
      <p className="mt-4 text-lg text-muted-foreground">
        The link may be old, or the address may have a typo.
      </p>
      <LinkButton href="/" size="lg" className="mt-8">
        Go to the home page
      </LinkButton>
    </main>
  );
}

"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { getPostHog } from "@/lib/tracking/client";

/** Shown when a page breaks. The error also goes to PostHog, if it's on. */
export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
    getPostHog()?.then((client) => client.captureException(error));
  }, [error]);

  return (
    <main className="page-width flex flex-1 flex-col items-start justify-center py-20">
      <h1 className="section-heading">Something broke on our side</h1>
      <p className="mt-4 max-w-[46ch] text-lg text-muted-foreground">
        Try again. If it keeps happening, email us and say what you were doing.
      </p>
      {process.env.NODE_ENV === "development" && error instanceof Error && (
        <pre className="mt-6 max-w-full overflow-x-auto rounded-lg bg-muted p-4 text-sm whitespace-pre-wrap">
          {error.message}
        </pre>
      )}
      <Button size="lg" onClick={() => retry()} className="mt-8">
        Try again
      </Button>
    </main>
  );
}

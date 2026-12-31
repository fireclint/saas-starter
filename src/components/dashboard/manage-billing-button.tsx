"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { openBillingPortal } from "@/lib/billing/actions";

export function ManageBillingButton({ children }: { children: React.ReactNode }) {
  const [pending, startTransition] = useTransition();

  function open() {
    startTransition(async () => {
      const result = await openBillingPortal();
      if (!result) return;
      if ("error" in result) toast.error(result.error);
      else window.location.assign(result.url);
    });
  }

  return (
    <Button variant="outline" onClick={open} disabled={pending}>
      {children}
    </Button>
  );
}

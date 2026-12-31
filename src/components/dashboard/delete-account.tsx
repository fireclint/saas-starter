"use client";

import { useActionState, useEffect, useState } from "react";
import { FormError } from "@/components/auth/fields";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { deleteAccount } from "@/lib/account/actions";
import { createClient } from "@/lib/supabase/client";
import { forgetUser } from "@/lib/tracking/client";

export function DeleteAccount({ isPaying }: { isPaying: boolean }) {
  const [open, setOpen] = useState(false);
  const [result, submit, pending] = useActionState(deleteAccount, null);
  const deleted = result?.ok === true;

  useEffect(() => {
    if (!deleted) return;
    // The account is gone. Clear the leftover login, then load the home page fresh.
    void createClient()
      .auth.signOut({ scope: "local" })
      .then(forgetUser)
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      .finally(() => location.assign("/"));
  }, [deleted]);

  if (!open) {
    return (
      <>
        <p className="mb-4 leading-relaxed">
          This removes your account, scripts and files for good.
          {isPaying && " It also cancels your plan right away, with no refund for unused time."}
        </p>
        <Button variant="destructive" onClick={() => setOpen(true)}>
          Delete my account
        </Button>
      </>
    );
  }

  return (
    <form action={submit} className="space-y-3">
      <Label htmlFor="confirm" className="leading-relaxed">
        Type “delete” to confirm. You can&apos;t undo this.
      </Label>
      <Input id="confirm" name="confirm" autoComplete="off" required className="max-w-60" />
      <FormError>{result && !result.ok ? result.message : null}</FormError>
      <div className="flex gap-2 pt-1">
        <Button type="submit" variant="destructive" disabled={pending || deleted}>
          {pending || deleted ? "Deleting" : "Delete my account"}
        </Button>
        <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
          Keep my account
        </Button>
      </div>
    </form>
  );
}

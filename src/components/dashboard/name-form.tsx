"use client";

import { useActionState } from "react";
import { FormError } from "@/components/auth/fields";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { updateName } from "@/lib/account/actions";

export function NameForm({ name }: { name: string }) {
  const [result, save, pending] = useActionState(updateName, null);

  return (
    <form action={save} className="space-y-3">
      <div className="flex flex-col gap-3 sm:flex-row">
        <Input
          name="name"
          aria-label="Your name"
          autoComplete="name"
          required
          maxLength={120}
          defaultValue={name}
          key={name}
        />
        <Button type="submit" disabled={pending} className="h-11">
          Save
        </Button>
      </div>
      {result?.ok && !pending && (
        <p role="status" className="text-sm text-muted-foreground">
          Saved.
        </p>
      )}
      <FormError>{result && !result.ok ? result.message : null}</FormError>
    </form>
  );
}

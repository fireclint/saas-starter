"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";
import { forgetUser } from "@/lib/tracking/client";

export function LogoutButton() {
  const [pending, setPending] = useState(false);

  async function logOut() {
    setPending(true);
    // "local" logs out this browser only, not their other devices.
    await createClient().auth.signOut({ scope: "local" });
    await forgetUser();
    // A full page load on purpose. It clears everything about them from memory.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    location.assign("/");
  }

  return (
    <Button variant="ghost" onClick={logOut} disabled={pending} className="-mr-4">
      Log out
    </Button>
  );
}

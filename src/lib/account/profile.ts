import "server-only";
import { cache } from "react";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

/** The current person's name, and whether this is their first visit. */
export const getProfile = cache(async () => {
  const user = await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("full_name, welcomed_at")
    .eq("id", user.id)
    .maybeSingle();

  // PGRST205 means the table isn't there yet.
  if (error?.code === "PGRST205") {
    throw new Error(
      "Your database is empty. Run the migration in supabase/migrations (step 3 in SETUP.md), then reload.",
    );
  }
  if (error) throw new Error(`Could not load the profile: ${error.message}`);
  return { fullName: data?.full_name ?? "", isFirstVisit: !data?.welcomed_at };
});

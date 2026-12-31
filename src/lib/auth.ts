import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { services } from "@/config/services";
import { createClient } from "@/lib/supabase/server";

export type CurrentUser = { id: string; email: string };

/** Who is logged in, or null. Checks that the login is genuine. */
export const getUser = cache(async (): Promise<CurrentUser | null> => {
  if (!services.supabase) return null;
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims?.sub) return null;
  return { id: data.claims.sub, email: data.claims.email ?? "" };
});

/** Who is logged in. Sends everyone else to the login page. Call this in every private page and action. */
export async function requireUser(): Promise<CurrentUser> {
  const user = await getUser();
  if (!user) redirect("/login");
  return user;
}

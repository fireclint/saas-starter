import { createBrowserClient } from "@supabase/ssr";
import type { Database } from "./database.types";

/** Supabase for the browser. Access rules in the database decide what it can see. */
export function createClient() {
  return createBrowserClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
  );
}

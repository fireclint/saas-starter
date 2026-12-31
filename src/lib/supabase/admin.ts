import "server-only";
import { createClient } from "@supabase/supabase-js";
import { secrets } from "@/lib/env";
import type { Database } from "./database.types";

/**
 * Supabase with full power. It skips every access rule, so always filter by the
 * right user id yourself. Use it only for things people must not do themselves,
 * like saving what Stripe says or counting AI usage.
 */
export function createAdminClient() {
  return createClient<Database>(process.env.NEXT_PUBLIC_SUPABASE_URL!, secrets.supabaseSecretKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}

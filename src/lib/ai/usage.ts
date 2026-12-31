import "server-only";
import { plans } from "@/config/site";
import { requireUser } from "@/lib/auth";
import { getPlan } from "@/lib/billing/subscription";
import { createClient } from "@/lib/supabase/server";

/** How many scripts the current person used this month, and how many they get. */
export async function getAiUsage(): Promise<{ used: number; limit: number }> {
  const [user, plan, supabase] = await Promise.all([requireUser(), getPlan(), createClient()]);
  const month = `${new Date().toISOString().slice(0, 7)}-01`;
  const { data, error } = await supabase
    .from("ai_usage")
    .select("used")
    .eq("user_id", user.id)
    .eq("month", month)
    .maybeSingle();
  if (error) throw new Error(`Could not load AI usage: ${error.message}`);
  return { used: data?.used ?? 0, limit: plans[plan].limits.adScriptsPerMonth };
}

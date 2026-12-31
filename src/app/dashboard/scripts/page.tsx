import type { Metadata } from "next";
import { ScriptWriter } from "@/components/dashboard/script-writer";
import { SavedScripts } from "@/components/dashboard/saved-scripts";
import { Usage } from "@/components/dashboard/usage";
import { getAiUsage } from "@/lib/ai/usage";
import { getPlan } from "@/lib/billing/subscription";
import { serverServices } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Ad scripts" };

export default async function ScriptsPage() {
  const [usage, plan, supabase] = await Promise.all([getAiUsage(), getPlan(), createClient()]);
  // No user filter needed: the database only ever returns your own rows.
  const { data: scripts, error } = await supabase
    .from("ad_scripts")
    .select("id, product, audience, content, created_at")
    .order("created_at", { ascending: false })
    .limit(50);
  if (error) throw new Error(`Could not load scripts: ${error.message}`);

  return (
    <div className="space-y-14">
      <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-4xl font-semibold tracking-tight">Ad scripts</h1>
          <p className="mt-2 text-muted-foreground">Say what you sell. Claude writes the ad.</p>
        </div>
        <div className="w-full sm:w-64">
          <Usage {...usage} />
        </div>
      </div>
      <ScriptWriter
        isOn={serverServices.claude && serverServices.database}
        isUsedUp={usage.used >= usage.limit}
        canUpgrade={plan === "free"}
      />
      <SavedScripts scripts={scripts} />
    </div>
  );
}

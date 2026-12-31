import Link from "next/link";
import { PaymentWarning } from "@/components/dashboard/payment-warning";
import { Usage } from "@/components/dashboard/usage";
import { LinkButton } from "@/components/link-button";
import { files, plans } from "@/config/site";
import { getProfile } from "@/lib/account/profile";
import { getAiUsage } from "@/lib/ai/usage";
import { requireUser } from "@/lib/auth";
import { getPlan } from "@/lib/billing/subscription";
import { createClient } from "@/lib/supabase/server";

export default async function DashboardPage() {
  const [user, profile, plan, usage, supabase] = await Promise.all([
    requireUser(),
    getProfile(),
    getPlan(),
    getAiUsage(),
    createClient(),
  ]);
  const { data: stored } = await supabase.storage.from("files").list(user.id);
  const firstName = profile.fullName.split(" ")[0];

  return (
    <div className="space-y-10">
      <PaymentWarning />
      <h1 className="text-4xl font-semibold tracking-tight">
        {firstName ? `Hi, ${firstName}` : "Hi there"}
      </h1>

      <div className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
        <section className="flex flex-col items-start rounded-2xl bg-foreground p-6 text-background sm:p-10">
          <h2 className="text-3xl leading-tight font-semibold tracking-tight">
            Write your next video ad
          </h2>
          <p className="mt-3 mb-8 max-w-[46ch] leading-relaxed opacity-75">
            Say what you sell and who it&apos;s for. You get a script for a 30 second ad, with what
            to say and what to show.
          </p>
          <LinkButton href="/dashboard/scripts" variant="inverted" size="lg" className="mt-auto">
            Write a script
          </LinkButton>
        </section>

        <section className="flex flex-col divide-y rounded-2xl border px-6 *:flex-1">
          <div className="content-center py-5">
            <Usage {...usage} />
          </div>
          <Row label="Plan" value={plans[plan].name}>
            {plan === "free" && (
              <Link href="/pricing" className="font-medium underline underline-offset-2">
                Upgrade
              </Link>
            )}
          </Row>
          <Row label="Files" value={`${stored?.length ?? 0} of ${files.maxCount}`}>
            <Link href="/dashboard/files" className="font-medium underline underline-offset-2">
              Open
            </Link>
          </Row>
        </section>
      </div>
    </div>
  );
}

function Row(props: { label: string; value: string; children?: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 py-5 text-sm">
      <p>
        <span className="text-muted-foreground">{props.label}</span>{" "}
        <span className="font-medium">{props.value}</span>
      </p>
      {props.children}
    </div>
  );
}

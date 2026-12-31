import type { Metadata } from "next";
import { DeleteAccount } from "@/components/dashboard/delete-account";
import { LocalDate } from "@/components/dashboard/local-date";
import { ManageBillingButton } from "@/components/dashboard/manage-billing-button";
import { NameForm } from "@/components/dashboard/name-form";
import { PaymentWarning } from "@/components/dashboard/payment-warning";
import { LinkButton } from "@/components/link-button";
import { plans } from "@/config/site";
import { getProfile } from "@/lib/account/profile";
import { requireUser } from "@/lib/auth";
import { getPlan, getSubscription } from "@/lib/billing/subscription";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const [user, profile, plan, subscription] = await Promise.all([
    requireUser(),
    getProfile(),
    getPlan(),
    getSubscription(),
  ]);

  return (
    <div className="max-w-3xl space-y-8">
      <h1 className="text-4xl font-semibold tracking-tight">Settings</h1>
      <PaymentWarning />

      <Section title="Your name">
        <NameForm name={profile.fullName} />
      </Section>

      <Section title="Login">
        <p className="ph-no-capture break-words">{user.email}</p>
        <LinkButton href="/update-password" variant="outline" className="mt-4">
          Change password
        </LinkButton>
      </Section>

      <Section title="Plan">
        <p className="mb-4 leading-relaxed">
          You&apos;re on <b className="font-semibold">{plans[plan].name}</b>
          {/* No price here: people who joined before a price change still pay the old one. */}
          {subscription &&
            `, paid ${subscription.billing_interval === "year" ? "yearly" : "monthly"}`}
          .{" "}
          {subscription?.cancel_at ? (
            <>
              It ends on <LocalDate value={subscription.cancel_at} /> and won&apos;t renew.
            </>
          ) : subscription?.current_period_end && subscription.status === "trialing" ? (
            <>
              Your free trial ends on <LocalDate value={subscription.current_period_end} />. After
              that you pay, unless you cancel.
            </>
          ) : (
            subscription?.current_period_end && (
              <>
                It renews on <LocalDate value={subscription.current_period_end} />.
              </>
            )
          )}
        </p>
        {subscription ? (
          <ManageBillingButton>Manage billing</ManageBillingButton>
        ) : (
          <LinkButton href="/pricing">Upgrade</LinkButton>
        )}
      </Section>

      <Section title="Delete account">
        <DeleteAccount isPaying={Boolean(subscription)} />
      </Section>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="grid gap-4 border-t pt-8 sm:grid-cols-[12rem_1fr]">
      <h2 className="text-lg font-semibold">{title}</h2>
      <div>{children}</div>
    </section>
  );
}

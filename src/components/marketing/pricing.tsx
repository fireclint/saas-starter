"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CheckIcon, LoaderCircleIcon } from "lucide-react";
import { cn } from "cn";
import { toast } from "sonner";
import { LinkButton } from "@/components/link-button";
import { Button } from "@/components/ui/button";
import { Words } from "@/components/words";
import { billing, paidPlan, plans, type BillingInterval, type Plan } from "@/config/site";
import { startCheckout } from "@/lib/billing/actions";
import { formatPrice } from "@/lib/billing/prices";
import { track } from "@/lib/tracking/client";
import { useLooksLoggedIn } from "@/lib/use-looks-logged-in";

const paid = plans[paidPlan];
const prices = paid.prices!;
const yearlySavings = prices.month * 12 - prices.year;

export function Pricing() {
  const [interval, setInterval] = useState<BillingInterval>("month");
  const [pending, startTransition] = useTransition();
  const loggedIn = useLooksLoggedIn();
  const router = useRouter();

  function buy() {
    if (!loggedIn) {
      router.push("/signup?next=/pricing");
      return;
    }
    startTransition(async () => {
      const result = await startCheckout(interval);
      // Nothing comes back when the server already sent them somewhere else.
      if (!result) return;
      if ("error" in result) {
        toast.error(result.error);
        return;
      }
      track("begin_checkout", {
        value: prices[interval],
        currency: billing.currency.toUpperCase(),
        plan: paidPlan,
        interval,
      });
      window.location.assign(result.url);
    });
  }

  return (
    <div>
      <div
        role="group"
        aria-label="Billing period"
        className="mb-6 inline-flex rounded-lg bg-secondary p-1"
      >
        {(["month", "year"] as const).map((option) => (
          <button
            key={option}
            type="button"
            aria-pressed={interval === option}
            onClick={() => setInterval(option)}
            className={cn(
              "rounded-md px-4 py-2 text-sm font-medium text-muted-foreground transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
              interval === option && "bg-background text-foreground shadow-xs",
            )}
          >
            {option === "month" ? "Monthly" : "Yearly"}
            {option === "year" && yearlySavings > 0 && (
              <span className="font-normal"> (save {formatPrice(yearlySavings)})</span>
            )}
          </button>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <PlanCard plan={plans.free} price={formatPrice(0)} per="forever">
          <LinkButton
            href={loggedIn ? "/dashboard" : "/signup"}
            variant="outline"
            size="lg"
            className="w-full"
          >
            {loggedIn ? "Open your dashboard" : "Start free"}
          </LinkButton>
        </PlanCard>

        <PlanCard
          plan={paid}
          price={formatPrice(prices[interval])}
          per={interval === "month" ? "a month" : "a year"}
          highlighted
        >
          {billing.trialDays > 0 && (
            <p className="mb-4 text-sm text-muted-foreground">
              Your card is charged after {billing.trialDays} days unless you cancel. One free trial
              per person.
            </p>
          )}
          <Button onClick={buy} disabled={pending} size="lg" className="w-full">
            {pending && <LoaderCircleIcon className="animate-spin" />}
            {billing.trialDays > 0
              ? `Try it free for ${billing.trialDays} days`
              : `Get ${paid.name}`}
          </Button>
        </PlanCard>
      </div>
    </div>
  );
}

function PlanCard({
  plan,
  price,
  per,
  highlighted = false,
  children,
}: {
  plan: Plan;
  price: string;
  per: string;
  highlighted?: boolean;
  children: React.ReactNode;
}) {
  return (
    <section
      className={cn(
        "flex flex-col rounded-2xl border p-6 sm:p-8",
        highlighted && "border-2 border-primary",
      )}
    >
      <h3 className="text-xl font-semibold">{plan.name}</h3>
      <p className="mt-1 text-muted-foreground">
        <Words>{plan.description}</Words>
      </p>
      <p className="mt-6 flex items-baseline gap-2">
        <span className="font-heading text-5xl font-semibold tracking-tight tabular-nums">
          {price}
        </span>
        <span className="text-muted-foreground">{per}</span>
      </p>
      <ul className="mt-6 mb-8 space-y-3">
        {plan.features.map((feature) => (
          <li key={feature} className="flex gap-3">
            <CheckIcon aria-hidden className="mt-0.5 size-5 shrink-0 text-primary" />
            <span>
              <Words>{feature}</Words>
            </span>
          </li>
        ))}
      </ul>
      <div className="mt-auto">{children}</div>
    </section>
  );
}

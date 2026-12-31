import { ManageBillingButton } from "@/components/dashboard/manage-billing-button";
import { getSubscription } from "@/lib/billing/subscription";

/** Shows when a renewal failed and Stripe is still retrying the card. */
export async function PaymentWarning() {
  const subscription = await getSubscription();
  if (subscription?.status !== "past_due") return null;

  return (
    <div
      role="alert"
      className="flex flex-col items-start gap-4 rounded-2xl border border-destructive/40 bg-destructive/5 p-5 sm:flex-row sm:items-center sm:justify-between"
    >
      <p>
        <b className="font-semibold">Your last payment didn&apos;t go through.</b> Update your card
        to keep your plan.
      </p>
      <ManageBillingButton>Update my card</ManageBillingButton>
    </div>
  );
}

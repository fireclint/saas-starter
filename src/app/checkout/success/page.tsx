import type { Metadata } from "next";
import { redirect } from "next/navigation";
import type Stripe from "stripe";
import { Sale } from "@/components/tracking/sale";
import { LinkButton } from "@/components/link-button";
import { paidPlan, plans } from "@/config/site";
import { requireUser } from "@/lib/auth";
import { getStripe } from "@/lib/billing/stripe";
import { completeCheckout, describeSale } from "@/lib/billing/sync";
import { serverServices } from "@/lib/env";

export const metadata: Metadata = { title: "Thank you", robots: { index: false } };

/**
 * Stripe sends people here after they pay. We ask Stripe directly whether they
 * did, so the new plan is ready even if the webhook is a few seconds behind.
 */
export default async function SuccessPage({ searchParams }: PageProps<"/checkout/success">) {
  const { session_id: sessionId } = await searchParams;
  const user = await requireUser();
  if (typeof sessionId !== "string" || !serverServices.stripe || !serverServices.database) {
    redirect("/dashboard");
  }

  const session = await loadSession(sessionId);
  // Only the person who paid may use this page.
  if (!session || session.client_reference_id !== user.id) redirect("/dashboard");
  if (session.status !== "complete") redirect("/pricing");

  let isReady = true;
  try {
    await completeCheckout(session);
  } catch (error) {
    // They paid, so never show an error. The webhook will finish the job.
    console.error("[billing] The thank-you page could not update the plan:", error);
    isReady = false;
  }

  return (
    <main className="page-width flex flex-1 flex-col items-start justify-center py-20">
      <h1 className="section-heading sm:text-7xl">You&apos;re on {plans[paidPlan].name}</h1>
      <p className="mt-6 max-w-[46ch] text-lg leading-relaxed text-muted-foreground">
        {isReady
          ? `Thanks for upgrading. You now get ${plans[paidPlan].limits.adScriptsPerMonth} ad scripts a month.`
          : "Thanks for upgrading. Your payment went through, and your new limits will be on in a minute."}
      </p>
      <LinkButton href="/dashboard" size="lg" className="mt-10">
        Open your dashboard
      </LinkButton>
      <Sale
        id={session.id}
        {...describeSale(session)}
        serverReportsGa4={serverServices.ga4Server}
      />
    </main>
  );
}

async function loadSession(id: string): Promise<Stripe.Checkout.Session | null> {
  try {
    return await getStripe().checkout.sessions.retrieve(id);
  } catch (error) {
    console.error("[billing] Could not load the checkout:", error);
    return null;
  }
}

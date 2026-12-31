import type { Metadata } from "next";
import { Pricing } from "@/components/marketing/pricing";
import { plans } from "@/config/site";

export const metadata: Metadata = {
  title: "Pricing",
  description: `Start free. ${plans.pro.description}`,
};

export default function PricingPage() {
  return (
    <section className="page-width pt-10 pb-24 sm:pt-20">
      <h1 className="section-heading mb-4 sm:text-6xl">Pricing</h1>
      <p className="mb-10 max-w-[48ch] text-lg text-muted-foreground">
        Start free. Upgrade when you need more, and cancel any time.
      </p>
      <h2 className="sr-only">Plans</h2>
      <Pricing />
    </section>
  );
}

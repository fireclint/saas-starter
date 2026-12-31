import type { Metadata } from "next";
import { LegalPage } from "@/components/marketing/legal-page";
import { billing, paidPlan, plans, site } from "@/config/site";

export const metadata: Metadata = { title: "Terms" };

export default function TermsPage() {
  const plan = plans[paidPlan].name;
  return (
    <LegalPage
      title="Terms"
      intro={`These are the rules for using ${site.name}, run by ${site.company}. By making an account, you agree to them.`}
      sections={[
        {
          heading: "Your account",
          text: [
            "You must be at least [[18]] to sign up. Keep your password private. You're responsible for what happens in your account.",
          ],
        },
        {
          heading: "Paying and cancelling",
          text: [
            `${plan} renews by itself every month or year until you cancel. You can cancel in Settings, and you keep ${plan} until the end of the time you paid for.`,
            ...(billing.trialDays > 0
              ? [
                  `${plan} starts with ${billing.trialDays} free days, once per person. Your card is charged when they end, unless you cancel first.`,
                ]
              : []),
            "[[Say what your refund policy is. For example: email us within 14 days for a full refund.]]",
            "We'll email you before we change a price.",
          ],
        },
        {
          heading: "What you make and upload",
          text: [
            "It stays yours. You only give us permission to store it and process it so the app can work for you.",
            "Only upload things you have the right to use.",
          ],
        },
        {
          heading: "AI writing",
          text: [
            "AI can get things wrong. Read every script before you use it, and make sure each claim in your ad is true.",
          ],
        },
        {
          heading: "What's not allowed",
          text: [
            "Don't break the law, harm other people, or try to break, overload or copy the service. We may close accounts that do.",
          ],
        },
        {
          heading: "Our responsibility",
          text: [
            "We work hard to keep the service running, but we provide it as it is and can't promise it will never fail.",
            "[[Have a lawyer add the limits on liability that apply where you live.]]",
          ],
        },
        {
          heading: "The law and how to reach us",
          text: [
            `The laws of [[your state or country]] apply. Questions? Email ${site.supportEmail}.`,
          ],
        },
      ]}
    />
  );
}

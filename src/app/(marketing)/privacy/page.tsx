import type { Metadata } from "next";
import { LegalPage } from "@/components/marketing/legal-page";
import { anyTracking, services } from "@/config/services";
import { site } from "@/config/site";
import { serverServices } from "@/lib/env";

export const metadata: Metadata = { title: "Privacy policy" };

/** The list of companies follows .env.local, so it only names services you use. */
const companies = [
  services.supabase && "Supabase stores accounts, files and app data.",
  "Vercel runs the website.",
  serverServices.stripe && "Stripe takes payments.",
  serverServices.resend && "Resend delivers our emails.",
  serverServices.claude &&
    "Anthropic (Claude) writes ad scripts from the text you enter, and keeps that text for 30 days.",
  services.turnstile && "Cloudflare checks that signups are from real people.",
  services.ga4 && "Google Analytics counts visits, if you allow it.",
  services.posthog &&
    "PostHog shows us how the site is used, including recordings of visits with typed text hidden, if you allow it.",
  services.meta && "Meta (Facebook and Instagram) measures our ads, if you allow it.",
].filter((company): company is string => Boolean(company));

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy policy"
      intro={`This page explains what ${site.company} collects when you use ${site.name}, why, and what you can do about it.`}
      sections={[
        {
          heading: "What we collect",
          text: ["We collect what you give us, and a little about how you use the site."],
          list: [
            "Your name and email address.",
            "Your password, stored in a scrambled form we can't read.",
            "Files you upload, text you enter and scripts you create.",
            "Your plan and payment history. Card details go straight to Stripe, and we never see the full number.",
            ...(anyTracking
              ? [
                  "If you allow cookies: pages you visit, the device you use, and which ad brought you here.",
                ]
              : []),
          ],
        },
        {
          heading: "Why we use it",
          text: [
            "To run your account, take payments, send emails about your account, fix problems and keep the site safe.",
            ...(anyTracking
              ? ["If you allow it, we also use it to improve the site and to see which ads work."]
              : []),
          ],
        },
        {
          heading: "Who helps us",
          text: ["These companies handle data for us so the site can work:"],
          list: companies,
        },
        ...(anyTracking
          ? [
              {
                heading: "Cookies",
                text: [
                  "We need a few cookies to keep you logged in and remember your cookie choice.",
                  "Analytics and ad cookies are optional. You can change your mind any time with Cookie settings at the bottom of any page.",
                ],
              },
            ]
          : [
              {
                heading: "Cookies",
                text: ["We only use the cookies we need to keep you logged in."],
              },
            ]),
        {
          heading: "How long we keep it",
          text: [
            "We keep your data while you have an account. Delete your account in Settings and we remove your profile, files and scripts. We keep payment records for as long as tax law asks us to.",
          ],
        },
        {
          heading: "Your choices",
          text: [
            `You can ask to see, fix or delete your data, or ask how it's used. Email ${site.supportEmail} and we'll reply within [[30 days]].`,
          ],
        },
        {
          heading: "Changes",
          text: ["If we change this page in a way that matters, we'll email you first."],
        },
      ]}
    />
  );
}

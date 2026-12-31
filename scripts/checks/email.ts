import { Resend } from "resend";
import { couldNotReach, note, ok, problem, type Line } from "../lib/report";
import type { Settings } from "../lib/settings";

/** Free mailbox providers. Nobody but them can send from these. */
const MAILBOXES =
  /^(gmail|googlemail|yahoo|outlook|hotmail|live|icloud|me|aol|proton|protonmail)\./;

/** "Your App <hello@yourapp.com>" becomes "yourapp.com". */
export function emailDomain(from: string): string | null {
  return /@([a-z0-9.-]+\.[a-z]{2,})>?\s*$/i.exec(from)?.[1]?.toLowerCase() ?? null;
}

export async function checkEmail(settings: Settings, live: boolean): Promise<Line[]> {
  const key = settings.RESEND_API_KEY;
  if (!key) {
    return live
      ? [
          note(
            "Strangers can't sign up yet, because Supabase only emails your own team",
            "Connect Resend. That's step 6 in SETUP.md.",
          ),
        ]
      : [];
  }
  const domain = emailDomain(settings.EMAIL_FROM ?? "");
  if (!domain || domain === "yourdomain.com") {
    return [
      problem(
        "EMAIL_FROM still needs your address",
        'Set it to an address on your own domain, like "Your App <hello@yourapp.com>".',
      ),
    ];
  }
  if (MAILBOXES.test(domain)) {
    return [
      problem(
        `Resend can't send from ${domain}`,
        "Use an address on a domain you own, and add that domain in Resend.",
      ),
    ];
  }

  try {
    const { data, error } = await new Resend(key).domains.list();
    if (error?.name === "restricted_api_key") {
      return [
        note(
          "Resend accepted your key, but it can only send",
          `Check in Resend > Domains that ${domain} says Verified.`,
        ),
      ];
    }
    if (error)
      return [
        problem(
          "Resend didn't accept RESEND_API_KEY",
          "Make a new one in Resend > API Keys. It starts with re_.",
        ),
      ];
    if (domain === "resend.dev") {
      return [
        note(
          "Emails only reach your own address for now",
          "To email customers, add your domain in Resend > Domains and use it in EMAIL_FROM.",
        ),
      ];
    }
    const found = data.data.find((item) => item.name === domain);
    if (!found)
      return [
        problem(
          `${domain} isn't in your Resend account`,
          "Add it in Resend > Domains, or change EMAIL_FROM.",
        ),
      ];
    return found.status === "verified"
      ? [ok(`Emails go out from ${domain}`)]
      : [
          problem(
            `${domain} isn't verified yet (Resend says "${found.status}")`,
            "Add the DNS records Resend shows you. It can take an hour to notice them.",
          ),
        ];
  } catch (error) {
    return [couldNotReach("Resend", error)];
  }
}

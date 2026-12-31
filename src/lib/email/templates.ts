import { siteName } from "@/config/site";
import { siteUrl } from "@/lib/url";

export type Email = { subject: string; html: string; text: string };

/** Sent once, right after someone confirms their account. */
export function welcomeEmail(): Email {
  return build({
    subject: `Welcome to ${siteName}`,
    heading: "You're in",
    lines: [`Your ${siteName} account is ready. The best way to learn it is to try it once.`],
    button: { label: "Open your dashboard", path: "/dashboard" },
  });
}

/** Sent once, when someone starts paying. Stripe sends the receipt. */
export function paidEmail(planName: string): Email {
  return build({
    subject: `You're on ${planName}`,
    heading: `You're on ${planName}`,
    lines: [
      "Thanks for upgrading. Your new limits are already on.",
      "You can change your card, switch plans or cancel from your settings any time.",
    ],
    button: { label: "Open your dashboard", path: "/dashboard" },
  });
}

/** Sent when a renewal payment fails. */
export function paymentFailedEmail(): Email {
  return build({
    subject: "Your payment didn't go through",
    heading: "Your payment didn't go through",
    lines: [
      `We couldn't charge your card for ${siteName}. This usually means the card expired or the bank said no.`,
      "Update your card and we'll try again. You still have access for now.",
    ],
    button: { label: "Update your card", path: "/dashboard/settings" },
  });
}

function build(content: {
  subject: string;
  heading: string;
  lines: string[];
  button: { label: string; path: string };
}): Email {
  const url = siteUrl() + content.button.path;
  const paragraphs = content.lines
    .map((line) => `<p style="font-size:16px;line-height:1.6;margin:0 0 16px;">${escape(line)}</p>`)
    .join("");

  return {
    subject: content.subject,
    text: [content.heading, ...content.lines, `${content.button.label}: ${url}`].join("\n\n"),
    html: `<div style="font-family:-apple-system,'Segoe UI',Helvetica,Arial,sans-serif;max-width:480px;margin:0 auto;padding:32px 24px;color:#16181d;">
<h1 style="font-size:22px;line-height:1.3;margin:0 0 12px;">${escape(content.heading)}</h1>
${paragraphs}
<p style="margin:24px 0;"><a href="${escape(url)}" style="display:inline-block;background:#16181d;color:#ffffff;font-size:16px;font-weight:600;text-decoration:none;padding:12px 20px;border-radius:8px;">${escape(content.button.label)}</a></p>
<p style="font-size:14px;line-height:1.6;color:#5c6270;margin:0;">${escape(siteName)}</p>
</div>`,
  };
}

/** Keeps special characters from being read as HTML. */
function escape(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

import "server-only";
import { Resend } from "resend";
import { secrets, serverServices } from "@/lib/env";
import type { Email } from "./templates";

/**
 * Sends one email. If Resend is off, it prints the subject while you are
 * building and does nothing on your live site. It never throws, because a
 * failed email must not undo a signup or a payment.
 */
export async function sendEmail(input: {
  to: string;
  email: Email;
  /** Something unique to this message. Resend uses it to avoid sending twice. */
  key: string;
}): Promise<void> {
  if (!serverServices.resend) {
    if (process.env.NODE_ENV === "development") {
      console.info(`[email] Resend is off. Would send "${input.email.subject}" to ${input.to}`);
    }
    return;
  }
  try {
    const { error } = await new Resend(secrets.resendApiKey).emails.send(
      { from: secrets.emailFrom, to: input.to, ...input.email },
      { idempotencyKey: input.key },
    );
    if (error) console.error(`[email] "${input.email.subject}" was not sent:`, error.message);
  } catch (error) {
    console.error("[email] Resend could not be reached:", error);
  }
}

import type { AuthError } from "@supabase/supabase-js";

/**
 * Turns Supabase's login errors into something a customer can act on. Full list:
 * https://supabase.com/docs/guides/auth/debugging/error-codes
 */
export function explainAuthError(error: AuthError): string {
  switch (error.code) {
    case "invalid_credentials":
      return "That email and password don't match. Check them and try again.";
    case "email_not_confirmed":
      return "Confirm your email first. We sent you a link when you signed up.";
    case "user_already_exists":
    case "email_exists":
      return "You already have an account with this email. Log in instead.";
    case "weak_password":
      return "Pick a longer password that's harder to guess.";
    case "same_password":
      return "That's already your password. Pick a new one.";
    case "email_address_invalid":
    case "validation_failed":
      return "Check your email address and try again.";
    case "over_email_send_rate_limit":
      return "We've sent too many emails. Wait a few minutes and try again.";
    case "over_request_rate_limit":
      return "Too many tries. Wait a few minutes and try again.";
    case "captcha_failed":
      return "We couldn't check that you're human. Reload the page and try again.";
    case "signup_disabled":
      return "New signups are closed right now.";
    case "otp_expired":
      return "That link has expired or was already used.";
    case "session_not_found":
    case "session_expired":
      return "You've been logged out. Log in and try again.";
    case "email_address_not_authorized":
      // Supabase's built-in email only reaches your own team until you add Resend.
      return process.env.NODE_ENV === "development"
        ? "Supabase only emails your own team until you connect Resend. Sign up with the email you use for Supabase, or see “Emails to real people” in SETUP.md."
        : "We couldn't send the email. Please contact support.";
    default:
      console.error("[login]", error.code, error.message);
      return "Something went wrong. Please try again.";
  }
}

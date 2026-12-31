import { NextResponse, type NextRequest } from "next/server";
import { services } from "@/config/services";
import { createClient } from "@/lib/supabase/server";
import { safeNext } from "@/lib/url";

/** Where Supabase's email links and Google login send people back to. */
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const next = safeNext(params.get("next"));
  const isReset = next === "/update-password";
  const go = (path: string) => NextResponse.redirect(new URL(path, request.url));

  if (!services.supabase) return go("/login");

  if (params.has("error")) {
    if (isReset) return go("/forgot-password?message=new-link");
    const expired = params.get("error_code") === "otp_expired";
    return go(`/login?message=${expired ? "link-expired" : "cancelled"}`);
  }

  const code = params.get("code");
  if (!code) return go("/login?message=failed");

  const supabase = await createClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (!error) return go(next);

  // The code only works in the browser that asked for it. If someone signed up
  // on a laptop and clicked the link on a phone, their email is confirmed but
  // they still need to log in here.
  if (isReset) return go("/forgot-password?message=new-link");
  return go(`/login?message=confirmed&next=${encodeURIComponent(next)}`);
}

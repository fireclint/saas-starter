import { NextResponse, type NextRequest } from "next/server";
import { services } from "@/config/services";
import { REGION_COOKIE, regionFor } from "@/lib/tracking/consent";
import { updateSession } from "@/lib/supabase/session";

/** Runs before every page: keeps logins fresh and works out the visitor's cookie rules. */
export async function proxy(request: NextRequest) {
  const response = services.supabase
    ? await updateSession(request)
    : NextResponse.next({ request });

  // Vercel tells us the country. Anywhere else it is unknown, so we ask first.
  const region = regionFor(request.headers.get("x-vercel-ip-country"));
  if (request.cookies.get(REGION_COOKIE)?.value !== region) {
    response.cookies.set(REGION_COOKIE, region, {
      path: "/",
      sameSite: "lax",
      maxAge: 60 * 60 * 24,
    });
  }
  return response;
}

export const config = {
  matcher: [
    // Everything except Stripe's webhook, Next.js files, and files with an extension.
    "/((?!api/stripe/webhook|_next/static|_next/image|.*\\.[\\w]+$).*)",
  ],
};

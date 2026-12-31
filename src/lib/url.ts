/** Your site's address, with no slash at the end. */
export function siteUrl(): string {
  const chosen = process.env.NEXT_PUBLIC_SITE_URL;
  // On Vercel, ignore a localhost address left over from .env.example.
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  if (chosen && !(vercel && chosen.includes("localhost"))) return chosen.replace(/\/+$/, "");
  if (vercel) return `https://${vercel}`;
  return "http://localhost:3000";
}

/**
 * Cleans up a "send them here after login" address so it can only point at a
 * page on this site. Without this, a crafted link could log someone in and then
 * drop them on a look-alike site.
 */
export function safeNext(value: string | null | undefined, fallback = "/dashboard"): string {
  if (!value) return fallback;
  let path = value;

  // Supabase puts a full address in its emails. Accept it only if it is ours.
  if (/^https?:/i.test(path)) {
    let url: URL;
    try {
      url = new URL(path);
    } catch {
      return fallback;
    }
    if (url.origin !== new URL(siteUrl()).origin) return fallback;
    path = url.pathname.startsWith("/auth/")
      ? (url.searchParams.get("next") ?? "")
      : url.pathname + url.search;
  }

  const isLocalPath = path.startsWith("/") && !path.startsWith("//");
  const hasTricks = /[\\\u0000-\u001f]/.test(path);
  if (!isLocalPath || hasTricks || path === "/") return fallback;
  return path;
}

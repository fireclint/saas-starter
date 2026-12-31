import { getServerEvents } from "@/lib/tracking/server-log";

export const dynamic = "force-dynamic";

/** Feeds the developer panel while you build. Does not exist on your live site. */
export function GET() {
  if (process.env.NODE_ENV !== "development") return new Response("Not found", { status: 404 });
  return Response.json(getServerEvents());
}

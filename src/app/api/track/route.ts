import { after } from "next/server";
import { z } from "zod";
import { getUser } from "@/lib/auth";
import { browserEvents, type Outcome } from "@/lib/tracking/events";
import { getRequestConsent, getVisitorDetails } from "@/lib/tracking/request";
import { sendToMeta } from "@/lib/tracking/server";
import { logServerEvent } from "@/lib/tracking/server-log";
import { isSameOrigin } from "@/lib/request";

const Input = z.object({
  name: z.enum(browserEvents),
  id: z.uuid(),
  url: z.url().max(2000),
  params: z.object({
    value: z.number().nonnegative().max(1_000_000).optional(),
    currency: z.string().length(3).optional(),
    plan: z.string().max(40).optional(),
    interval: z.string().max(20).optional(),
  }),
});

/** The browser asks our server to send Meta a second copy that ad blockers can't stop. */
export async function POST(request: Request) {
  if (!isSameOrigin(request)) return new Response(null, { status: 403 });
  const input = Input.safeParse(await request.json().catch(() => null));
  if (!input.success) return new Response(null, { status: 400 });

  const event = input.data;
  const { marketing } = await getRequestConsent();
  // Read these now. They are gone once the response is sent.
  const [user, visitor] = marketing
    ? await Promise.all([getUser(), getVisitorDetails()])
    : [null, null];

  after(async () => {
    let outcome: Outcome = "no consent";
    if (visitor) {
      outcome = await sendToMeta({
        ...event,
        person: { ...visitor, id: user?.id, email: user?.email },
      });
    }
    logServerEvent({
      id: event.id,
      name: event.name,
      at: Date.now(),
      from: "server",
      params: event.params,
      deliveries: [{ to: "Meta", outcome }],
    });
  });

  return new Response(null, { status: 204 });
}

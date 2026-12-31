import Stripe from "stripe";
import { beforeEach, describe, expect, test, vi } from "vitest";

/**
 * The webhook is what turns a payment into a paid plan. If it trusted messages
 * that aren't from Stripe, anyone could give themselves the paid plan for free.
 */
const SECRET = "whsec_made_up_for_this_test";

const seen = new Set<string>();
const syncSubscription = vi.fn();
vi.mock("@/lib/billing/sync", () => ({ syncSubscription, completeCheckout: vi.fn() }));
vi.mock("@/lib/supabase/admin", () => ({
  createAdminClient: () => ({
    from: () => ({
      select: () => ({
        eq: (_: string, id: string) => ({
          maybeSingle: async () => ({ data: seen.has(id) ? { id } : null }),
        }),
      }),
      upsert: async ({ id }: { id: string }) => void seen.add(id),
    }),
  }),
}));

vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "http://localhost:54321");
vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "sb_publishable_made_up");
vi.stubEnv("SUPABASE_SECRET_KEY", "sb_secret_made_up");
vi.stubEnv("STRIPE_SECRET_KEY", "sk_test_made_up");
vi.stubEnv("STRIPE_WEBHOOK_SECRET", SECRET);
const { POST } = await import("@/app/api/stripe/webhook/route");

function message(id: string, signedWith = SECRET) {
  const payload = JSON.stringify({
    id,
    object: "event",
    type: "customer.subscription.updated",
    data: { object: { id: "sub_1", object: "subscription" } },
  });
  const signature = Stripe.webhooks.generateTestHeaderString({ payload, secret: signedWith });
  return new Request("http://localhost:3000/api/stripe/webhook", {
    method: "POST",
    headers: { "stripe-signature": signature },
    body: payload,
  });
}

beforeEach(() => {
  seen.clear();
  syncSubscription.mockReset();
});

describe("Stripe webhook", () => {
  test("turns away a message that isn't signed by Stripe", async () => {
    const response = await POST(message("evt_1", "whsec_someone_else"));
    expect(response.status).toBe(400);
    expect(syncSubscription).not.toHaveBeenCalled();
  });

  test("updates the plan when the message is real", async () => {
    const response = await POST(message("evt_1"));
    expect(response.status).toBe(200);
    expect(syncSubscription).toHaveBeenCalledWith("sub_1");
  });

  test("handles the same message only once", async () => {
    await POST(message("evt_1"));
    await POST(message("evt_1"));
    expect(syncSubscription).toHaveBeenCalledTimes(1);
  });

  test("asks Stripe to try again when something breaks", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    syncSubscription.mockRejectedValueOnce(new Error("database is down"));
    expect((await POST(message("evt_1"))).status).toBe(500);
    // Not marked as done, so the retry goes through.
    expect((await POST(message("evt_1"))).status).toBe(200);
  });
});

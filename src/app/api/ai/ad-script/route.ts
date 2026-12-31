import { z } from "zod";
import { plans } from "@/config/site";
import { explainAiError, streamAdScript } from "@/lib/ai/ad-script";
import { getUser } from "@/lib/auth";
import { getPlan } from "@/lib/billing/subscription";
import { serverServices } from "@/lib/env";
import { isSameOrigin } from "@/lib/request";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

/** Give Claude up to a minute before the host cuts the request off. */
export const maxDuration = 60;

const Input = z.object({
  product: z.string().trim().min(10, "Tell us a bit more about the product.").max(500),
  audience: z.string().trim().min(3, "Tell us who the ad is for.").max(300),
});

/** One line of the reply. The page reads these as they arrive. */
export type AdScriptMessage =
  | { type: "text"; text: string }
  | { type: "done"; used: number; limit: number; cutOff: boolean }
  | { type: "error"; message: string };

/**
 * Writes an ad script. The order matters, because every call costs you money:
 * check who they are, check the input, take a credit, and only then call Claude.
 */
export async function POST(request: Request) {
  if (!isSameOrigin(request)) return problem("Not allowed.", 403);
  if (!serverServices.claude || !serverServices.database) {
    return problem("The AI writer isn't switched on yet.", 503);
  }

  const user = await getUser();
  if (!user) return problem("Log in to use the AI writer.", 401);

  const input = Input.safeParse(await request.json().catch(() => null));
  if (!input.success) return problem(input.error.issues[0]?.message ?? "Check the form.", 400);

  const limit = plans[await getPlan()].limits.adScriptsPerMonth;
  const credits = createAdminClient();
  const claim = await credits.rpc("claim_ai_credit", { p_user_id: user.id, p_limit: limit });
  if (claim.error) {
    console.error("[ai] Could not count usage:", claim.error.message);
    return problem("Something went wrong. Try again in a minute.", 500);
  }
  if (claim.data === null) {
    return problem(`You've used all ${limit} scripts for this month.`, 429);
  }
  const used = claim.data;
  const giveCreditBack = async () => {
    await credits.rpc("release_ai_credit", { p_user_id: user.id });
  };

  const supabase = await createClient();
  const script = streamAdScript(input.data, request.signal);
  const encoder = new TextEncoder();

  const body = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (message: AdScriptMessage) =>
        controller.enqueue(encoder.encode(JSON.stringify(message) + "\n"));
      try {
        let content = "";
        for await (const event of script) {
          if (event.type === "content_block_delta" && event.delta.type === "text_delta") {
            content += event.delta.text;
            send({ type: "text", text: event.delta.text });
          }
        }

        const { stop_reason } = await script.finalMessage();
        if (stop_reason === "refusal") {
          await giveCreditBack();
          send({
            type: "error",
            message: "Claude can't write this one. Try describing it another way.",
          });
          return;
        }
        // Rare: it can spend the whole length limit thinking and never start writing.
        if (!content.trim()) throw new Error("Claude finished without writing anything.");

        const saved = await supabase
          .from("ad_scripts")
          .insert({ ...input.data, content: content.trim() });
        if (saved.error) console.error("[ai] Could not save the script:", saved.error.message);
        send({ type: "done", used, limit, cutOff: stop_reason === "max_tokens" });
      } catch (error) {
        // They closed the page. The words so far still cost money, so the credit stays used.
        if (request.signal.aborted) return;
        await giveCreditBack();
        send({ type: "error", message: explainAiError(error) });
      } finally {
        try {
          controller.close();
        } catch {
          // Already closed because the person left.
        }
      }
    },
    cancel() {
      script.abort();
    },
  });

  return new Response(body, {
    headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store" },
  });
}

function problem(message: string, status: number) {
  return Response.json({ message }, { status });
}

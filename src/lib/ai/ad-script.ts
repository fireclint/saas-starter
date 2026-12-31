import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { ai } from "@/config/site";
import { secrets } from "@/lib/env";

const INSTRUCTIONS = `You write 30-second video ad scripts for small businesses.

Write one script with these parts, each on its own lines:
HOOK (0-3 seconds)
PROBLEM (3-10 seconds)
SOLUTION (10-22 seconds)
CALL TO ACTION (22-30 seconds)

Under each part, write one line starting with "Say:" for the voiceover and one line starting with "Show:" for what is on screen.

Use short spoken sentences. Be specific to the product and the audience. Only claim things the product description supports: no made-up numbers, reviews or guarantees. Write plain text with no Markdown symbols, and nothing before or after the script.`;

/** Asks Claude for a script and returns a stream, so words appear as they are written. */
export function streamAdScript(input: { product: string; audience: string }, signal: AbortSignal) {
  const claude = new Anthropic({ apiKey: secrets.anthropicApiKey });
  return claude.beta.messages.stream(
    {
      model: ai.model,
      max_tokens: ai.maxTokens,
      output_config: { effort: ai.effort },
      system: INSTRUCTIONS,
      messages: [
        {
          role: "user",
          content: `<product>\n${input.product}\n</product>\n<audience>\n${input.audience}\n</audience>\n\nWrite the ad script.`,
        },
      ],
      // If Claude declines a harmless request by mistake, a second model tries it.
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
    },
    { signal },
  );
}

/** Turns a Claude error into something a customer can read. Details go to your logs. */
export function explainAiError(error: unknown): string {
  if (error instanceof Anthropic.AuthenticationError) {
    console.error("[ai] ANTHROPIC_API_KEY was rejected. Check it in .env.local.");
    return "The AI writer isn't set up correctly. We're on it.";
  }
  if (error instanceof Anthropic.RateLimitError) {
    return "The AI writer is busy right now. Try again in a minute.";
  }
  if (error instanceof Anthropic.APIConnectionError) {
    return "We lost the connection to the AI writer. Try again.";
  }
  console.error("[ai] Claude error:", error instanceof Anthropic.APIError ? error.message : error);
  return "The AI writer had a problem. Try again in a minute.";
}

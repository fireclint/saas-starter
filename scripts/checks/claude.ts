import Anthropic from "@anthropic-ai/sdk";
import { ai } from "@/config/site";
import { couldNotReach, ok, problem, type Line } from "../lib/report";
import type { Settings } from "../lib/settings";

/** Asks for details about the model. That's free. It doesn't write anything. */
export async function checkClaude(settings: Settings): Promise<Line[]> {
  const apiKey = settings.ANTHROPIC_API_KEY;
  if (!apiKey) return [];
  if (!settings.SUPABASE_SECRET_KEY) {
    return [
      problem(
        "The AI writer needs Supabase to count how often people use it",
        "Add SUPABASE_SECRET_KEY.",
      ),
    ];
  }
  try {
    await new Anthropic({ apiKey, maxRetries: 1, timeout: 15_000 }).models.retrieve(ai.model);
    return [ok(`Claude accepted your key and can use ${ai.model}`)];
  } catch (error) {
    if (error instanceof Anthropic.AuthenticationError) {
      return [
        problem(
          "Claude didn't accept ANTHROPIC_API_KEY",
          "Make a new key at platform.claude.com. It starts with sk-ant-.",
        ),
      ];
    }
    if (
      error instanceof Anthropic.NotFoundError ||
      error instanceof Anthropic.PermissionDeniedError
    ) {
      return [
        problem(
          `Your Claude account can't use ${ai.model}`,
          "Pick another model in src/config/site.ts.",
        ),
      ];
    }
    return [couldNotReach("Claude", error)];
  }
}

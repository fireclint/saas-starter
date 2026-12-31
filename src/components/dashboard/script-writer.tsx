"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircleIcon } from "lucide-react";
import type { AdScriptMessage } from "@/app/api/ai/ad-script/route";
import { FormError } from "@/components/auth/fields";
import { LinkButton } from "@/components/link-button";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { CopyButton } from "./copy-button";
import { ScriptText } from "./script-text";

/** The example AI feature. It calls /api/ai/ad-script and shows words as they arrive. */
export function ScriptWriter({
  isOn,
  isUsedUp,
  canUpgrade,
}: {
  isOn: boolean;
  isUsedUp: boolean;
  canUpgrade: boolean;
}) {
  const router = useRouter();
  const [text, setText] = useState("");
  const [state, setState] = useState<"idle" | "writing" | "done">("idle");
  const [error, setError] = useState<string>();
  const [cutOff, setCutOff] = useState(false);

  async function write(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setText("");
    setError(undefined);
    setCutOff(false);
    setState("writing");

    try {
      const response = await fetch("/api/ai/ad-script", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ product: form.get("product"), audience: form.get("audience") }),
      });
      if (!response.ok || !response.body) {
        const { message } = (await response.json()) as { message: string };
        setError(message);
        setState("idle");
        return;
      }
      let finished = false;
      for await (const message of readLines(response.body)) {
        if (message.type === "text") {
          setText((soFar) => soFar + message.text);
          continue;
        }
        finished = true;
        if (message.type === "done") {
          setCutOff(message.cutOff);
          setState("done");
        } else {
          setText("");
          setError(message.message);
          setState("idle");
        }
      }
      if (!finished) throw new Error("The reply stopped halfway.");
    } catch {
      setText("");
      setError("The connection dropped. Check your internet and try again.");
      setState("idle");
    }
    // Updates the counter and the saved list.
    router.refresh();
  }

  if (!isOn) {
    return (
      <p className="rounded-2xl border p-6 leading-relaxed">
        {process.env.NODE_ENV === "development"
          ? "The AI writer is off. Add ANTHROPIC_API_KEY to .env.local to turn it on."
          : "The AI writer isn't available right now. Please check back soon."}
      </p>
    );
  }

  const showResult = state !== "idle";

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_1.2fr]">
      <form onSubmit={write} className="space-y-5">
        <div className="space-y-2">
          <Label htmlFor="product">What are you selling?</Label>
          <Textarea
            id="product"
            name="product"
            required
            minLength={10}
            maxLength={500}
            rows={4}
            placeholder="A lunch box that keeps food hot for 6 hours without a plug"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="audience">Who is it for?</Label>
          <Textarea
            id="audience"
            name="audience"
            required
            minLength={3}
            maxLength={300}
            rows={2}
            placeholder="Construction workers who eat on site"
          />
        </div>
        <FormError>{error}</FormError>
        {isUsedUp && state !== "writing" ? (
          <div className="rounded-lg bg-secondary p-4">
            <p>You&apos;ve used all your scripts for this month. They reset on the 1st.</p>
            {canUpgrade && (
              <LinkButton href="/pricing" className="mt-3">
                See plans
              </LinkButton>
            )}
          </div>
        ) : (
          <Button type="submit" size="lg" disabled={state === "writing"}>
            {state === "writing" && <LoaderCircleIcon className="animate-spin" />}
            {state === "writing" ? "Writing" : "Write my script"}
          </Button>
        )}
      </form>

      <section
        aria-label="Your script"
        aria-live="polite"
        aria-busy={state === "writing"}
        className="min-h-72 rounded-2xl bg-muted p-6 sm:p-8"
      >
        {!showResult && (
          <p className="text-muted-foreground">Your script shows up here as it&apos;s written.</p>
        )}
        {state === "writing" && !text && <p className="text-muted-foreground">Thinking it over</p>}
        {text && <ScriptText>{text}</ScriptText>}
        {state === "done" && (
          <div className="mt-6 flex items-center gap-4">
            <CopyButton text={text} />
            {cutOff && (
              <p className="text-sm text-muted-foreground">
                This one ran long and got cut off. Try a shorter description.
              </p>
            )}
          </div>
        )}
      </section>
    </div>
  );
}

/** The server sends one JSON message per line. This hands them over one at a time. */
async function* readLines(body: ReadableStream<Uint8Array>): AsyncGenerator<AdScriptMessage> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  while (true) {
    const { done, value } = await reader.read();
    if (done) return;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";
    for (const line of lines) if (line) yield JSON.parse(line) as AdScriptMessage;
  }
}

"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";
import type { Tables } from "@/lib/supabase/database.types";
import { CopyButton } from "./copy-button";
import { LocalDate } from "./local-date";
import { ScriptText } from "./script-text";

type Script = Omit<Tables<"ad_scripts">, "user_id">;

export function SavedScripts({ scripts }: { scripts: Script[] }) {
  const router = useRouter();
  const [deleting, setDeleting] = useState<string>();

  async function remove(id: string) {
    setDeleting(id);
    // Safe from the browser: the database only lets people delete their own rows.
    const { error } = await createClient().from("ad_scripts").delete().eq("id", id);
    if (error) {
      toast.error("We couldn't delete that. Please try again.");
      setDeleting(undefined);
      return;
    }
    toast.success("Script deleted.");
    router.refresh();
  }

  return (
    <section>
      <h2 className="text-2xl font-semibold tracking-tight">Saved scripts</h2>
      {scripts.length === 0 ? (
        <p className="mt-3 text-muted-foreground">Every script you write is saved here.</p>
      ) : (
        <Accordion className="mt-4 border-y">
          {scripts.map((script) => (
            <AccordionItem key={script.id} value={script.id}>
              <AccordionTrigger className="gap-6 py-4 text-base">
                <span className="line-clamp-1 flex-1">{script.product}</span>
                <span className="shrink-0 font-normal text-muted-foreground">
                  <LocalDate value={script.created_at} />
                </span>
              </AccordionTrigger>
              <AccordionContent className="pb-6 text-base">
                <p className="mb-6 text-muted-foreground">For {script.audience}</p>
                <ScriptText>{script.content}</ScriptText>
                <div className="mt-6 flex gap-2">
                  <CopyButton text={script.content} />
                  <Button
                    variant="ghost"
                    disabled={deleting === script.id}
                    onClick={() => remove(script.id)}
                  >
                    Delete
                  </Button>
                </div>
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      )}
    </section>
  );
}

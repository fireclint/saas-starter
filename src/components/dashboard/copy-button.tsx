"use client";

import { Button } from "@/components/ui/button";
import { useCopy } from "@/lib/use-copy";

export function CopyButton({ text }: { text: string }) {
  const { copied, copy } = useCopy(text);
  return (
    <Button variant="outline" onClick={copy}>
      {copied ? "Copied" : "Copy"}
    </Button>
  );
}

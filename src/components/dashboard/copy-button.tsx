"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

export function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Your browser blocked copying. Select the text and copy it yourself.");
    }
  }

  return (
    <Button variant="outline" onClick={copy}>
      {copied ? "Copied" : "Copy"}
    </Button>
  );
}

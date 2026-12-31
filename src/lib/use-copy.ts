"use client";

import { useState } from "react";
import { toast } from "sonner";

/** Copies text, and says so for two seconds. */
export function useCopy(text: string): { copied: boolean; copy: () => Promise<void> } {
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

  return { copied, copy };
}

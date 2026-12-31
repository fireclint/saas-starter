"use client";

import { CheckIcon, CopyIcon } from "lucide-react";
import { cn } from "cn";
import { useCopy } from "@/lib/use-copy";

/** The button in the corner of a block. */
export function CopyBlock({ text, label = "Copy" }: { text: string; label?: string }) {
  const { copied, copy } = useCopy(text);
  return (
    <button
      type="button"
      onClick={copy}
      className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md px-2.5 font-sans text-sm font-medium text-muted-foreground transition-colors outline-none hover:bg-secondary hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <Icon copied={copied} />
      <span aria-live="polite">{copied ? "Copied" : label}</span>
    </button>
  );
}

/**
 * A command in the middle of a sentence. Click it to copy it. With `text`, it
 * copies that instead of what it shows, such as everything inside a file.
 */
export function CopyInline({ children, text = children }: { children: string; text?: string }) {
  const { copied, copy } = useCopy(text);
  const isFile = text !== children;
  return (
    <button
      type="button"
      onClick={copy}
      title={isFile ? "Copy everything in this file" : "Copy"}
      className={cn(
        "relative inline cursor-pointer rounded-md border bg-muted box-decoration-clone px-1.5 py-0.5 text-left font-mono text-[0.86em] wrap-anywhere transition-colors outline-none hover:border-foreground/40 hover:bg-secondary focus-visible:ring-3 focus-visible:ring-ring/50",
        isFile && "font-medium",
      )}
    >
      {children}
      <span className="ml-1.5 font-sans whitespace-nowrap text-muted-foreground">
        <Icon copied={copied} className="inline align-[-0.1em]" />
        {isFile && <span className="ml-1">{copied ? "Copied" : "Copy the file"}</span>}
      </span>
      <span className="sr-only" aria-live="polite">
        {copied && !isFile ? "Copied" : ""}
      </span>
    </button>
  );
}

function Icon({ copied, className }: { copied: boolean; className?: string }) {
  const Shape = copied ? CheckIcon : CopyIcon;
  return <Shape aria-hidden className={cn("size-3.5", className)} />;
}

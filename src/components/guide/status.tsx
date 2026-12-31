import { cn } from "cn";
import type { SectionStatus } from "@/lib/guide-status";

/** A dot that is empty, half full or full, so it doesn't depend on color. */
export function StatusDot({ state }: { state: SectionStatus["state"] }) {
  return (
    <span
      aria-hidden
      className={cn(
        "size-2.5 shrink-0 rounded-full border-[1.5px]",
        state === "off" ? "border-muted-foreground/60" : "border-foreground",
        state === "on" && "bg-foreground",
        state === "half" && "bg-linear-to-r from-foreground from-50% to-transparent to-50%",
      )}
    />
  );
}

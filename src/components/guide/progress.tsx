"use client";

import { createContext, use, useEffect, useMemo, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { CheckIcon } from "lucide-react";
import { cn } from "cn";
import { TRACKING_MARKS } from "@/components/marketing/demo-video";
import { Button } from "@/components/ui/button";

/**
 * Which steps are done. Steps we can check tick themselves. You tick the rest,
 * and this browser remembers it.
 */
type Progress = {
  isDone: (step: number) => boolean;
  setDone: (step: number, done: boolean) => void;
};

const ProgressContext = createContext<Progress | null>(null);
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

export function GuideProgress({
  project,
  finished,
  children,
}: {
  /** Where this copy of the template lives, so two apps don't share their ticks. */
  project: string;
  /** Steps we can see are finished. */
  finished: number[];
  children: React.ReactNode;
}) {
  const key = `setup-guide:${project}`;
  const saved = useSyncExternalStore(
    subscribe,
    () => localStorage.getItem(key),
    () => null,
  );

  // You fill in keys in another window. Coming back here shows what changed.
  const router = useRouter();
  useEffect(() => {
    const refresh = () => router.refresh();
    window.addEventListener("focus", refresh);
    return () => window.removeEventListener("focus", refresh);
  }, [router]);

  const progress = useMemo<Progress>(() => {
    const read = (text: string | null) => JSON.parse(text ?? "{}") as Record<number, boolean>;
    const ticks = read(saved);
    return {
      isDone: (step) => ticks[step] ?? finished.includes(step),
      setDone: (step, done) => {
        // Read it again, because another tab or a quick second click may have changed it.
        const latest = read(localStorage.getItem(key));
        localStorage.setItem(key, JSON.stringify({ ...latest, [step]: done }));
        for (const listener of listeners) listener();
      },
    };
  }, [saved, finished, key]);

  return <ProgressContext value={progress}>{children}</ProgressContext>;
}

export function useProgress(): Progress {
  const progress = use(ProgressContext);
  if (!progress) throw new Error("useProgress only works inside GuideProgress.");
  return progress;
}

/** Green screen while there's work left. Your brand color wipes over it once it's done. */
function Paint({ done, marks = false }: { done: boolean; marks?: boolean }) {
  return (
    <span aria-hidden className="absolute inset-0 bg-(--green-screen)">
      {marks && (
        <span
          className="absolute inset-x-0 top-1/4 h-2/5"
          style={{ background: `${TRACKING_MARKS} 0 0 / 50% 50%` }}
        />
      )}
      <span
        className={cn(
          "absolute inset-0 bg-primary transition-[clip-path] duration-600 ease-[cubic-bezier(0.7,0,0.2,1)]",
          done ? "[clip-path:inset(0)]" : "[clip-path:inset(100%_0_0_0)]",
        )}
      />
    </span>
  );
}

const inkOn = (done: boolean) =>
  cn(
    "transition-colors delay-150 duration-300",
    done ? "text-primary-foreground" : "text-(--green-screen-ink)",
  );

/** The little square with a step's number. */
export function StepNumber({ step, className }: { step: number; className?: string }) {
  const done = useProgress().isDone(step);
  return (
    <span
      className={cn(
        "relative grid shrink-0 place-items-center overflow-hidden font-heading font-semibold",
        className,
      )}
    >
      <Paint done={done} />
      <span className={cn("relative tabular-nums", inkOn(done))}>
        {done ? <CheckIcon className="size-[0.95em]" strokeWidth={3} aria-hidden /> : step}
      </span>
      <span className="sr-only">{done ? `Step ${step}, done` : `Step ${step}`}</span>
    </span>
  );
}

/** One tall video frame for each step. When no green is left, you're live. */
export function Filmstrip({ steps }: { steps: { step: number; id: string; gets: string }[] }) {
  const { isDone } = useProgress();
  const done = steps.filter(({ step }) => isDone(step)).length;

  return (
    <div>
      <ol className="-mx-5 flex snap-x scroll-px-5 gap-1.5 overflow-x-auto px-5 pb-2 sm:-mx-10 sm:scroll-px-10 sm:px-10 lg:mx-0 lg:px-0">
        {steps.map(({ step, id, gets }, index) => (
          <li
            key={step}
            className="w-30 shrink-0 animate-in snap-start fill-mode-backwards duration-500 fade-in slide-in-from-bottom-6 lg:w-auto lg:flex-1"
            style={{ animationDelay: `${index * 50}ms` }}
          >
            <a
              href={`#${id}`}
              className="group relative flex aspect-9/16 flex-col justify-between overflow-hidden rounded-lg p-3 transition-transform duration-300 outline-none hover:-translate-y-1.5 focus-visible:ring-3 focus-visible:ring-ring"
            >
              <Paint done={isDone(step)} marks />
              <span
                className={cn(
                  "relative flex items-start justify-between font-heading text-4xl leading-none font-semibold tracking-tight",
                  inkOn(isDone(step)),
                )}
              >
                {step}
                {isDone(step) && <CheckIcon className="size-5" strokeWidth={3} aria-label="Done" />}
              </span>
              <span
                className={cn(
                  "relative text-sm leading-snug font-medium text-pretty",
                  inkOn(isDone(step)),
                )}
              >
                {gets}
              </span>
            </a>
          </li>
        ))}
      </ol>
      <p role="status" className="mt-3 text-sm text-muted-foreground">
        {done === steps.length
          ? "No green left. Your app is live."
          : `${done} of ${steps.length} done. Green is what's left.`}
      </p>
    </div>
  );
}

/** "Done when..." at the end of a step, with a button to tick it off. */
export function DoneWhen({ step, children }: { step: number; children: React.ReactNode }) {
  const { isDone, setDone } = useProgress();
  const done = isDone(step);
  return (
    <div className="relative mt-8 overflow-hidden rounded-xl">
      <Paint done={done} />
      <div
        className={cn(
          "relative flex flex-col items-start gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:gap-8 sm:p-6",
          inkOn(done),
        )}
      >
        <p className="max-w-[56ch] leading-relaxed text-pretty">{children}</p>
        <Button
          onClick={() => setDone(step, !done)}
          aria-pressed={done}
          className={
            done
              ? "bg-primary-foreground text-primary hover:bg-primary-foreground/85"
              : "bg-(--green-screen-ink) text-white hover:bg-(--green-screen-ink)/85"
          }
        >
          {done && <CheckIcon aria-hidden />}
          {done ? "Done" : "Mark as done"}
        </Button>
      </div>
    </div>
  );
}

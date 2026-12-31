"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowUpRightIcon, MenuIcon, XIcon } from "lucide-react";
import { cn } from "cn";
import { Button } from "@/components/ui/button";
import type { GuideSection } from "@/lib/guide";
import type { SectionStatus } from "@/lib/guide-status";
import { StepNumber } from "./progress";
import { StatusDot } from "./status";

export type MenuItem = Pick<GuideSection, "id" | "title" | "kind" | "step"> & {
  status?: SectionStatus;
};

/** The menu. A column on a computer, and behind a button on a phone. */
export function Sidebar({ appName, items }: { appName: string; items: MenuItem[] }) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useCurrentSection(items);
  const list = useRef<HTMLElement>(null);

  // On a short screen the menu scrolls too. Keep the current part in sight.
  useEffect(() => {
    const link = list.current?.querySelector<HTMLElement>("[aria-current]");
    if (!link || !list.current) return;
    const { offsetTop, offsetHeight } = link;
    const { scrollTop, clientHeight } = list.current;
    if (offsetTop < scrollTop || offsetTop + offsetHeight > scrollTop + clientHeight) {
      list.current.scrollTop = offsetTop - clientHeight / 2;
    }
  }, [active, open]);

  const group = (kind: MenuItem["kind"]) => items.filter((item) => item.kind === kind);
  const link = (item: MenuItem) => (
    <MenuLink
      key={item.id}
      item={item}
      isActive={item.id === active}
      onClick={() => {
        setActive(item.id);
        setOpen(false);
      }}
    />
  );
  const extras = items.find((item) => item.id === "extras");

  return (
    <header className="sticky top-0 z-30 bg-background max-lg:border-b lg:flex lg:h-dvh lg:flex-col lg:self-start lg:border-r">
      <div className="flex h-14 items-center justify-between gap-4 px-5 sm:px-10 lg:h-auto lg:px-6 lg:pt-7 lg:pb-5">
        <p className="min-w-0 font-heading leading-tight font-semibold tracking-tight">
          <span className="block truncate lg:text-lg">Setup guide</span>
          <Link
            href="/"
            className="hidden items-center gap-1 font-sans text-sm font-normal tracking-normal text-muted-foreground transition-colors hover:text-foreground lg:inline-flex"
          >
            Open {appName} <ArrowUpRightIcon aria-hidden className="size-3.5" />
          </Link>
        </p>
        <Button
          variant="outline"
          size="sm"
          className="lg:hidden"
          aria-expanded={open}
          aria-controls="guide-menu"
          onClick={() => setOpen(!open)}
        >
          {open ? <XIcon aria-hidden /> : <MenuIcon aria-hidden />}
          {open ? "Close" : "Menu"}
        </Button>
      </div>

      <nav
        ref={list}
        id="guide-menu"
        aria-label="Setup guide"
        className={cn(
          "relative space-y-6 overflow-y-auto overscroll-contain px-3 pb-8 max-lg:h-[calc(100dvh-3.5rem)] sm:max-lg:px-8 lg:flex-1",
          !open && "max-lg:hidden",
        )}
      >
        <ul>{group("step").map(link)}</ul>
        <div>
          {extras && (
            <a
              href={`#${extras.id}`}
              onClick={() => setOpen(false)}
              className="block px-3 pb-1.5 text-sm font-semibold"
            >
              Extras
            </a>
          )}
          <ul>{group("extra").map(link)}</ul>
        </div>
        <ul className="border-t pt-4">
          {group("more")
            .filter((item) => item !== extras)
            .map(link)}
        </ul>
      </nav>

      <p className="hidden border-t px-6 py-4 text-xs leading-relaxed text-muted-foreground lg:block">
        Only on your computer. Visitors to your live site can&apos;t open this page.
      </p>
    </header>
  );
}

function MenuLink({
  item,
  isActive,
  onClick,
}: {
  item: MenuItem;
  isActive: boolean;
  onClick: () => void;
}) {
  const { id, title, step, status } = item;
  return (
    <li>
      <a
        href={`#${id}`}
        onClick={onClick}
        aria-current={isActive ? "location" : undefined}
        className={cn(
          "flex min-h-10 items-center gap-3 rounded-lg px-3 py-1.5 text-sm leading-tight text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50",
          isActive && "bg-secondary font-medium text-foreground",
        )}
      >
        {step ? (
          <StepNumber step={step} className="size-6 rounded-md text-[0.8125rem]" />
        ) : (
          status && (
            <span className="grid w-6 place-items-center">
              <StatusDot state={status.state} />
            </span>
          )
        )}
        <span className="flex-1">{title}</span>
        {status && (
          <span className="shrink-0 text-xs font-normal text-muted-foreground tabular-nums">
            {status.label}
          </span>
        )}
      </a>
    </li>
  );
}

/** The part you're reading: the last one whose heading has scrolled past the top. */
function useCurrentSection(items: MenuItem[]) {
  const [active, setActive] = useState<string | null>(null);
  const ids = items.map(({ id }) => id).join(" ");

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const line = window.innerHeight * 0.3;
      const isAtEnd =
        window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
      const passed = ids
        .split(" ")
        .filter((id) => (document.getElementById(id)?.getBoundingClientRect().top ?? 1e9) <= line);
      setActive(isAtEnd ? ids.slice(ids.lastIndexOf(" ") + 1) : (passed.at(-1) ?? null));
    };
    const onScroll = () => {
      frame ||= requestAnimationFrame(update);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [ids]);

  return [active, setActive] as const;
}

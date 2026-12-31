"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Button } from "@/components/ui/button";
import { anyTracking } from "@/config/services";
import { getConsent, saveConsent, subscribeToConsent } from "@/lib/tracking/client";
import type { Consent } from "@/lib/tracking/consent";

const OPEN_EVENT = "open-cookie-settings";

export function openCookieSettings() {
  window.dispatchEvent(new Event(OPEN_EVENT));
}

/**
 * Asks visitors about cookies when the rules say we must (see
 * src/lib/tracking/consent.ts). If no tracking is switched on, it never asks.
 */
export function CookieBanner() {
  const consent = useSyncExternalStore(subscribeToConsent, getConsent, () => null);
  const [open, setOpen] = useState(false);
  const [choosing, setChoosing] = useState(false);
  // The setup guide is only for you, so it can wait until you open your site.
  const isGuide = usePathname() === "/guide";

  useEffect(() => {
    const show = () => {
      setChoosing(true);
      setOpen(true);
    };
    window.addEventListener(OPEN_EVENT, show);
    return () => window.removeEventListener(OPEN_EVENT, show);
  }, []);

  const mustAsk = anyTracking && consent?.ask;
  if (!consent || isGuide || !(mustAsk || open)) return null;

  const save = (choice: Consent) => {
    saveConsent(choice);
    setOpen(false);
    setChoosing(false);
  };

  return (
    <section
      aria-label="Cookies"
      className="fixed inset-x-3 bottom-3 z-50 rounded-xl border bg-popover p-5 text-popover-foreground shadow-xl sm:inset-x-auto sm:bottom-5 sm:left-5 sm:max-w-md"
    >
      <h2 className="text-lg font-semibold">Cookies</h2>
      <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
        We&apos;d like to use cookies to see how people use this site and whether our ads work. You
        can say no and everything still works.{" "}
        <Link href="/privacy" className="underline underline-offset-2 hover:text-foreground">
          Privacy policy
        </Link>
      </p>

      {choosing ? (
        <form
          className="mt-4"
          onSubmit={(event) => {
            event.preventDefault();
            const form = new FormData(event.currentTarget);
            save({ analytics: form.has("analytics"), marketing: form.has("marketing") });
          }}
        >
          <Choice
            name="analytics"
            title="Analytics"
            text="Which pages people visit and where they get stuck."
            on={consent.allowed.analytics}
          />
          <Choice
            name="marketing"
            title="Ads"
            text="Whether our ads on Facebook and Instagram work."
            on={consent.allowed.marketing}
          />
          <Button type="submit" className="mt-4">
            Save my choice
          </Button>
        </form>
      ) : (
        <div className="mt-4 flex flex-wrap gap-2">
          <Button onClick={() => save({ analytics: true, marketing: true })}>Accept</Button>
          <Button onClick={() => save({ analytics: false, marketing: false })}>Decline</Button>
          <Button variant="ghost" onClick={() => setChoosing(true)}>
            Choose
          </Button>
        </div>
      )}
    </section>
  );
}

function Choice(props: { name: keyof Consent; title: string; text: string; on: boolean }) {
  return (
    <label className="flex cursor-pointer gap-3 border-t py-3 text-sm">
      <input
        type="checkbox"
        name={props.name}
        defaultChecked={props.on}
        className="mt-0.5 size-4 accent-primary"
      />
      <span>
        <span className="font-medium">{props.title}</span>
        <span className="block text-muted-foreground">{props.text}</span>
      </span>
    </label>
  );
}

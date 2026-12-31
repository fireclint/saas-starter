"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { XIcon } from "lucide-react";
import { cn } from "cn";
import { LinkButton } from "@/components/link-button";
import { Button } from "@/components/ui/button";
import {
  getConsent,
  getEmptyEventLog,
  getEventLog,
  subscribeToConsent,
  subscribeToEventLog,
} from "@/lib/tracking/client";
import type { LoggedEvent, Outcome } from "@/lib/tracking/events";
import type { ServiceStatus } from "@/lib/service-status";
import { openCookieSettings } from "./cookie-banner";

/**
 * Your control panel while building. It shows which services are on and every
 * tracking event the moment it fires. Visitors never see it: it is left out of
 * your live site.
 */
export function DevPanel({
  services,
  placeholders,
}: {
  services: ServiceStatus[];
  placeholders: number;
}) {
  const [open, setOpen] = useState(false);
  const on = services.filter((service) => service.state !== "off").length;

  // The guide already shows what's on.
  if (usePathname() === "/guide") return null;

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="fixed right-4 bottom-4 z-40 rounded-full border bg-popover px-4 py-2 text-sm font-medium text-popover-foreground shadow-lg"
      >
        Setup: {on} of {services.length} on
      </button>
    );
  }

  return (
    <section
      aria-label="Setup panel"
      className="fixed inset-x-3 bottom-3 z-60 flex max-h-[80dvh] flex-col rounded-xl border bg-popover text-sm text-popover-foreground shadow-2xl sm:inset-x-auto sm:right-4 sm:bottom-4 sm:w-96"
    >
      <header className="flex items-center justify-between border-b py-2 pr-2 pl-4">
        <h2 className="font-semibold">Setup</h2>
        <Button variant="ghost" size="icon-sm" aria-label="Close" onClick={() => setOpen(false)}>
          <XIcon />
        </Button>
      </header>
      <div className="overflow-y-auto overscroll-contain px-4 py-3">
        <LinkButton href="/guide" size="sm" className="mb-4 w-full">
          Open the setup guide
        </LinkButton>
        <Services services={services} />
        <p className="mt-3 text-muted-foreground">
          {placeholders === 0
            ? "The words in src/config are all yours now."
            : `${placeholders} placeholders left in src/config. They're the green words on your pages.`}
        </p>
        <Events />
      </div>
      <footer className="border-t px-4 py-2 text-muted-foreground">
        Only you can see this. It&apos;s not on your live site.
      </footer>
    </section>
  );
}

function Services({ services }: { services: ServiceStatus[] }) {
  return (
    <ul className="space-y-1.5">
      {services.map((service) => (
        <li key={service.name} className="flex justify-between gap-4">
          <span>
            <a
              href={`/guide#${service.guide}`}
              className="font-medium underline-offset-2 hover:underline"
            >
              {service.name}
            </a>{" "}
            <span className="text-muted-foreground">{service.does}</span>
          </span>
          <span className={cn("shrink-0", service.state === "off" && "text-muted-foreground")}>
            {service.state === "on" ? "On" : service.state === "off" ? "Off" : "Half on"}
          </span>
        </li>
      ))}
      {services
        .filter((service) => service.missing)
        .map((service) => (
          <li key={service.missing} className="rounded-md bg-muted p-2">
            {service.name} also needs <b className="font-medium">{service.missing}</b> in .env.local
          </li>
        ))}
    </ul>
  );
}

function Events() {
  const browser = useSyncExternalStore(subscribeToEventLog, getEventLog, getEmptyEventLog);
  const consent = useSyncExternalStore(subscribeToConsent, getConsent, () => null);
  const [server, setServer] = useState<LoggedEvent[]>([]);

  useEffect(() => {
    let active = true;
    const load = () =>
      fetch("/api/dev/events")
        .then((response) => response.json())
        .then((events: LoggedEvent[]) => active && setServer(events))
        .catch(() => {});
    void load();
    const timer = setInterval(load, 2000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, []);

  const events = [...browser, ...server].sort((first, second) => second.at - first.at);

  return (
    <div className="mt-4 border-t pt-3">
      <h3 className="font-semibold">Tracking events</h3>
      <p className="text-muted-foreground">
        Cookies: analytics {consent?.allowed.analytics ? "allowed" : "not allowed"}, ads{" "}
        {consent?.allowed.marketing ? "allowed" : "not allowed"}.{" "}
        <button type="button" className="underline underline-offset-2" onClick={openCookieSettings}>
          Change
        </button>
      </p>
      {events.length === 0 ? (
        <p className="mt-3 rounded-md bg-muted p-3 text-muted-foreground">
          Nothing yet. Sign up or start a checkout and it shows up here.
        </p>
      ) : (
        <ul className="mt-3 space-y-3">
          {events.map((event) => (
            <li key={event.id + event.from}>
              <div className="flex justify-between gap-4">
                <span className="font-medium">{event.name}</span>
                <span className="text-muted-foreground">
                  from the {event.from}, {new Date(event.at).toLocaleTimeString()}
                </span>
              </div>
              {event.params.value !== undefined && (
                <div className="text-muted-foreground">
                  {event.params.value} {event.params.currency} {event.params.plan}
                </div>
              )}
              <div className="flex flex-wrap gap-x-4">
                {event.deliveries.map((delivery) => (
                  <span key={delivery.to}>
                    {delivery.to}:{" "}
                    <span className={outcomeStyle[delivery.outcome]}>{delivery.outcome}</span>
                  </span>
                ))}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

const outcomeStyle: Record<Outcome, string> = {
  sent: "font-medium",
  off: "text-muted-foreground",
  "no consent": "text-muted-foreground",
  failed: "font-medium text-destructive",
};

import "server-only";
import { existsSync, readFileSync } from "node:fs";
import { parseEnv } from "node:util";
import { landing } from "@/config/landing";
import { services } from "@/config/services";
import { site } from "@/config/site";
import { stripeMode } from "@/lib/billing/mode";
import type { GuideSection } from "@/lib/guide";
import { countPlaceholders } from "@/lib/placeholders";
import { getServiceStatus } from "@/lib/service-status";

export type SectionStatus = {
  state: "on" | "off" | "half";
  label: string;
  /** What is missing, in terms of .env.local. */
  missing?: string;
  /** True when we can see for ourselves that the step is finished. */
  finished?: boolean;
};

const LABELS = { on: "On", half: "Half on", off: "Off" };

/** What's switched on right now, for each part of the guide. Never returns a key. */
export function getGuideStatus(sections: GuideSection[]): Record<string, SectionStatus> {
  const left = countPlaceholders(site) + countPlaceholders(landing);
  const live = readLiveSettings();
  const steps: Record<number, SectionStatus> = {
    1: { state: "on", label: "Running", finished: true },
    2:
      left === 0
        ? { state: "on", label: "Filled in", finished: true }
        : { state: "half", label: `${left} left` },
    5: live.hasAddress
      ? { state: "half", label: "Address set" }
      : { state: "off", label: "Not yet" },
    7: live.takesRealMoney
      ? { state: "half", label: "Live key added" }
      : { state: "off", label: "Not yet" },
  };

  const status: Record<string, SectionStatus> = {
    "continue-with-google": services.googleLogin
      ? { state: "on", label: LABELS.on }
      : { state: "off", label: LABELS.off },
  };
  for (const { guide, state, missing } of getServiceStatus()) {
    status[guide] = { state, label: LABELS[state], missing };
  }
  for (const { id, step } of sections) {
    if (step && steps[step]) status[id] = steps[step];
  }
  return status;
}

function readLiveSettings() {
  const settings = existsSync(".env.live") ? parseEnv(readFileSync(".env.live", "utf8")) : {};
  return {
    hasAddress: Boolean(settings.NEXT_PUBLIC_SITE_URL?.startsWith("https://")),
    takesRealMoney: stripeMode(settings.STRIPE_SECRET_KEY) === "live",
  };
}

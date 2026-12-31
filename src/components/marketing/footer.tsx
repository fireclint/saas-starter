import Link from "next/link";
import { CookieSettingsButton } from "@/components/tracking/cookie-settings-button";
import { Words } from "@/components/words";
import { anyTracking } from "@/config/services";
import { site } from "@/config/site";
import { plain } from "@/lib/placeholders";

export function Footer() {
  return (
    <footer className="page-width flex flex-col gap-6 py-10 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
      <p>
        © {new Date().getFullYear()} <Words>{site.company}</Words>
      </p>
      <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-3">
        <Link href="/pricing" className="hover:text-foreground">
          Pricing
        </Link>
        <Link href="/privacy" className="hover:text-foreground">
          Privacy
        </Link>
        <Link href="/terms" className="hover:text-foreground">
          Terms
        </Link>
        <a href={`mailto:${plain(site.supportEmail)}`} className="hover:text-foreground">
          Support
        </a>
        {anyTracking && <CookieSettingsButton />}
      </nav>
    </footer>
  );
}

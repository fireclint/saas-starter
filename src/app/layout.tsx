import type { Metadata, Viewport } from "next";
import dynamic from "next/dynamic";
import { Funnel_Display, Funnel_Sans } from "next/font/google";
import { Toaster } from "@/components/ui/sonner";
import { CookieBanner } from "@/components/tracking/cookie-banner";
import { PageViews } from "@/components/tracking/page-views";
import { landing } from "@/config/landing";
import { anyTracking } from "@/config/services";
import { site, siteName } from "@/config/site";
import { countPlaceholders, plain } from "@/lib/placeholders";
import { getServiceStatus } from "@/lib/service-status";
import { siteUrl } from "@/lib/url";
import "./globals.css";

const display = Funnel_Display({ subsets: ["latin"], variable: "--font-display" });
const body = Funnel_Sans({ subsets: ["latin"], variable: "--font-body" });

/** Your control panel while building. Loading it like this keeps its code off your live site. */
const DevPanel =
  process.env.NODE_ENV === "development"
    ? dynamic(() => import("@/components/tracking/dev-panel").then((file) => file.DevPanel))
    : null;

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: { default: siteName, template: `%s | ${siteName}` },
  description: plain(site.description),
  openGraph: {
    type: "website",
    siteName,
    title: siteName,
    description: plain(site.description),
    url: "/",
  },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  colorScheme: site.theme === "auto" ? "light dark" : site.theme,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" data-theme={site.theme} className={`${display.variable} ${body.variable}`}>
      <body className="flex min-h-dvh flex-col">
        {children}
        <Toaster position="top-center" theme={site.theme === "auto" ? "system" : site.theme} />
        {(anyTracking || DevPanel) && <CookieBanner />}
        <PageViews />
        {DevPanel && (
          <DevPanel
            services={getServiceStatus()}
            placeholders={countPlaceholders(site) + countPlaceholders(landing)}
          />
        )}
      </body>
    </html>
  );
}

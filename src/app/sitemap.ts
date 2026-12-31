import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/url";

/** The pages Google should know about. Add yours when you make new public pages. */
export default function sitemap(): MetadataRoute.Sitemap {
  return ["", "/pricing", "/privacy", "/terms"].map((path) => ({ url: siteUrl() + path }));
}

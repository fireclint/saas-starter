import type { Metadata } from "next";
import dynamic from "next/dynamic";
import { notFound } from "next/navigation";

export const metadata: Metadata = { title: "Setup guide", robots: { index: false } };

/** Loading it like this keeps its code off your live site. */
const Guide =
  process.env.NODE_ENV === "development"
    ? dynamic(() => import("@/components/guide/guide").then((file) => file.Guide))
    : null;

/** SETUP.md as a page, for you while you build. Your live site answers "page not found". */
export default function GuidePage() {
  if (!Guide) notFound();
  return <Guide />;
}

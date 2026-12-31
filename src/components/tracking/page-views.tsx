"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { trackPageView } from "@/lib/tracking/client";

/** Counts page changes for Meta. The first page is counted when tracking starts. */
export function PageViews() {
  const pathname = usePathname();
  const last = useRef(pathname);

  useEffect(() => {
    if (last.current === pathname) return;
    last.current = pathname;
    trackPageView();
  }, [pathname]);

  return null;
}

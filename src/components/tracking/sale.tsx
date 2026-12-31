"use client";

import { useEffect } from "react";
import { trackSale } from "@/lib/tracking/client";

/** Reports a sale from the thank-you page, once. */
export function Sale(sale: Parameters<typeof trackSale>[0]) {
  useEffect(() => {
    trackSale(sale);
    // Once per page load. Reloads are handled inside trackSale.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return null;
}

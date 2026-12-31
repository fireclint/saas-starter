"use client";

import { useEffect, useRef } from "react";
import { welcome } from "@/lib/account/actions";
import { track } from "@/lib/tracking/client";

/** Welcomes someone the first time they get in, and counts the signup once. */
export function FirstVisit() {
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    welcome().then(
      (isNew) => isNew && track("sign_up"),
      () => {},
    );
  }, []);

  return null;
}

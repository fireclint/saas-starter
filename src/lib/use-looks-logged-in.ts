import { useSyncExternalStore } from "react";

/**
 * True when this browser has a login cookie. It only decides which button to
 * show, so the landing page can stay fast and cached. It proves nothing: real
 * checks happen on the server with requireUser().
 */
export function useLooksLoggedIn(): boolean {
  return useSyncExternalStore(
    () => () => {},
    () => /(?:^|; )sb-[^=]+-auth-token(?:\.\d+)?=/.test(document.cookie),
    () => false,
  );
}

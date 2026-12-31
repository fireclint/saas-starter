/**
 * Stripe has a test side with pretend money and a live side with real money.
 * The key says which one it opens. Null means this isn't a usable key.
 */
export function stripeMode(key: string | undefined): "test" | "live" | null {
  const mode = /^(?:sk|rk)_(test|live)_/.exec(key ?? "")?.[1];
  return mode === "test" || mode === "live" ? mode : null;
}

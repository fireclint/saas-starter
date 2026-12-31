/** "2 of 3 used", with a bar. */
export function Usage({ used, limit }: { used: number; limit: number }) {
  // After a downgrade someone can be over their new limit. Don't show "40 of 3".
  const shown = Math.min(used, limit);
  return (
    <div>
      <p className="flex items-baseline justify-between text-sm">
        <span className="text-muted-foreground">Ad scripts this month</span>
        <span className="font-medium tabular-nums">
          {shown} of {limit}
        </span>
      </p>
      <progress
        value={shown}
        max={limit}
        aria-label="Ad scripts used this month"
        className="usage-bar mt-3"
      />
    </div>
  );
}

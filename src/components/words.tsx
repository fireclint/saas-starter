import { splitPlaceholders } from "@/lib/placeholders";

/** Shows text, with any [[placeholders]] on green so you can see what is left to write. */
export function Words({ children }: { children: string }) {
  return splitPlaceholders(children).map((part, index) =>
    part.isPlaceholder ? (
      <span key={index} data-placeholder className="placeholder-text">
        {part.text}
      </span>
    ) : (
      part.text
    ),
  );
}

/** Formats a script: headings in bold, and "Say:" and "Show:" picked out. */
export function ScriptText({ children }: { children: string }) {
  return (
    <div className="leading-relaxed">
      {children.split("\n").map((line, index) => {
        const text = line.trim();
        if (!text) return null;
        if (/^[A-Z][A-Z ]{3,}/.test(text)) {
          return (
            <h4 key={index} className="mt-6 font-heading font-semibold first:mt-0">
              {text}
            </h4>
          );
        }
        const [, label, rest] = /^(Say|Show):\s*(.*)$/.exec(text) ?? [];
        return (
          <p key={index} className={label ? "mt-1.5 grid grid-cols-[3.5rem_1fr]" : "mt-1.5"}>
            {label ? (
              <>
                <span className="text-muted-foreground">{label}</span>
                <span>{rest}</span>
              </>
            ) : (
              text
            )}
          </p>
        );
      })}
    </div>
  );
}

import { styleText } from "node:util";

/**
 * One line of the checker's report.
 *   ok       works
 *   note     worth knowing, nothing is broken
 *   problem  broken, with how to fix it
 */
export type Line = { level: "ok" | "note" | "problem"; text: string; fix?: string };

/** A service and what we found. No lines means the service is off. */
export type Section = { name: string; lines: Line[] };

export const ok = (text: string): Line => ({ level: "ok", text });
export const note = (text: string, fix?: string): Line => ({ level: "note", text, fix });
export const problem = (text: string, fix?: string): Line => ({ level: "problem", text, fix });

const marks = {
  ok: styleText("green", "✓"),
  note: styleText("yellow", "○"),
  problem: styleText("red", "✗"),
};

/** Prints the report and counts what needs attention. */
export function printReport(sections: Section[]): { problems: number; notes: number } {
  for (const { name, lines } of sections) {
    if (lines.length === 0) continue;
    console.log(`\n${styleText("bold", name)}`);
    for (const line of lines) {
      console.log(`  ${marks[line.level]} ${line.text}`);
      if (line.fix) console.log(`      ${line.fix}`);
    }
  }
  const count = (level: Line["level"]) =>
    sections.flatMap((section) => section.lines).filter((line) => line.level === level).length;
  return { problems: count("problem"), notes: count("note") };
}

/** Turns a failed connection into a line for the report instead of a crash. */
export function couldNotReach(service: string, error: unknown): Line {
  const reason = error instanceof Error ? error.message : String(error);
  return problem(
    `Couldn't check ${service}: ${reason}`,
    "Check your internet, then run this again.",
  );
}

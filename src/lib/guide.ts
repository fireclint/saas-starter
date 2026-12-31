import { marked, type Token, type Tokens } from "marked";

/**
 * Splits SETUP.md into the parts the setup guide shows at /guide. The page has
 * no words of its own: change SETUP.md and the page follows.
 */
export type GuideSection = {
  /** The same anchor GitHub gives the heading, so links work in both places. */
  id: string;
  title: string;
  kind: "step" | "extra" | "more";
  /** Only for steps. The last two come from the table at the top of SETUP.md. */
  step?: number;
  gets?: string;
  needs?: string;
  tokens: Token[];
};

export type Guide = { title: string; intro: Token[]; sections: GuideSection[] };

const STEP = /^Step (\d+)\. (.+)$/;

/** Written for the AI that does the setup, so people don't need to see it. */
const FOR_THE_AI = "If you're the AI";

export function parseGuide(markdown: string): Guide {
  const guide: Guide = { title: "", intro: [], sections: [] };
  let current: Token[] = guide.intro;
  let inExtras = false;

  for (const token of marked.lexer(markdown)) {
    if (token.type === "hr" || token.type === "space") continue;
    if (token.type !== "heading" || token.depth > 2) {
      current.push(token);
      continue;
    }
    if (!guide.title) {
      guide.title = token.text;
      continue;
    }
    if (token.depth === 1) inExtras = token.text === "Extras";
    const [, step, stepTitle] = STEP.exec(token.text) ?? [];
    current = [];
    if (token.text === FOR_THE_AI) continue;
    guide.sections.push({
      id: anchor(token.text),
      title: stepTitle ?? token.text,
      kind: step ? "step" : inExtras && token.depth === 2 ? "extra" : "more",
      ...(step && { step: Number(step) }),
      tokens: current,
    });
  }

  const overview = guide.intro.find(isStepTable);
  guide.intro = guide.intro.filter((token) => token !== overview);
  for (const [number, gets, needs] of overview?.rows ?? []) {
    const step = guide.sections.find((section) => String(section.step) === plainText(number));
    if (step) Object.assign(step, { gets: gets.text, needs: needs.text });
  }
  return guide;
}

function isStepTable(token: Token): token is Tokens.Table {
  return token.type === "table" && (token as Tokens.Table).header[0]?.text === "Step";
}

/** "[3](#step-3)" becomes "3". */
function plainText(cell: Tokens.TableCell): string {
  return cell.tokens.map((token) => ("text" in token ? token.text : "")).join("");
}

/** The anchor GitHub makes from a heading. */
export function anchor(heading: string): string {
  return heading
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s_-]/gu, "")
    .trim()
    .replace(/\s/g, "-");
}

/** "**Done when** you see..." closes every step. */
export function isDoneWhen(token: Token): token is Tokens.Paragraph {
  return token.type === "paragraph" && token.raw.startsWith("**Done when**");
}

export function isForTheAi(token: Token): boolean {
  return "raw" in token && token.raw.startsWith("For the AI:");
}

/** Things people paste somewhere, so they get a copy button. */
const COPY_THESE = [
  /^(npm|npx|git|node|open|notepad) /,
  /^\/get-started$/,
  /^4242 /, // Stripe's test card
  /^landing-headline$/,
  /^http:\/\/localhost:3000/,
  /^https:\/\/eu\.i\.posthog\.com$/,
];

export function isCopyable(code: string): boolean {
  return COPY_THESE.some((shape) => shape.test(code));
}

/** Files whose whole content gets pasted into Supabase. */
export function isPastedFile(code: string): boolean {
  return /^supabase\/(migrations|templates)\/[\w-]+\.(sql|html)$/.test(code);
}

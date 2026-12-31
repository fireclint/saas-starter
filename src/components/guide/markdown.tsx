import { readFileSync } from "node:fs";
import { Fragment } from "react";
import type { Token, Tokens } from "marked";
import { cn } from "cn";
import { splitPlaceholders } from "@/lib/placeholders";
import { isCopyable, isDoneWhen, isForTheAi, isPastedFile } from "@/lib/guide";
import { CopyBlock, CopyInline } from "./copy";
import { DoneWhen } from "./progress";

/** Shows a piece of SETUP.md. `step` turns its "Done when" line into a button. */
export function Markdown({ tokens, step }: { tokens: Token[]; step?: number }) {
  return tokens
    .filter((token) => !isForTheAi(token))
    .map((token, index) => <Block key={index} token={token} step={step} />);
}

function Block({ token, step }: { token: Token; step?: number }) {
  switch (token.type) {
    case "paragraph":
      if (step && isDoneWhen(token)) {
        return (
          <DoneWhen step={step}>
            <Inline tokens={token.tokens} />
          </DoneWhen>
        );
      }
      return (
        <p className="max-w-[68ch] leading-relaxed text-pretty">
          <Inline tokens={(token as Tokens.Paragraph).tokens} />
        </p>
      );
    // The words of a list item. They only become a paragraph in a spaced-out list.
    case "text":
      return (
        <div className="max-w-[68ch] leading-relaxed text-pretty">
          <Inline tokens={(token as Tokens.Text).tokens ?? [token]} />
        </div>
      );
    case "list":
      return <List token={token as Tokens.List} />;
    case "table":
      return <Table token={token as Tokens.Table} />;
    case "code":
      return <Code token={token as Tokens.Code} />;
    case "blockquote":
      return <Prompt token={token as Tokens.Blockquote} />;
    default:
      return null;
  }
}

function List({ token }: { token: Tokens.List }) {
  const Tag = token.ordered ? "ol" : "ul";
  return (
    <Tag
      start={token.ordered ? Number(token.start) : undefined}
      className={cn(
        "space-y-5 pl-7 marker:font-heading marker:font-semibold marker:text-foreground",
        token.ordered ? "list-decimal" : "list-disc",
      )}
    >
      {token.items.map((item, index) => (
        <li key={index} className="space-y-4 pl-1.5">
          <Markdown tokens={item.tokens} />
        </li>
      ))}
    </Tag>
  );
}

function Table({ token }: { token: Tokens.Table }) {
  return (
    <div className="overflow-x-auto rounded-xl border">
      <table className="w-full min-w-lg text-left text-[0.9375rem] leading-relaxed">
        <thead className="bg-muted">
          <tr>
            {token.header.map((cell, index) => (
              <th key={index} className="px-4 py-2.5 font-medium">
                <Inline tokens={cell.tokens} />
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y border-t">
          {token.rows.map((row, index) => (
            <tr key={index}>
              {row.map((cell, column) => (
                <td key={column} className="px-4 py-3 align-top">
                  <Inline tokens={cell.tokens} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Terminals are dark, whatever the rest of the page is. */
const TERMINAL =
  "[--border:#2b3039] [--card:#16181d] [--foreground:#f0f1f4] [--muted-foreground:#a3a9b6] [--secondary:#2b3039]";

/**
 * Commands get a copy button. Examples and results don't, because you're not
 * meant to paste them anywhere. The words after the language are the label.
 */
function Code({ token }: { token: Tokens.Code }) {
  const [language, ...words] = (token.lang ?? "").split(" ");
  const isCommand = language === "bash";
  const label = words.join(" ") || (isCommand ? "Terminal" : "Example");
  return (
    <figure
      className={cn(
        "overflow-hidden rounded-xl border text-foreground",
        isCommand ? `${TERMINAL} bg-card scheme-dark` : "bg-muted",
      )}
    >
      <figcaption className="flex min-h-10 items-center justify-between gap-4 pr-1.5 pl-4 text-sm text-muted-foreground">
        {label}
        {isCommand && <CopyBlock text={token.text} />}
      </figcaption>
      <pre
        className={cn(
          "overflow-x-auto px-4 pt-1 pb-4 font-mono text-[0.8125rem] leading-relaxed",
          !isCommand && "wrap-anywhere whitespace-pre-wrap",
        )}
      >
        <code>
          {token.text.split("\n").map((line, index) => (
            <Fragment key={index}>
              {language === "ini" ? <Setting line={line} /> : <Line text={line} />}
              {"\n"}
            </Fragment>
          ))}
        </code>
      </pre>
    </figure>
  );
}

/** NAME=value, with the part you fill in standing out. */
function Setting({ line }: { line: string }) {
  const split = line.indexOf("=") + 1;
  return (
    <>
      <span className="text-muted-foreground">{line.slice(0, split)}</span>
      <span className="font-semibold">{line.slice(split)}</span>
    </>
  );
}

/** Paints ✓ like the real terminal does. */
function Line({ text }: { text: string }) {
  const [, before, rest] = /^(\s*✓)(.*)$/.exec(text) ?? [];
  if (!before) return <Placeholders text={text} />;
  return (
    <>
      <span className="font-bold text-(--green-screen)">{before}</span>
      {rest}
    </>
  );
}

/** Green like on the site, but with the brackets, because that's how they look in the file. */
function Placeholders({ text }: { text: string }) {
  return splitPlaceholders(text).map((part, index) =>
    part.isPlaceholder ? (
      <span key={index} className="placeholder-text">
        [[{part.text}]]
      </span>
    ) : (
      part.text
    ),
  );
}

/** Something to say to your AI. */
function Prompt({ token }: { token: Tokens.Blockquote }) {
  return (
    <figure className="overflow-hidden rounded-xl border bg-card">
      <figcaption className="flex min-h-10 items-center justify-between gap-4 border-b pr-1.5 pl-4 text-sm text-muted-foreground">
        Tell your AI
        <CopyBlock text={token.text} />
      </figcaption>
      <blockquote className="px-4 py-4">
        <Markdown tokens={token.tokens} />
      </blockquote>
    </figure>
  );
}

function Inline({ tokens }: { tokens: Token[] }) {
  return tokens.map((token, index) => <InlinePart key={index} token={token} />);
}

function InlinePart({ token }: { token: Token }) {
  switch (token.type) {
    case "strong":
      return (
        <strong className="font-semibold">
          <Inline tokens={(token as Tokens.Strong).tokens} />
        </strong>
      );
    case "em":
      return (
        <em>
          <Inline tokens={(token as Tokens.Em).tokens} />
        </em>
      );
    case "codespan":
      return <InlineCode code={(token as Tokens.Codespan).text} />;
    case "link":
      return <TextLink token={token as Tokens.Link} />;
    default:
      return "text" in token ? token.text : null;
  }
}

function TextLink({ token }: { token: Tokens.Link }) {
  const isHere = token.href.startsWith("#");
  return (
    <a
      href={token.href}
      {...(!isHere && { target: "_blank", rel: "noreferrer" })}
      className="font-medium break-words underline decoration-foreground/30 underline-offset-4 transition-colors hover:decoration-foreground"
    >
      <Inline tokens={token.tokens} />
    </a>
  );
}

function InlineCode({ code }: { code: string }) {
  if (isCopyable(code)) return <CopyInline>{code}</CopyInline>;
  const content = isPastedFile(code) ? readProjectFile(code) : null;
  if (content) return <CopyInline text={content}>{code}</CopyInline>;
  if (/^\[\[[^\]]+\]\]$/.test(code)) {
    return (
      <code className="font-mono text-[0.86em]">
        <Placeholders text={code} />
      </code>
    );
  }
  return (
    <code className="rounded-md bg-muted box-decoration-clone px-1.5 py-0.5 font-mono text-[0.86em] break-words">
      {code}
    </code>
  );
}

function readProjectFile(path: string): string | null {
  try {
    return readFileSync(path, "utf8");
  } catch {
    return null; // Renamed or deleted. Then it's only a name.
  }
}

import { readFileSync } from "node:fs";
import { Spline_Sans_Mono } from "next/font/google";
import { siteName } from "@/config/site";
import { parseGuide, type GuideSection } from "@/lib/guide";
import { getGuideStatus, type SectionStatus } from "@/lib/guide-status";
import { Markdown } from "./markdown";
import { Filmstrip, GuideProgress, StepNumber } from "./progress";
import { Sidebar } from "./sidebar";
import { StatusDot } from "./status";

const mono = Spline_Sans_Mono({ subsets: ["latin"], variable: "--font-code" });

/** The setup guide: SETUP.md with a menu, copy buttons and what's switched on right now. */
export function Guide() {
  const { title, intro, sections } = parseGuide(readFileSync("SETUP.md", "utf8"));
  const status = getGuideStatus(sections);
  const steps = sections.flatMap(({ step, id, title, gets }) =>
    step ? [{ step, id, gets: gets ?? title }] : [],
  );
  const finished = sections.flatMap(({ step, id }) => (step && status[id]?.finished ? [step] : []));

  return (
    <GuideProgress project={process.cwd()} finished={finished}>
      <div
        className={`${mono.variable} grid flex-1 [--font-mono:var(--font-code)] lg:grid-cols-[19rem_minmax(0,1fr)]`}
      >
        <Sidebar
          appName={siteName}
          items={sections.map(({ id, title, kind, step }) => ({
            id,
            title,
            kind,
            step,
            status: status[id],
          }))}
        />
        <main className="min-w-0 px-5 pt-10 pb-32 sm:px-10 lg:px-16 lg:pt-14">
          <div className="max-w-4xl">
            <h1 className="mb-8 text-5xl leading-[0.98] font-semibold tracking-[-0.035em] sm:text-7xl lg:mb-10">
              {title}
            </h1>
            <Filmstrip steps={steps} />
            <div className="mt-10 grid gap-x-8 gap-y-4 text-[0.9375rem] sm:grid-cols-2 xl:grid-cols-4">
              <Markdown tokens={intro} />
            </div>
            {sections.map((section) => (
              <Section key={section.id} section={section} status={status[section.id]} />
            ))}
          </div>
        </main>
      </div>
    </GuideProgress>
  );
}

function Section({ section, status }: { section: GuideSection; status?: SectionStatus }) {
  const { id, title, step, needs, tokens } = section;
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className="mt-16 scroll-mt-14 border-t pt-10 lg:mt-20 lg:-scroll-mt-px lg:pt-12"
    >
      <div className="flex items-start gap-4 sm:gap-5">
        {step && (
          <StepNumber step={step} className="size-11 rounded-lg text-2xl sm:size-13 sm:text-3xl" />
        )}
        <div className="min-w-0">
          <h2
            id={`${id}-title`}
            className="text-3xl leading-[1.08] font-semibold tracking-[-0.025em] sm:text-[2.6rem]"
          >
            {title}
          </h2>
          {(needs || status) && (
            <p className="mt-2.5 flex flex-wrap items-center gap-x-5 gap-y-1 text-muted-foreground">
              {status && (
                <span className="inline-flex items-center gap-2 text-foreground">
                  <StatusDot state={status.state} />
                  {status.label}
                </span>
              )}
              {status?.missing && (
                <span>
                  Still needs <code className="font-mono text-[0.86em]">{status.missing}</code> in
                  .env.local
                </span>
              )}
              {needs && <span>You need: {needs}</span>}
            </p>
          )}
        </div>
      </div>
      <div className="mt-7 space-y-5">
        <Markdown tokens={tokens} step={step} />
      </div>
    </section>
  );
}

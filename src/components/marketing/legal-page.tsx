import { Words } from "@/components/words";
import { site } from "@/config/site";

/** Delete this, and the paragraph below that shows it, once your pages are checked. */
const OWNER_NOTE =
  "[[This page is a starting point, not legal advice. Change what isn't true for you, have someone qualified check it, then delete this line.]]";

export type LegalSection = { heading: string; text: string[]; list?: string[] };

export function LegalPage({
  title,
  intro,
  sections,
}: {
  title: string;
  intro: string;
  sections: LegalSection[];
}) {
  return (
    <article className="page-width max-w-3xl pt-10 pb-24 sm:pt-20">
      <h1 className="section-heading">{title}</h1>
      <p className="mt-4 text-muted-foreground">
        Last updated <Words>{site.legalUpdated}</Words>
      </p>
      <p className="mt-6 leading-relaxed">
        <Words>{OWNER_NOTE}</Words>
      </p>
      <p className="mt-8 text-lg leading-relaxed">
        <Words>{intro}</Words>
      </p>
      {sections.map((section) => (
        <section key={section.heading} className="mt-12">
          <h2 className="text-2xl font-semibold tracking-tight">{section.heading}</h2>
          {section.text.map((paragraph) => (
            <p key={paragraph} className="mt-4 leading-relaxed">
              <Words>{paragraph}</Words>
            </p>
          ))}
          {section.list && (
            <ul className="mt-4 list-disc space-y-2 pl-5 leading-relaxed">
              {section.list.map((item) => (
                <li key={item}>
                  <Words>{item}</Words>
                </li>
              ))}
            </ul>
          )}
        </section>
      ))}
    </article>
  );
}

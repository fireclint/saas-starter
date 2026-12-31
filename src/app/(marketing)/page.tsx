import { LinkButton } from "@/components/link-button";
import { DemoVideo } from "@/components/marketing/demo-video";
import { HeadlineTest } from "@/components/marketing/headline-test";
import { Pricing } from "@/components/marketing/pricing";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Words } from "@/components/words";
import { landing } from "@/config/landing";

/** The landing page. Its words live in src/config/landing.ts. */
export default function LandingPage() {
  const { headline, steps, benefits, testimonials, questions, closing } = landing;

  return (
    <>
      <section className="page-width pt-10 pb-20 sm:pt-20 sm:pb-28">
        <HeadlineTest
          className="max-w-[17ch] text-[clamp(2.6rem,7.6vw,5.75rem)] leading-[1.04] font-semibold tracking-[-0.035em]"
          a={<Words>{headline.a}</Words>}
          b={<Words>{headline.b}</Words>}
        />
        <div className="mt-8 flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
          <p className="max-w-[52ch] text-lg leading-relaxed text-pretty text-muted-foreground sm:text-xl sm:leading-relaxed">
            <Words>{landing.subheadline}</Words>
          </p>
          <SignupButton />
        </div>
        <div className="mt-12 sm:mt-16">
          <DemoVideo />
        </div>
      </section>

      <section className="border-t">
        <div className="page-width py-20 sm:py-28">
          <h2 className="section-heading">
            <Words>{steps.heading}</Words>
          </h2>
          <ol className="mt-12 grid gap-10 md:grid-cols-3 md:gap-8">
            {steps.items.map((step, index) => (
              <li key={step.title}>
                <span
                  aria-hidden
                  className="font-heading text-6xl font-light tracking-tight text-muted-foreground/60"
                >
                  {index + 1}
                </span>
                <h3 className="mt-4 text-xl leading-snug font-semibold">
                  <Words>{step.title}</Words>
                </h3>
                <p className="mt-2 max-w-[38ch] leading-relaxed text-muted-foreground">
                  <Words>{step.text}</Words>
                </p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="bg-muted">
        <div className="page-width grid gap-12 py-20 sm:py-28 lg:grid-cols-[1fr_1.6fr]">
          <h2 className="section-heading lg:sticky lg:top-12 lg:self-start">
            <Words>{benefits.heading}</Words>
          </h2>
          <dl className="divide-y border-y">
            {benefits.items.map((benefit) => (
              <div key={benefit.title} className="grid gap-2 py-7 sm:grid-cols-2 sm:gap-8">
                <dt className="font-heading text-xl leading-snug font-semibold">
                  <Words>{benefit.title}</Words>
                </dt>
                <dd className="leading-relaxed text-muted-foreground">
                  <Words>{benefit.text}</Words>
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {testimonials.length > 0 && (
        <section className="page-width py-20 sm:py-28">
          <h2 className="section-heading">What customers say</h2>
          <div className="mt-12 grid gap-10 md:grid-cols-2">
            {testimonials.map((testimonial) => (
              <figure key={testimonial.quote}>
                <blockquote className="text-xl leading-relaxed">“{testimonial.quote}”</blockquote>
                <figcaption className="mt-4 text-muted-foreground">
                  {testimonial.name}, {testimonial.role}
                </figcaption>
              </figure>
            ))}
          </div>
        </section>
      )}

      <section id="pricing" className="page-width py-20 sm:py-28">
        <h2 className="section-heading mb-10">Pricing</h2>
        <Pricing />
      </section>

      <section id="questions" className="border-t">
        <div className="page-width grid gap-10 py-20 sm:py-28 lg:grid-cols-[1fr_1.6fr]">
          <h2 className="section-heading">
            <Words>{questions.heading}</Words>
          </h2>
          <Accordion>
            {questions.items.map((item) => (
              <AccordionItem key={item.question} value={item.question}>
                <AccordionTrigger className="py-5 text-lg">
                  <span>
                    <Words>{item.question}</Words>
                  </span>
                </AccordionTrigger>
                <AccordionContent className="max-w-[60ch] pb-6 text-base leading-relaxed text-muted-foreground">
                  <Words>{item.answer}</Words>
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </section>

      <section className="bg-foreground text-background">
        <div className="page-width flex flex-col gap-8 py-20 sm:py-28 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h2 className="max-w-[18ch] text-4xl leading-[1.06] font-semibold tracking-[-0.03em] sm:text-6xl">
              <Words>{closing.heading}</Words>
            </h2>
            <p className="mt-5 max-w-[48ch] text-lg opacity-75">
              <Words>{closing.text}</Words>
            </p>
          </div>
          <LinkButton
            href="/signup"
            variant="inverted"
            size="lg"
            className="self-start lg:self-auto"
          >
            {landing.button}
          </LinkButton>
        </div>
      </section>
    </>
  );
}

function SignupButton() {
  return (
    <div className="flex shrink-0 items-center gap-4">
      <LinkButton href="/signup" size="lg">
        {landing.button}
      </LinkButton>
      <span className="text-sm text-muted-foreground">{landing.buttonNote}</span>
    </div>
  );
}

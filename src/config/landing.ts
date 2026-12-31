import { billing, plans, site } from "./site";
import { formatPrice } from "@/lib/billing/prices";

/**
 * Every word on the landing page. Replace the [[placeholders]] with your own.
 * They show on green until you do, and each one tells you what to write.
 */

const proPrice = plans.pro.prices!;
const inWords = (amount: number) => formatPrice(amount, billing.currency);

type Testimonial = { quote: string; name: string; role: string };

export const landing = {
  /**
   * Two headlines, tested against each other. Half your visitors see "a" and
   * half see "b" once PostHog is on (see SETUP.md). Until then everyone sees "a".
   * Preview the second one at http://localhost:3000/?headline=b
   */
  headline: {
    a: "[[What people get]] without [[what they hate doing]]",
    b: "Stop [[the annoying thing]]. Start [[the good thing]].",
  },
  subheadline:
    site.name +
    " helps [[who it's for]] [[do what]]. [[Add one detail that makes it believable, like how long it takes.]]",
  button: "Try it free",
  buttonNote: "No card needed",

  /**
   * Your product video or ad. Save it in the public folder as demo.mp4, then
   * change null to "/demo.mp4". Until then you'll see a green screen.
   */
  video: null as string | null,

  steps: {
    heading: "How it works",
    items: [
      {
        title: "[[The first thing they do]]",
        text: "[[One sentence. Start with a verb, like Upload or Describe.]]",
      },
      {
        title: "[[What your app does with it]]",
        text: "[[Say what happens, not how the technology works.]]",
      },
      {
        title: "[[What they walk away with]]",
        text: "[[Describe the finished thing they can use.]]",
      },
    ],
  },

  benefits: {
    heading: "What changes for you",
    items: [
      {
        title: "[[Something they stop doing]]",
        text: "[[Name the chore that goes away and how often they had to do it.]]",
      },
      {
        title: "[[Something they save]]",
        text: "[[Time, money or stress. Only use a number you can prove.]]",
      },
      {
        title: "[[Something they can finally do]]",
        text: "[[What was out of reach before your app.]]",
      },
      {
        title: "[[Something they won't worry about]]",
        text: "[[Answer their biggest fear, like price or privacy.]]",
      },
    ],
  },

  /**
   * Leave this empty until you have real quotes from real customers. The section
   * stays hidden. Made-up reviews are against the law in the US, UK and EU.
   */
  testimonials: [] as Testimonial[],

  questions: {
    heading: "Questions",
    items: [
      {
        question: "How much does it cost?",
        answer: `It's free for ${plans.free.limits.adScriptsPerMonth} AI ad scripts a month. ${plans.pro.name} is ${inWords(proPrice.month)} a month, or ${inWords(proPrice.year)} a year.`,
      },
      {
        question: "Can I cancel any time?",
        answer: `Yes. Open Settings and choose Manage billing. You keep ${plans.pro.name} until the end of the time you paid for.`,
      },
      {
        question: "What happens to my files if I leave?",
        answer:
          "You can delete your account from Settings. That removes your files and your data for good.",
      },
      {
        question: "[[A question people ask before they buy]]",
        answer: "[[Your honest answer. Keep it short.]]",
      },
    ],
  },

  closing: {
    heading: "Ready to [[get the result]]?",
    text: `Start free with ${plans.free.limits.adScriptsPerMonth} AI ad scripts. Upgrade when you need more.`,
  },
};

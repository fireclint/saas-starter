# Rules for AI assistants

A small SaaS app: Next.js 16, Supabase, Stripe, Resend, Claude, GA4, Meta and PostHog. The owner may be new to code, so explain things in plain words and do the technical parts for them.

To set the app up or connect a service, follow SETUP.md. The owner can read the same guide at http://localhost:3000/guide.

## Never

- Don't open, print or ask for the contents of `.env.local` or `.env.live`. `npm run check` tests the keys without showing them.
- Don't give a secret a name that starts with `NEXT_PUBLIC_`. Every visitor can read those.
- Don't change an old file in `supabase/migrations`, and don't run `supabase db push` or `supabase config push`. This project's database changes are run by hand in Supabase's SQL editor.
- Don't make up reviews, customers, numbers or guarantees.
- Don't turn on `cacheComponents` in `next.config.ts`. The pages here aren't written for it.

## Always

- **Blank means off.** The app must run with every service missing. Ask `services` (`src/config/services.ts`, works in the browser) or `serverServices` (`src/lib/env.ts`, server only) before you use one. Read secrets only through `src/lib/env.ts`.
- **Check who is asking, on the server.** Every page, action and route that touches someone's data starts with `requireUser()` or `getUser()` from `src/lib/auth.ts`. Being inside `/dashboard` is not a check.
- **Never trust the browser** about price, plan or limits. Those come from `src/config/site.ts` and `getPlan()` in `src/lib/billing/subscription.ts`.
- **New table?** Write a new file in `supabase/migrations`, named with today's date and time. Copy section 6 of the first migration: row level security, one policy for each action, and grants. Without the grants nobody can reach the table. Ask the owner to run the file (SETUP.md, step 3), then make `src/lib/supabase/database.types.ts` match. `npm run db:types` does that if Docker is running.
- **New event?** Add it to `src/lib/tracking/events.ts`, then call `track()`. It respects the cookie choice and reaches every service.
- **Costs money each time?** Take a credit before you call, like `src/app/api/ai/ad-script/route.ts` does.
- **Words** live in `src/config`. Wrap anything the owner still has to fill in with `[[double brackets]]`.
- **A link that looks like a button** is `LinkButton`, not a `Button` inside a link.
- **Before you say it works**, run `npm run typecheck`, `npm run lint` and `npm run test`, and open the page.

## Where things are

| | |
| --- | --- |
| `src/config` | Name, prices, limits, landing page words |
| `src/app/(marketing)` | Landing page, pricing, legal pages |
| `src/app/(auth)`, `src/app/auth` | Login pages, and where login links arrive |
| `src/app/dashboard` | Pages for people who are logged in |
| `src/app/api` | AI, Stripe's messages, tracking |
| `src/app/guide`, `src/components/guide` | SETUP.md as a page, only while `npm run dev` runs. To change its words, change SETUP.md. |
| `src/lib/billing` | Checkout, plans, keeping up with Stripe |
| `src/lib/tracking` | Events and cookie rules |
| `src/components/ui` | shadcn/ui parts. Add more with `npx shadcn@latest add` |
| `supabase` | Database, access rules, login emails |
| `scripts` | `npm run check` and the Stripe helpers |

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

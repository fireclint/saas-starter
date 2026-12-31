# SaaS starter

A subscription web app with the boring parts already done: login, payments, a dashboard and a landing page. You bring the idea.

## Start here

You need [Node.js](https://nodejs.org) (take the version marked LTS) and [Claude Code](https://claude.com/claude-code). Node.js is the free program that runs Next.js on your computer. You install it once, and there's no separate server to set up.

1. Open a terminal and copy this template to your computer. Change `my-app` to your app's name:

   ```bash
   git clone https://github.com/fireclint/saas-starter.git my-app
   cd my-app
   claude
   ```

2. If Claude Code asks whether you trust this folder, say yes. Then type:

   ```
   /get-started
   ```

Claude sets everything up with you, one step at a time. You can stop whenever you like. Type `/get-started` again to pick up where you left off.

Once the app is running, open http://localhost:3000/guide to follow along. It's the whole guide on one page, with copy buttons and a live view of what's switched on.

It runs on your computer without any accounts. Each service stays off until you add its key, so you can start with nothing and switch things on as you need them.

**No Git?** Press the green **Code** button at the top of this page, then **Download ZIP**. Unzip it and open that folder in Claude Code.

**Don't press Fork.** Forks of a public project are public too, so anyone could read your app's code. Step 5 of the setup puts your copy in a private place of its own.

**Using another AI?** Open the folder in it and paste this:

> Read SETUP.md and set this up for me, one step at a time.

## What's in it

- **Landing page** with your words, price and product video. Green words are the ones you still have to fill in.
- **Login** with email, and with Google if you want it.
- **Payments** for one monthly or yearly plan. Customers can change their card or cancel by themselves.
- **Dashboard** with an example feature: an AI that writes video ad scripts, with a monthly limit for each plan.
- **File uploads** that only their owner can see.
- **Tracking** for Google Analytics, Meta ads and PostHog, with a cookie banner. The server reports sales too, so ad blockers can't hide them.
- **A headline A/B test**, ready to switch on.
- **A setup checker** that tests every key and tells you how to fix what's wrong.

Built with Next.js, Supabase, Stripe, Resend, Claude, Tailwind and shadcn/ui. [What it costs to run](SETUP.md#what-it-costs).

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Runs the app at http://localhost:3000 |
| `npm run check` | Tests your setup and says what to fix |
| `npm run check:live` | The same, for your live site |
| `npm run stripe:setup` | Puts your prices in Stripe |
| `npm run stripe:listen` | Passes Stripe's messages to your computer while you test |
| `npm run stripe:setup:live` | Connects Stripe to your live site |
| `npm run live:setup` | Makes the settings file for your live site |
| `npm run live:copy` | Copies your live settings, ready to paste into Vercel |
| `npm run test` | Runs the automated tests |

You don't need Docker. If you have it, `npm run db:start` runs a copy of Supabase on your computer, and `npm run db:test` checks that nobody can see anyone else's data.

## Good to know

The privacy policy, terms and cookie banner are a starting point, not legal advice. Have someone qualified check them before you launch.

## License

[MIT](LICENSE). Build whatever you want with it, including apps you charge for. It comes without a warranty.

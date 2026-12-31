# Set up your app

**Using Claude Code?** Open this folder in it and type `/get-started`. It does the work and asks when it needs you.

**Using another AI?** Tell it: *Read SETUP.md and set this up for me, one step at a time.*

**Doing it yourself?** Start at step 1.

| Step | What you get | What you need |
| --- | --- | --- |
| [1](#step-1-run-it-on-your-computer) | The app running on your computer | Node.js |
| [2](#step-2-make-it-yours) | Your name, words, price and color | Nothing new |
| [3](#step-3-login-database-and-files) | Login, a database and file uploads | Supabase |
| [4](#step-4-pretend-payments) | Test payments | Stripe |
| [5](#step-5-put-it-online) | Your site online | GitHub, Vercel and a domain |
| [6](#step-6-emails-to-real-people) | Signups from anyone, not just you | Resend |
| [7](#step-7-real-payments) | Real payments | Vercel Pro and a finished Stripe account |
| [Extras](#extras) | AI writer, visitor numbers, ad tracking, A/B tests, bot protection, Google login | Whichever you want |

Steps 1 to 4 cost nothing. Here's [what the rest costs](#what-it-costs). You can stop after any step and pick it up later. `npm run check` tells you what works and what doesn't.

## If you're the AI

You're helping someone who may never have used a terminal. Do the work for them and keep them out of trouble.

1. **Find out where they are.** If there's no `node_modules` folder, start at step 1. Otherwise run `npm run check` and start at the first step that isn't done.
2. **Go one step at a time.** Say in a sentence what the step gives them. Do everything you can yourself: run commands, edit files, open pages. Ask only for what you can't do, like making accounts, clicking in dashboards and choosing.
3. **Never ask for a key, password or code in the chat, and don't open `.env.local` or `.env.live`.** What you read ends up in the conversation. Claude Code is set to refuse, and that's not something to work around. Open the file in an editor for them (Mac: `open -t .env.local`, Windows: `notepad .env.local`), say which line, and let them paste the value and save. If a key lands in the chat anyway, have them delete it in that service and make a new one.
4. **Run `npm run check` after every step.** It tests each key without showing it, and says how to fix what's wrong. Don't move on while that step has a ✗.
5. **Ask first** before anything that costs money, takes real payments or puts something online.
6. **Never make up** reviews, customer numbers, results or guarantees for their site.
7. **Dashboards change.** If a button isn't where this guide says, ask what they see instead of guessing.
8. **The examples are examples.** Barkbook is a made-up app. Never use its words, or the fake keys, in theirs.
9. **They can follow along.** Once the app runs, tell them about http://localhost:3000/guide. It shows this file as a page, with what's switched on.

---

## Step 1. Run it on your computer

1. Install [Node.js](https://nodejs.org). Take the version marked LTS. `node --version` should say 22.22 or higher.
2. In this folder, install what the app needs:

   ```bash
   npm install
   ```

3. Check that everything is there:

   ```bash
   npm run check
   ```

   You should see something like this. A ✓ works, a ○ is worth knowing, and a ✗ needs fixing.

   ```text What you'll see
   Your app
     ✓ Node 24.11.1
     ○ 30 placeholders left in src/config/site.ts and src/config/landing.ts
         They're the words in [[double brackets]].

   Switched off: Supabase, Stripe, Resend, Claude, Google Analytics, Meta, PostHog, Turnstile. That's fine. Add a key to turn one on.

   Nothing is broken. The ○ lines are worth reading.
   ```

   The first time, this also makes `.env.local`, the file where your keys will go. It's blank for now, and blank means off. To open it later, run `open -t .env.local` on a Mac or `notepad .env.local` on Windows.
4. Start the app, and leave it running:

   ```bash
   npm run dev
   ```

5. Open http://localhost:3000
6. Keep http://localhost:3000/guide open in another tab. It's this guide with a menu, copy buttons and a live view of what's switched on.

**Done when** you see a page with green words on it. Green means it's waiting for your words. The **Setup** button in the corner shows what's switched on. Only you can see that button.

## Step 2. Make it yours

Answer these first:

1. What's your app called, and what does it do?
2. Who is it for? What do they do today, and what do they hate about it?
3. What will you charge, per month and per year?
4. Which business name and support email should the site show?
5. Do you have a brand color? Do you want it light or dark?
6. Do you have a short video of your product?

For the AI: ask these one at a time, then write the words and show them the page.

Then put your answers in these files:

| What | Where it goes |
| --- | --- |
| Name, description, email, company, prices | `src/config/site.ts` |
| Every word on the landing page | `src/config/landing.ts` |
| Brand color | The `--primary` line in `src/app/globals.css` |
| Light, dark or automatic | `theme` in `src/config/site.ts` |
| Video | Save it as `public/demo.mp4`, then set `video` in `src/config/landing.ts`. Keep it under 20 MB so your page loads fast. GitHub refuses files over 100 MB. |
| Privacy policy and terms | The two pages in `src/app/(marketing)`. They're a starting point, not legal advice. |

Here's how it looks for Barkbook, a made-up app for dog groomers. Everything in `[[double brackets]]` gets replaced, brackets included.

```ts Before, in src/config/landing.ts
a: "[[What people get]] without [[what they hate doing]]",
```

```ts After
a: "A full grooming calendar without the phone tag",
```

The name and description work the same way:

```ts src/config/site.ts
name: "Barkbook",
description: "Online booking for dog groomers who are tired of phone tag.",
supportEmail: "hello@barkbook.example",
```

The dashboard comes with a working example: an AI that writes video ad scripts. Keep it, or [swap it for your own idea](#build-your-own-feature).

**Done when** there's no green left and `npm run check` says your words are filled in. You can leave the legal pages until step 5.

## Step 3. Login, database and files

[Supabase](https://supabase.com) does all three.

1. Make an account, then a [new project](https://supabase.com/dashboard/new). Pick the region closest to your customers. Save the database password in your password manager. The app doesn't use it, but you may need it one day. Leave the other options as they are.
2. Copy three values into `.env.local`:

   | Line | Where to find it |
   | --- | --- |
   | `NEXT_PUBLIC_SUPABASE_URL` | [Connect](https://supabase.com/dashboard/project/_?showConnect=true). It looks like `https://abcdefgh.supabase.co`. |
   | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Same window. Starts with `sb_publishable_`. |
   | `SUPABASE_SECRET_KEY` | [API keys](https://supabase.com/dashboard/project/_/settings/api-keys). Starts with `sb_secret_`. |

   Paste each value right after the `=`, with no spaces or quotes. Then save the file.

   ```ini Example of .env.local
   NEXT_PUBLIC_SUPABASE_URL=https://abcdefgh.supabase.co
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
   SUPABASE_SECRET_KEY=sb_secret_...
   ```

3. Create the tables. Copy everything in `supabase/migrations/20260101000000_init.sql`, paste it into a [new query](https://supabase.com/dashboard/project/_/sql/new) and press **Run**. If Supabase shows a warning first, run it anyway: the file switches on the protection it warns about. "Success. No rows returned" means it worked. Run it only once.

   For the AI: put the file on their clipboard so they only have to paste. Mac: `pbcopy < supabase/migrations/20260101000000_init.sql`. Windows: `Get-Content supabase/migrations/20260101000000_init.sql | Set-Clipboard`.

4. Run `npm run check`. Supabase should now say:

   ```text What you'll see
   Supabase
     ✓ Connected to your project
     ✓ Your database tables are there
     ✓ Strangers can't read your customers' data
     ✓ File storage is private
   ```

5. Sign up at http://localhost:3000/signup **with the email address of your Supabase account**. Until step 6, Supabase only sends emails to its own project's team, and only two an hour.
6. Open the link in that email, in the same browser you signed up in.

**Done when** you're looking at your dashboard.

## Step 4. Pretend payments

1. Make a [Stripe](https://dashboard.stripe.com/register) account. Skip the questions about your business for now. If you already use Stripe for another app made from this template, add a new Stripe account for this one, or their plans will mix.
2. Switch to a sandbox, where all money is pretend. Click your account name in the top left, then **Switch to sandbox**, and pick or create one.
3. While you're in the sandbox, open [API keys](https://dashboard.stripe.com/apikeys). Copy the **secret key** into `STRIPE_SECRET_KEY` in `.env.local`. It starts with `sk_test_`.
4. Create your plan in Stripe, with the prices from `src/config/site.ts`:

   ```bash
   npm run stripe:setup
   ```

   ```text What you'll see
   Setting up Stripe in test mode

     Created the plan "Barkbook Pro"
     Created the price $19 a month
     Created the price $190 a year
     The billing page for customers is ready

   Stripe is ready.
   ```

5. Let Stripe reach your computer. Run this in a second terminal and leave it open while you test:

   ```bash
   npm run stripe:listen
   ```

6. Buy your own plan at http://localhost:3000/pricing. Use card number `4242 4242 4242 4242`, any future date and any three digits.

**Done when** Settings in your dashboard says you're on Pro. Press **Manage billing** there to see how customers change their card or cancel.

To change a price later, edit `src/config/site.ts` and run `npm run stripe:setup` again. People who already pay keep their old price.

Want a free trial? Set `trialDays` in the same file. Everyone gets one, and their card is charged when it ends.

## Step 5. Put it online

1. **Choose your address.** Buy a domain from any seller, such as [Vercel](https://vercel.com/domains/search), Cloudflare or Namecheap. Decide if your main address starts with `www` or not. Use exactly that one in every step below.
2. **Make your live settings.** They go in a second file, `.env.live`. This copies your keys over and adds your address. Put your own where it says `yourapp.com`:

   ```bash
   npm run live:setup https://yourapp.com
   ```

3. **Tell Stripe your address.** Skip this if Stripe is off. It still uses your test key, so money stays pretend until step 7.

   ```bash
   npm run stripe:setup:live
   ```

4. **Save your code on GitHub**, in a **private** repository of your own. Your `.env.local` and `.env.live` stay on your computer.

   If you got this template with `git clone`, your copy still points at the template. Disconnect it first, so your code goes to your own account:

   ```bash
   git remote remove origin
   ```

   Then use [GitHub Desktop](https://desktop.github.com), the easiest way if this is new to you. Add this folder, commit your changes, press **Publish repository** and keep it private.

   For the AI: run `git remote -v` first. Remove `origin` only if it points at `fireclint/saas-starter`. If it's their own repository, leave it. Check with `git status` that no `.env` file except `.env.example` goes in.

5. **Put it on Vercel.** Go to [vercel.com/new](https://vercel.com/new), sign in with GitHub and import your repository. Before you press Deploy, copy your live settings:

   ```bash
   npm run live:copy
   ```

   Open **Environment Variables**, paste into the first box, and deploy.
6. **Connect your domain.** In your Vercel project, open **Settings > Domains**, add your domain and do what it says. If Vercel adds both the `www` and the plain address, let the other one redirect to the one you chose.
7. **Tell Supabase your address.** Open [URL Configuration](https://supabase.com/dashboard/project/_/auth/url-configuration). Set **Site URL** to your address. Under **Redirect URLs**, add your address with `/**` at the end, and `http://localhost:3000/**`.
8. **Check it:**

   ```bash
   npm run check:live
   ```

   ```text What you'll see
   Your live site
     ✓ https://yourapp.com is online
     ✓ People can log in
     ✓ Your site hears Stripe
     ✓ Login emails lead back to your live site
   ```

9. On your live site, log in and buy your plan with the test card from step 4.

**Done when** `npm run check:live` has no ✗ and your live site says you're on Pro.

From now on:

- When you change your code, send it to GitHub. Vercel updates your site by itself.
- When you change a setting in `.env.live`, change it in Vercel too (**Settings > Environment Variables**), then redeploy (**Deployments**, the ⋯ menu, **Redeploy**). Your site keeps the old value until you do.
- Your computer and your live site use the same database. Be careful what you delete. If you'd rather keep them apart, make a second Supabase project, run the same file there, and put its three values in `.env.local`.

## Step 6. Emails to real people

Until you do this, nobody but you can sign up, because Supabase's own email only reaches your team. [Resend](https://resend.com) sends your emails from your own address. You need the domain from step 5.

1. Make an account. Under [Domains](https://resend.com/domains), add your domain. Resend shows you a few records. Add them where you manage your domain, and wait until Resend says **Verified**.
2. Under [API keys](https://resend.com/api-keys), make a key. In both `.env.local` and `.env.live`, set `RESEND_API_KEY` to it and `EMAIL_FROM` to the address your emails should come from.

   ```ini Example of .env.local and .env.live
   RESEND_API_KEY=re_...
   EMAIL_FROM=Your App <hello@yourapp.com>
   ```

3. Let Supabase use Resend. Open [Integrations](https://resend.com/settings/integrations) in Resend, press **Connect to Supabase**, and follow it until you've pressed **Configure SMTP Integration**.
4. Supabase still only sends about 30 emails an hour. Raise that under [Rate Limits](https://supabase.com/dashboard/project/_/auth/rate-limits). 100 is what Resend sends for free in a day.
5. Use the emails that come with this template. Their links work on any device and go straight to your site. In [Email Templates](https://supabase.com/dashboard/project/_/auth/templates), open each one, change the subject, and replace the message with the file:

   | Email | Subject | File |
   | --- | --- | --- |
   | Confirm sign up | Confirm your email | `supabase/templates/confirm-signup.html` |
   | Reset password | Reset your password | `supabase/templates/reset-password.html` |

6. Add the two new lines to Vercel and redeploy.
7. Run `npm run check:live`. Then sign up on your live site with an address that has nothing to do with your Supabase account.

**Done when** that second address gets the email and its link opens your dashboard.

From here on, the links in these emails always open your live site, even when you sign up on your computer. To test there, confirm on the live site, then log in at http://localhost:3000/login.

## Step 7. Real payments

1. **Move Vercel to Pro.** Their free plan doesn't allow sites that make money.
2. **Finish your Stripe account.** Leave the sandbox, then fill in your business and bank details where Stripe asks for them. Do this part yourself, not through an AI.
3. **Make a live key.** Outside the sandbox, open [API keys](https://dashboard.stripe.com/apikeys) and create a secret key. For its permissions, pick **Full access (except sensitive permissions)**, so a stolen key can't send your money away. Stripe shows it only once. Paste it into `STRIPE_SECRET_KEY` in `.env.live`. Your test key stays in `.env.local`.
4. **Set up the live side of Stripe:**

   ```bash
   npm run stripe:setup:live
   ```

5. **Update Vercel.** Change `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET` there to the new values in `.env.live`, then redeploy.
6. Run `npm run check:live`.
7. **Buy it once with a real card.** Check that Settings says you're on Pro. Then refund yourself in Stripe and cancel. Stripe keeps its fee, about $1 on a $19 plan.

**Done when** your own payment shows up in Stripe. Anyone who paid with a test card is back on the free plan, so nobody gets in for free.

You may owe sales tax or VAT. Stripe can work it out for you: set up [Stripe Tax](https://dashboard.stripe.com/tax), then turn on `automaticTax` in `src/config/site.ts`. Ask an accountant if you're not sure.

---

# Extras

Do these in any order. For each one: add the lines to `.env.local`, run `npm run check`, and try it on your computer. When it works, add the same lines to `.env.live` and to Vercel, then redeploy.

Tracking tools count your own visits too. Once you've seen one work, empty its lines in `.env.local` so your testing doesn't mix with real visitors.

## AI ad writer

Claude writes the scripts in the dashboard.

1. Make an account at [platform.claude.com](https://platform.claude.com). It's separate from a claude.ai login. Add some credit under Billing.
2. Set a [monthly spend limit](https://platform.claude.com/spending/spend-limits), so a mistake can't cost you more than that.
3. Create an [API key](https://platform.claude.com/keys/api-keys) and put it in `ANTHROPIC_API_KEY`.

   ```ini Example of .env.local
   ANTHROPIC_API_KEY=sk-ant-...
   ```

4. Write a script at http://localhost:3000/dashboard/scripts

How many scripts each plan gets, and which Claude model writes them, is in `src/config/site.ts`. Anthropic keeps what people type for 30 days with this model. Your privacy policy already says so.

## Google Analytics

Shows how many people visit, where they come from and how many sign up or buy.

1. In [Google Analytics](https://analytics.google.com), open **Admin** and create a property. Then open **Data streams**, add a **Web** stream with your address, and copy the measurement ID into `NEXT_PUBLIC_GA4_ID`. It starts with `G-`.
2. On the same page, open **Measurement Protocol API secrets**, create one, and put it in `GA4_API_SECRET`. Now sales count even if someone closes the page early.

   ```ini Example of .env.local
   NEXT_PUBLIC_GA4_ID=G-XXXXXXXXXX
   GA4_API_SECRET=...
   ```

3. Open your site, accept cookies, and look at **Reports > Realtime**. You should see yourself.

It counts `sign_up`, `begin_checkout`, `purchase` and `start_trial`.

## Meta ads

Tells Facebook and Instagram which ads bring customers. Your server reports sales too, so ad blockers can't hide them.

1. In [Events Manager](https://business.facebook.com/events_manager), connect a new data source, choose **Web**, and set it up yourself (**manually**). Copy the ID, a long number, into `NEXT_PUBLIC_META_PIXEL_ID`.
2. Open **Settings**, find **Conversions API** and press **Generate access token**. Put it in `META_ACCESS_TOKEN`.
3. Open **Test events** and copy the code that starts with `TEST` into `META_TEST_EVENT_CODE`.

   ```ini Example of .env.local
   NEXT_PUBLIC_META_PIXEL_ID=123456789012345
   META_ACCESS_TOKEN=EAA...
   META_TEST_EVENT_CODE=TEST12345
   ```

4. Run `npm run check`. A `PageView` should appear under **Test events**.
5. Now act like a customer: open your site, accept cookies, sign up with a new account and buy with the test card. You should see these arrive:

   | On your site | In Meta |
   | --- | --- |
   | Any page | PageView |
   | First visit to the dashboard | CompleteRegistration |
   | Pressing the buy button | InitiateCheckout |
   | Paying, or starting a free trial | Purchase, or StartTrial |

   The last three come twice, once from the browser and once from your server. Meta counts each pair as one.
6. Leave `META_TEST_EVENT_CODE` empty in `.env.live`.

Something missing? The **Setup** button on your own computer lists every event as it happens, and says if it was sent, blocked by the cookie choice, or failed.

## PostHog

Recordings of what visitors do, error reports and A/B tests.

1. Make an account at [posthog.com](https://posthog.com) and pick the US or the EU. Under **Settings > Project**, copy the project token into `NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN`. It starts with `phc_`. If you picked the EU, also set `NEXT_PUBLIC_POSTHOG_HOST` to `https://eu.i.posthog.com`.

   ```ini Example of .env.local
   NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN=phc_...
   NEXT_PUBLIC_POSTHOG_HOST=
   ```

2. In the same settings, make sure **Session replay** is on.
3. Open your site, accept cookies and click around. You should show up under **Activity** within a minute.

**Test two headlines.** Your landing page is ready for it. Half your visitors see headline `a` and half see `b`.

1. Write both in `src/config/landing.ts`. See the second one at http://localhost:3000/?headline=b
2. In PostHog, open **Experiments** and create one. Set the feature flag key to exactly `landing-headline`.
3. Keep the two variants PostHog suggests, `control` and `test`. `control` is headline `a` and `test` is headline `b`.
4. For the metric, pick the event `sign_up`. If it isn't in the list yet, sign up once on your own site first. Save the experiment, then press **Launch**.
5. Wait until PostHog says there's a winner. With few visitors that takes weeks. Then put the winning headline in `a`.

## Bot protection

Cloudflare Turnstile keeps bots from making fake accounts.

1. In [Cloudflare](https://dash.cloudflare.com/?to=/:account/turnstile), add a Turnstile widget. For hostnames, enter your domain and `localhost`.
2. Put the **site key** in `NEXT_PUBLIC_TURNSTILE_SITE_KEY`. If your site is online, add it there first (`.env.live`, Vercel, redeploy). Otherwise nobody can log in after the next step.
3. In Supabase, open [Bot and Abuse Protection](https://supabase.com/dashboard/project/_/auth/protection), turn on CAPTCHA protection, choose Turnstile and paste the **secret key**.
4. Run `npm run check`, then log in once to see that it works.

## Continue with Google

1. In [Google Cloud](https://console.cloud.google.com/auth/branding), create a project and fill in your app's name and email. Under [Audience](https://console.cloud.google.com/auth/audience), choose **External** and publish the app.
2. [Create a client](https://console.cloud.google.com/auth/clients/create) of the type **Web application**. Under **Authorized JavaScript origins**, add `http://localhost:3000` and your live address.
3. Open [Google in Supabase](https://supabase.com/dashboard/project/_/auth/providers?provider=Google). Copy the callback URL from there into **Authorized redirect URIs** in Google, and save.
4. Copy the client ID and client secret from Google into that same Supabase page, and turn Google on.
5. Set `NEXT_PUBLIC_GOOGLE_LOGIN` to `true`, run `npm run check`, and try the button on the login page.

---

# What it costs

Prices from December 2026. They change, so check the links.

| | Free | Paid |
| --- | --- | --- |
| [Vercel](https://vercel.com/pricing) puts your site online | Only for projects that don't make money | $20 a month. [Their terms](https://vercel.com/legal/terms) ask for this before you charge customers. |
| [Supabase](https://supabase.com/pricing) runs login and data | 2 projects, which pause after a week without use | From $25 a month |
| A domain | | Usually $10 to $20 a year |
| [Stripe](https://stripe.com/pricing) takes payments | No monthly fee | 2.9% + 30¢ for each US card payment, plus 0.7% because it's a subscription |
| [Resend](https://resend.com/pricing) sends emails | 3,000 a month, up to 100 a day | From $20 a month |
| [Claude](https://claude.com/pricing) writes the ad scripts | | About 12¢ a script at most |
| [PostHog](https://posthog.com/pricing) does A/B tests and recordings | 1 million events and 5,000 recordings a month | Pay for what you use |
| Google Analytics, Meta tracking, Turnstile | Free | |

# Build your own feature

The ad writer shows how the pieces fit together: a page, an AI call, a monthly limit for each plan, and a table where people only see their own rows. To swap it for your idea, tell your AI:

> Replace the ad script writer with [your idea]. Keep the login, the limits for each plan and the access rules. Follow AGENTS.md.

The more you say about who uses it and what they get, the better it turns out. For Barkbook, that could be:

> Replace the ad script writer with a reminder writer for dog groomers. They pick a customer, a dog and an appointment time, and Claude writes a friendly text message to send. Save the messages so they can reuse them. Free gets 10 a month and Pro gets 500. Keep the login, the limits for each plan and the access rules. Follow AGENTS.md.

If your idea needs a new table, the AI writes a new file in `supabase/migrations`. Run it in Supabase the same way as in step 3, then run `npm run check`.

# When something goes wrong

| What you see | What to do |
| --- | --- |
| A ✗ in `npm run check` | Do what the line under it says. |
| "Port 3000 is in use" | The app is already running somewhere. Close that one, or use it. |
| The login email never comes | Until step 6, only the email address of your Supabase account works, twice an hour. Look in your spam folder too. |
| "That link has expired or was already used" | Ask for a new one. Until step 6, open it in the same browser you signed up in. |
| You paid but you're still on Free | On your computer, check that `npm run stripe:listen` is open. On your live site, run `npm run check:live`. |
| You changed a setting and your live site didn't notice | Change it in Vercel too, then redeploy. |
| Nothing loads after a quiet week | Supabase pauses free projects nobody uses. Open yours at [supabase.com](https://supabase.com/dashboard) and restore it. |

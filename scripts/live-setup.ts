/**
 * Makes .env.live, the settings for your live site. It starts as a copy of
 * .env.local with your real address. Run it again to change the address.
 *
 *   npm run live:setup https://yourapp.com
 */
import { liveAddress, makeLiveSettings, stop } from "./lib/settings";

const typed = process.argv[2] ?? "";
const address = liveAddress({
  NEXT_PUBLIC_SITE_URL: typed.includes("://") ? typed : `https://${typed}`,
});
if (!address) {
  stop(
    "Add your site's address, with https:// in front and nothing after it. Like this: npm run live:setup https://yourapp.com",
  );
}
// The guide's example belongs to someone else. Stripe would send them your payments' messages.
if (/^https:\/\/(www\.)?yourapp\.com$/.test(address)) {
  stop("yourapp.com is only an example. Use the address of your own site.");
}

const { isNew } = makeLiveSettings(address);
console.log(
  isNew
    ? `\nMade .env.live for ${address}, with the keys from .env.local.\n`
    : `\nThe address in .env.live is now ${address}. Everything else in it stayed the same.\n`,
);

/**
 * Copies the settings for your live site, ready to paste into Vercel. It leaves
 * out blank ones, and it doesn't show your keys on the screen.
 *
 *   npm run live:copy
 */
import { spawnSync } from "node:child_process";
import { readSettings, stop } from "./lib/settings";

const clipboards: Record<string, string[][]> = {
  darwin: [["pbcopy"]],
  win32: [
    [
      "powershell",
      "-NoProfile",
      "-Command",
      "[Console]::InputEncoding = [Text.Encoding]::UTF8; Set-Clipboard -Value ([Console]::In.ReadToEnd())",
    ],
  ],
  linux: [["wl-copy"], ["xclip", "-selection", "clipboard"], ["clip.exe"]],
};

const filledIn = Object.entries(readSettings(".env.live")).filter(([, value]) => value);
const text = filledIn
  .map(([name, value]) => (/[\s#]/.test(value!) ? `${name}="${value}"` : `${name}=${value}`))
  .join("\n");

const copied = (clipboards[process.platform] ?? []).some(
  ([command, ...options]) => spawnSync(command, options, { input: text }).status === 0,
);
if (!copied) {
  stop(
    "Couldn't reach your clipboard. Open .env.live and copy the lines that have a value yourself.",
  );
}
console.log(
  `\nCopied ${filledIn.length} settings:\n  ${filledIn.map(([name]) => name).join("\n  ")}`,
);
console.log("\nIn Vercel, paste them into the first box under Environment Variables.\n");

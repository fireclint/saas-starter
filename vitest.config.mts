import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const path = (relative: string) => fileURLToPath(new URL(relative, import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      "@": path("./src"),
      // This package only exists to stop secret code from reaching the browser.
      // Tests run outside Next.js, so they use an empty stand-in.
      "server-only": path("./tests/empty.ts"),
    },
  },
  test: { include: ["tests/**/*.test.ts"] },
});

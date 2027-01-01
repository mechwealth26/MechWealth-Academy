import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import path from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    include: ["tests/**/*.test.{ts,tsx}"],
    setupFiles: ["tests/setup.ts"],
  },
  resolve: {
    alias: {
      "@": projectRoot,
      // Next resolves this marker for Server Components. Vitest runs outside that bundler.
      "server-only": path.join(projectRoot, "node_modules/next/dist/compiled/server-only/empty.js"),
    },
  },
});

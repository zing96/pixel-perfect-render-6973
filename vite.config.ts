import { defineConfig } from "@lovable.dev/vite-tanstack-config";

// Netlify's adapter mutates browser globals at import time; load only on Netlify.
const netlify = process.env["NETLIFY"] === "true"
  ? (await import("@netlify/vite-plugin-tanstack-start")).default
  : undefined;

export default defineConfig({
  // Replace Lovable's default Cloudflare Nitro target with Netlify's adapter.
  ...(netlify ? { nitro: false as const } : {}),
  tanstackStart: {
    server: { entry: "server" },
  },
  vite: {
    plugins: netlify ? [netlify()] : [],
  },
});

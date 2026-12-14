import path from "node:path";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vitest/config";

// One package, eight entries. The chat (`index.html`) is the companion's
// conversation page, served at `/`; the cortex view (`cortex.html`) is the graph
// console, served under `/cortex/` with the `<base data-cortex-base>` tag its
// host rewrites; the memory page (`memory.html`) is the memory browser, served
// under `/memory/`; the people view (`people.html`) is the roster and a person's
// page, served under `/people/`; the ontology page (`ontology.html`) is the
// model and instance browser, served under `/ontology/`; the settings console
// (`settings.html`) is the operator's page of forms, served under `/settings/`;
// the tools page (`tools.html`) is the tool catalog and the MCP server list,
// served under `/tools/`; the metrics page (`metrics.html`) is the brain in
// numbers, served under `/metrics/`. All eight are built into ./dist, which `npm run
// bundle` packs into the release zip the eidos host embeds (`internal/ui` in
// that repository).
//
// The dev server proxies to whichever backend owns a path. The two differ: a
// chat turn and `/api/info` belong to a running `eidos serve`, while the cortex
// view's JSON API is the `server/cortex` package's own (`serve` mounts it under
// `/cortex/api`, so the production page resolves it against its base; in dev the
// page is at the root, so plain `/api` is proxied to a cortex API dev server).
const eidos = `http://127.0.0.1:${process.env.EIDOS_PORT ?? "8080"}`;
// CORTEX_LIVE_PORT is the pre-rename alias, kept for a developer whose shell
// still exports it (the same one-release shim as the storage keys).
const cortex = `http://127.0.0.1:${process.env.CORTEX_VIEW_PORT ?? process.env.CORTEX_LIVE_PORT ?? "46377"}`;

export default defineConfig({
  // Relative asset URLs: each page may be mounted under a prefix of a mux.
  base: "./",
  plugins: [react(), tailwindcss()],
  resolve: {
    // `@` is the shared layer (components/ui, components/ai-elements,
    // lib/utils); each app has an alias of its own so an import says which
    // half it belongs to.
    alias: {
      "@": path.resolve(import.meta.dirname, "src"),
      "@chat": path.resolve(import.meta.dirname, "src/chat"),
      "@cortex": path.resolve(import.meta.dirname, "src/cortex"),
      "@memory": path.resolve(import.meta.dirname, "src/memory"),
      "@metrics": path.resolve(import.meta.dirname, "src/metrics"),
      "@ontology": path.resolve(import.meta.dirname, "src/ontology"),
      "@people": path.resolve(import.meta.dirname, "src/people"),
      "@settings": path.resolve(import.meta.dirname, "src/settings"),
      "@tools": path.resolve(import.meta.dirname, "src/tools"),
    },
  },
  server: {
    proxy: {
      // The chat's endpoints, most specific first. `/api/info` and the
      // transcript export are the chat's; the rest of `/api` is the cortex view's.
      "/agui": { target: eidos, changeOrigin: false },
      "/api/info": { target: eidos, changeOrigin: false },
      "/api/stats": { target: eidos, changeOrigin: false },
      "/api/conversations": { target: eidos, changeOrigin: false },
      "/api/steer": { target: eidos, changeOrigin: false },
      "/api/proactive": { target: eidos, changeOrigin: false },
      "/api/voice": { target: eidos, changeOrigin: false },
      "/api": { target: cortex, changeOrigin: false },
      "/cortex": { target: eidos, changeOrigin: false },
      "/memory": { target: eidos, changeOrigin: false },
      "/metrics": { target: eidos, changeOrigin: false },
      "/people": { target: eidos, changeOrigin: false },
      "/ontology": { target: eidos, changeOrigin: false },
      "/settings": { target: eidos, changeOrigin: false },
      "/tools": { target: eidos, changeOrigin: false },
    },
  },
  build: {
    outDir: "dist",
    emptyOutDir: true,
    assetsDir: "assets",
    sourcemap: false,
    rolldownOptions: {
      input: {
        chat: path.resolve(import.meta.dirname, "index.html"),
        cortex: path.resolve(import.meta.dirname, "cortex.html"),
        memory: path.resolve(import.meta.dirname, "memory.html"),
        metrics: path.resolve(import.meta.dirname, "metrics.html"),
        ontology: path.resolve(import.meta.dirname, "ontology.html"),
        people: path.resolve(import.meta.dirname, "people.html"),
        settings: path.resolve(import.meta.dirname, "settings.html"),
        tools: path.resolve(import.meta.dirname, "tools.html"),
      },
      output: {
        codeSplitting: {
          groups: [
            // three is pinned, large, and only the cortex view's graph and
            // library pages load it. It is pure ESM with no dependencies, so in
            // a chunk of its own nothing else's hash leaks into its file name:
            // the name changes only when three does, or when the app starts
            // using a part of it it did not before, and a browser keeps it
            // cached across the app releases in between.
            // The force-graph libraries stay with the page: one of them is
            // CommonJS, and the interop helpers it needs live in the app's
            // chunk, whose name changes with every build.
            { name: "three", test: /node_modules[\\/]three[\\/]/ },
          ],
        },
      },
    },
    // The three chunk and the chat's syntax-highlighted code renderer are both
    // large by nature and loaded lazily; the default 500 kB warning is noise.
    chunkSizeWarningLimit: 1400,
  },
  test: { environment: "node", include: ["src/**/*.test.ts"] },
});

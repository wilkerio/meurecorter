// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - TanStack devtools (dev-only, first), tanstackStart, viteReact, tailwindcss, tsConfigPaths,
//     nitro (build-only using cloudflare as a default target), VITE_* env injection, @ path alias,
//     React/TanStack dedupe, error logger plugins, and sandbox detection (port/host/strictPort).
// You can pass additional config via defineConfig({ vite: { ... }, etc... }) if needed.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";

// Public backend config (publishable, safe to ship). .env is not versioned, so published
// builds would otherwise miss these values.
const PUBLIC_SUPABASE_URL = process.env['VITE_SUPABASE_URL'] || "https://c--63b54b8e-340a-4e48-965c-78fab58b2bcf-prod.lovable.cloud";
const PUBLIC_SUPABASE_KEY = process.env['VITE_SUPABASE_PUBLISHABLE_KEY'] || "sb_publishable_1lUPviS0h-si1BDr8ITmGQ_EuNxTgRg";
const PUBLIC_SUPABASE_PROJECT_ID = process.env['VITE_SUPABASE_PROJECT_ID'] || "tnrkrfckdxoobpiujouv";

export default defineConfig({
  vite: {
    define: {
      "import.meta.env.VITE_SUPABASE_URL": JSON.stringify(PUBLIC_SUPABASE_URL),
      "import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY": JSON.stringify(PUBLIC_SUPABASE_KEY),
      "import.meta.env.VITE_SUPABASE_PROJECT_ID": JSON.stringify(PUBLIC_SUPABASE_PROJECT_ID),
    },
  },
  tanstackStart: {
    // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
    // nitro/vite builds from this
    server: { entry: "server" },
  },
});

import { fileURLToPath, URL } from "node:url";

import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";

export default defineConfig(({ mode }) => {
  // Server code reads process.env, which Vite leaves alone: load every
  // variable from .env files into it. Real env vars win.
  Object.assign(process.env, loadEnv(mode, process.cwd(), ""), process.env);

  return {
    plugins: [
      tanstackStart({
        // Server code (database, secrets) never reaches the browser bundle.
        // Schemas are shared with clients, so they may.
        importProtection: {
          client: {
            excludeFiles: [
              "**/node_modules/**",
              "**/src/server/**/*.schemas.ts",
            ],
            files: ["**/src/server/**"],
          },
        },
      }),
      react(),
      tailwindcss(),
    ],
    resolve: {
      alias: { "@": fileURLToPath(new URL("src", import.meta.url)) },
    },
    // 3000 is a common default; keep clear of other local projects.
    server: { port: 3001, strictPort: true },
  };
});

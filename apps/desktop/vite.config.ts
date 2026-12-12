import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, URL } from "node:url";

import babel from "@rolldown/plugin-babel";
import tailwindcss from "@tailwindcss/vite";
import { tanstackRouter } from "@tanstack/router-plugin/vite";
import react, { reactCompilerPreset } from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import type { Plugin } from "vite";

const host = process.env.TAURI_DEV_HOST ?? "";
const debug = process.env.TAURI_ENV_DEBUG === "true";

/**
 * Rewrites `import { AlertCircleIcon } from "@hugeicons/core-free-icons"` into
 * one import per icon file. The package index re-exports ~5,000 icons: a
 * production build would tree-shake them anyway, but in dev Vite would
 * pre-bundle all of them. Per-file imports load only the icons we use, in
 * both modes.
 */
const hugeiconsPerIcon = (): Plugin => {
  const pkg = "@hugeicons/core-free-icons";
  const index = fileURLToPath(import.meta.resolve(pkg));
  const files = new Map<string, string>();
  for (const { groups } of readFileSync(index, "utf-8").matchAll(
    /export \{ (?<names>[^}]+) \} from '\.\/(?<file>[^']+)'/gu
  )) {
    for (const { groups: alias } of (groups?.names ?? "").matchAll(
      /as (?<name>\w+)/gu
    )) {
      files.set(
        alias?.name ?? "",
        path.join(path.dirname(index), groups?.file ?? "")
      );
    }
  }
  const imports = new RegExp(
    String.raw`import\s*\{([^}]+)\}\s*from\s*["']${pkg}["'];?`,
    "gu"
  );

  return {
    enforce: "pre",
    name: "hugeicons-per-icon",
    transform(code, id) {
      if (id.includes("/node_modules/") || !code.includes(pkg)) {
        return null;
      }
      return code.replaceAll(imports, (_, specifiers: string) =>
        specifiers
          .split(",")
          .map((specifier) => specifier.trim())
          .filter(Boolean)
          .map((specifier) => {
            const [name = "", local = name] = specifier.split(/\s+as\s+/u);
            const file = files.get(name);
            if (file === undefined) {
              throw new Error(`Unknown Hugeicons icon: ${name}`);
            }
            return `import ${local} from ${JSON.stringify(file)};`;
          })
          .join("\n")
      );
    },
  };
};

// https://v2.tauri.app/start/frontend/vite/
export default defineConfig({
  plugins: [
    // Must run before React: it generates src/routeTree.gen.ts and splits route code.
    tanstackRouter({ autoCodeSplitting: true, target: "react" }),
    hugeiconsPerIcon(),
    react(),
    babel({ presets: [reactCompilerPreset()] }),
    tailwindcss(),
  ],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("src", import.meta.url)),
      // Schemas shared with the web app's server (tsconfig.json).
      "@server": fileURLToPath(new URL("../web/src/server", import.meta.url)),
    },
  },
  // Tauri: keep Rust errors visible and use a fixed port.
  clearScreen: false,
  server: {
    port: 1420,
    strictPort: true,
    host: host === "" ? false : host,
    hmr: host === "" ? undefined : { protocol: "ws", host, port: 1421 },
    watch: { ignored: ["**/src-tauri/**"] },
  },
  envPrefix: ["VITE_", "TAURI_ENV_*"],
  build: {
    // Tauri uses WebKit on macOS/Linux and Chromium (WebView2) on Windows.
    target:
      process.env.TAURI_ENV_PLATFORM === "windows" ? "chrome105" : "safari15",
    minify: debug ? false : "oxc",
    sourcemap: debug,
  },
});

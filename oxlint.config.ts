import { defineConfig } from "oxlint";
import core from "ultracite/oxlint/core";
import react from "ultracite/oxlint/react";
import shadcn from "ultracite/oxlint/shadcn";

export default defineConfig({
  env: core.env,
  extends: [core, react, shadcn],
  // TanStack Router writes routeTree.gen.ts; never edit it by hand.
  ignorePatterns: [...core.ignorePatterns, "**/routeTree.gen.ts"],
  jsPlugins: shadcn.jsPlugins,
  options: { typeAware: true },
});

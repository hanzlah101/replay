import { defineConfig } from "drizzle-kit";
import { loadEnv } from "vite";

// Same env files as the app (.env, .env.local); real env vars win.
const { DATABASE_URL = "" } = loadEnv(
  "development",
  process.cwd(),
  "DATABASE_URL"
);

export default defineConfig({
  casing: "snake_case",
  dbCredentials: { url: DATABASE_URL },
  dialect: "postgresql",
  out: "./drizzle",
  schema: "./src/server/db/schema.ts",
});

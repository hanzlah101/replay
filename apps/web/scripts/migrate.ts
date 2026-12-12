// Applies the committed migrations in ./drizzle, for production, where
// drizzle-kit (a dev dependency) isn't installed. Locally, use `db:migrate`.
import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";

const url = Bun.env.DATABASE_URL;
if (url === undefined || url === "") {
  throw new Error("DATABASE_URL is missing.");
}

const client = postgres(url, {
  max: 1,
  onnotice: () => {
    // Postgres notes that the migrations table already exists; not news.
  },
});
await migrate(drizzle(client), {
  migrationsFolder: new URL("../drizzle", import.meta.url).pathname,
});
await client.end();
console.log("Migrations applied.");

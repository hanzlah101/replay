import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";

import { env } from "@/server/env";

export const db = drizzle(postgres(env.DATABASE_URL), { casing: "snake_case" });

import { sql } from "drizzle-orm";
import { index, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

/**
 * A meeting, shared by everyone in its organization. Only metadata lives
 * here: audio, transcripts and notes stay on the device that recorded them.
 */
export const meetings = pgTable(
  "meetings",
  {
    // Postgres 18 generates time-ordered UUIDs natively.
    id: uuid()
      .primaryKey()
      .default(sql`uuidv7()`),
    // Clerk IDs: the organization that owns it and the user who created it.
    organizationId: text().notNull(),
    createdBy: text().notNull(),
    title: text().notNull(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  // Lists page through an organization's meetings by ID, newest first.
  (table) => [index().on(table.organizationId, table.id.desc())]
);

export type Meeting = typeof meetings.$inferSelect;

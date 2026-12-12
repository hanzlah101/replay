import { and, desc, eq, ilike, lt } from "drizzle-orm";

import { db } from "@/server/db/client";
import { meetings } from "@/server/db/schema";
import { MEETINGS_PAGE_SIZE } from "@/server/modules/meetings/meetings.constants";
import {
  createMeetingSchema,
  listMeetingsSchema,
} from "@/server/modules/meetings/meetings.schemas";
import { protectedOS } from "@/server/orpc";

/** Escapes LIKE's wildcards, so a search for "50%" finds that text. */
const escapeLike = (value: string) => value.replaceAll(/[\\%_]/gu, "\\$&");

export const meetingsRouter = {
  /**
   * One page of the organization's meetings, newest first, optionally
   * filtered by title. Keyset-paginated on the ID: pass `nextCursor` back as
   * `cursor` for the next page; it is null on the last one. `total` counts
   * every meeting that matches, across all pages.
   */
  list: protectedOS
    .input(listMeetingsSchema)
    .handler(async ({ context, input }) => {
      const matches = and(
        eq(meetings.organizationId, context.organizationId),
        // ponytail: a sequential scan of the organization's titles; add a
        // pg_trgm index if organizations grow to many thousands of meetings.
        input.query === undefined
          ? undefined
          : ilike(meetings.title, `%${escapeLike(input.query)}%`)
      );
      const [rows, total] = await Promise.all([
        db
          .select()
          .from(meetings)
          .where(
            and(
              matches,
              input.cursor === undefined
                ? undefined
                : lt(meetings.id, input.cursor)
            )
          )
          .orderBy(desc(meetings.id))
          // One extra row says whether another page follows.
          .limit(MEETINGS_PAGE_SIZE + 1),
        db.$count(meetings, matches),
      ]);

      const items = rows.slice(0, MEETINGS_PAGE_SIZE);
      const hasMore = rows.length > MEETINGS_PAGE_SIZE;
      return {
        items,
        nextCursor: hasMore ? (items.at(-1)?.id ?? null) : null,
        total,
      };
    }),

  create: protectedOS
    .input(createMeetingSchema)
    .handler(async ({ context, input }) => {
      const [meeting] = await db
        .insert(meetings)
        .values({
          createdBy: context.userId,
          organizationId: context.organizationId,
          title: input.title,
        })
        .returning();
      if (!meeting) {
        throw new Error("The meeting wasn't saved.");
      }
      return meeting;
    }),
};

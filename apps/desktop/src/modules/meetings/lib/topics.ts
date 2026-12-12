import type { MeetingSummary } from "@server/modules/meetings/meetings.schemas";

type Topics = MeetingSummary["topics"];

/** A stretch of the recording about one topic. */
export interface Chapter {
  /** Null for the stretch before the first topic. */
  title: string | null;
  start: number;
  /** How long it lasts. */
  seconds: number;
}

/**
 * The index of the topic being played `seconds` in: the one that started
 * last. -1 before the first topic, or when no topic has a known start.
 */
export const topicAt = (topics: Topics, seconds: number) => {
  let current = -1;
  let latest = -1;
  for (const [index, { at }] of topics.entries()) {
    if (at !== null && at <= seconds && at >= latest) {
      current = index;
      latest = at;
    }
  }
  return current;
};

/**
 * The recording split at each topic's start, like chapters, up to `duration`.
 * Topics without a known start are left out, and whatever comes before the
 * first topic is a chapter with no title.
 */
export const chaptersOf = (topics: Topics, duration: number) => {
  const starts = topics
    .flatMap(({ at, title }) => (at === null ? [] : [{ start: at, title }]))
    // oxlint-disable-next-line unicorn/no-array-sort -- toSorted isn't in the ES2022 lib, and flatMap's array is ours to sort
    .sort((a, b) => a.start - b.start);
  const lead = starts[0]?.start;
  const all =
    lead !== undefined && lead > 0
      ? [{ start: 0, title: null }, ...starts]
      : starts;
  return all.map((chapter, index): Chapter => ({
    ...chapter,
    seconds: Math.max(0, (all[index + 1]?.start ?? duration) - chapter.start),
  }));
};

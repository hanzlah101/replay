import assert from "node:assert/strict";
import { test } from "node:test";

import { formatClock, formatDuration } from "@/modules/meetings/lib/format";
import { chaptersOf, topicAt } from "@/modules/meetings/lib/topics";

const topic = (title: string, at: number | null) => ({ at, points: [], title });
const TOPICS = [topic("Intro", 30), topic("Unplaced", null), topic("Plan", 90)];

void test("finds the topic being played", () => {
  assert.equal(topicAt(TOPICS, 0), -1);
  assert.equal(topicAt(TOPICS, 30), 0);
  assert.equal(topicAt(TOPICS, 89), 0);
  assert.equal(topicAt(TOPICS, 500), 2);
  assert.equal(topicAt([topic("Unplaced", null)], 10), -1);
});

void test("splits the recording into chapters", () => {
  assert.deepEqual(chaptersOf(TOPICS, 120), [
    { seconds: 30, start: 0, title: null },
    { seconds: 60, start: 30, title: "Intro" },
    { seconds: 30, start: 90, title: "Plan" },
  ]);
  // Out of order, starting at zero, and a length not known yet.
  assert.deepEqual(chaptersOf([topic("B", 50), topic("A", 0)], 0), [
    { seconds: 50, start: 0, title: "A" },
    { seconds: 0, start: 50, title: "B" },
  ]);
  assert.deepEqual(chaptersOf([], 120), []);
});

void test("formats moments and lengths", () => {
  assert.equal(formatClock(0), "0:00");
  assert.equal(formatClock(113.66), "1:53");
  assert.equal(formatClock(3723), "1:02:03");
  assert.equal(formatDuration(45), "45 sec");
  assert.equal(formatDuration(113.66), "2 min");
  assert.equal(formatDuration(3600), "1 hr");
  assert.equal(formatDuration(3840), "1 hr 4 min");
});

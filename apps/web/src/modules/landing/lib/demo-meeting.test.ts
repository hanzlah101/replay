import assert from "node:assert/strict";
import { test } from "node:test";

import {
  activeTopicIndex,
  formatTime,
  speechPeaks,
} from "@/modules/landing/lib/demo-meeting";

void test("formatTime pads minutes and seconds", () => {
  assert.equal(formatTime(0), "00:00");
  assert.equal(formatTime(75.9), "01:15");
  assert.equal(formatTime(1458), "24:18");
});

void test("activeTopicIndex picks the last topic that has started", () => {
  const topics = [{ start: 0 }, { start: 100 }, { start: 200 }];
  assert.equal(activeTopicIndex(topics, 0), 0);
  assert.equal(activeTopicIndex(topics, 199), 1);
  assert.equal(activeTopicIndex(topics, 500), 2);
});

void test("speechPeaks is deterministic and stays in range", () => {
  const peaks = speechPeaks(120);
  assert.deepEqual(peaks, speechPeaks(120));
  assert.ok(peaks.every((peak) => peak >= 0.08 && peak <= 1));
});

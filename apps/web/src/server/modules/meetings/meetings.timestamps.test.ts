import assert from "node:assert/strict";
import { test } from "node:test";

import {
  formatTimestamp,
  parseTimestamp,
} from "@/server/modules/meetings/meetings.timestamps";

void test("reads the model's timestamps", () => {
  assert.equal(parseTimestamp("00:00", 120), 0);
  assert.equal(parseTimestamp("01:32", 120), 92);
  assert.equal(parseTimestamp(" 1:02:03 ", null), 3723);
  // Minutes may run past 59 when the model skips the hours.
  assert.equal(parseTimestamp("75:30", 5000), 4530);
});

void test("drops what isn't a moment in the recording", () => {
  assert.equal(parseTimestamp(null, 120), null);
  assert.equal(parseTimestamp("", 120), null);
  assert.equal(parseTimestamp("about halfway", 120), null);
  assert.equal(parseTimestamp("1:5", 120), null);
  assert.equal(parseTimestamp("-1:05", 120), null);
  // Past the end, beyond the tolerance for a moment at the very end.
  assert.equal(parseTimestamp("02:02", 120), 122);
  assert.equal(parseTimestamp("02:03", 120), null);
});

void test("writes timestamps the way it reads them", () => {
  assert.equal(formatTimestamp(113.66), "01:54");
  assert.equal(formatTimestamp(3723), "1:02:03");
  assert.equal(parseTimestamp(formatTimestamp(3723), null), 3723);
});

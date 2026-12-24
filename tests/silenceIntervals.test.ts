import assert from "node:assert/strict";
import test from "node:test";
import { silenceIntervals } from "../scripts/lib/silence-intervals.mjs";

test("silence event parser pairs ordered events and ignores incomplete intervals", () => {
  assert.deepEqual(
    silenceIntervals(
      "silence_end: 0.1\nsilence_start: 2.5\nother output\nsilence_end: 2.8\nsilence_start: 9",
    ),
    [[2.5, 2.8]],
  );
  assert.deepEqual(
    silenceIntervals(
      "silence_start: 1\nsilence_start: 1.1\nsilence_end: 2\nsilence_start: 3\nsilence_end: 4",
    ),
    [
      [1, 2],
      [3, 4],
    ],
  );
  assert.deepEqual(silenceIntervals("silence_start: 2\n".repeat(10_000)), []);
});

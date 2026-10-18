import assert from "node:assert/strict";
import test from "node:test";
import { withinAcceptedRanges } from "./healthRanges";

test("one out-of-range reading is dropped instead of sinking the whole sync", () => {
  const kept = withinAcceptedRanges({ steps: 8200, hrvMs: 412, sleepHours: 7.5 });
  assert.equal(kept.steps, 8200);
  assert.equal(kept.sleepHours, 7.5);
  assert.equal(kept.hrvMs, undefined);
});

test("blood pressure survives only as a valid pair", () => {
  assert.deepEqual(
    JSON.parse(JSON.stringify(withinAcceptedRanges({ systolicMmHg: 120, diastolicMmHg: 80 }))),
    { systolicMmHg: 120, diastolicMmHg: 80 }
  );
  const half = withinAcceptedRanges({ systolicMmHg: 120, diastolicMmHg: 10 });
  assert.equal(half.systolicMmHg, undefined, "a diastolic below range must take systolic with it");
});

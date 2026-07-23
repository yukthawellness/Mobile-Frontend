import assert from "node:assert/strict";
import test from "node:test";
import { programCopy } from "./screens/converted/programContent";
import { programTrackers } from "./screens/converted/programTrackers";

const requiredPrograms = ["pcos", "diabetes", "metabolic", "autoimmune", "beauty", "wellness"];

test("every health program has a complete adaptive experience", () => {
  for (const key of requiredPrograms) {
    const program = programCopy[key];
    assert.ok(program, `${key} is missing`);
    assert.ok(program.focus.length > 20);
    assert.equal(program.today.length, 3);
    assert.ok(program.trackers.length >= 4);
    assert.ok(program.labs.length >= 4);
    assert.deepEqual(program.milestones.map(([timeframe]) => timeframe), ["1 month", "3 months", "6 months"]);
    assert.ok(program.safety.length > 40);
  }
});

test("metabolic reset uses the metabolic program experience", () => {
  assert.equal(programCopy.metabolic_reset, programCopy.metabolic);
});

test("every health program has bounded structured tracker fields", () => {
  for (const key of requiredPrograms) {
    const tracker = programTrackers[key];
    assert.ok(tracker, `${key} tracker is missing`);
    assert.ok(tracker.categories.length >= 7);
    assert.ok(tracker.metrics.length >= 1);
    for (const metric of tracker.metrics) {
      assert.ok(metric.min >= 0);
      assert.ok(metric.max > metric.min);
      assert.match(metric.key, /^[a-z][A-Za-z0-9]+$/);
    }
  }
});

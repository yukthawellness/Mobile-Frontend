import assert from "node:assert/strict";
import test from "node:test";
import { programCopy } from "./screens/converted/programContent";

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

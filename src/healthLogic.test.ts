import test from "node:test";
import assert from "node:assert/strict";
import { localAssessment, localChat, localFoodAnalysis, localInsight } from "./healthLogic";

test("local insights fall back to the wellness program safely", () => {
  assert.equal(localInsight("unknown").title, "Everyday Wellness");
  assert.ok(localInsight("pcos").nextActions.length >= 3);
});

test("local chat routes meal, movement and sleep questions", () => {
  assert.match(localChat("What should I eat?"), /protein first/i);
  assert.match(localChat("Can I exercise today?"), /strength session/i);
  assert.match(localChat("My sleep is poor"), /bedtime/i);
});

test("food analysis is deterministic and adds a high-carb action", () => {
  const result = localFoodAnalysis("Rice bowl", ["dal", "paneer"]);
  assert.equal(result.mealName, "Rice bowl");
  assert.equal(result.glucoseImpact, "moderate");
  assert.match(result.recommendation, /walk/i);
});

test("assessment risk changes only after sufficient answers", () => {
  assert.equal(localAssessment("pcos", ["one", "two", "three"]).risk, "low");
  assert.equal(localAssessment("pcos", ["one", "two", "three", "four"]).risk, "moderate");
});

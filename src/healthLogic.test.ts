import test from "node:test";
import assert from "node:assert/strict";
import { localAssessment } from "./healthLogic";

test("assessment risk reflects concerning responses rather than questionnaire length", () => {
  assert.equal(localAssessment("pcos", ["Mostly home-cooked meals", "7–8 hours", "Moderately Active"]).risk, "low");
  assert.equal(localAssessment("pcos", ["Frequently irregular", "Difficulty losing weight", "Very High stress"]).risk, "moderate");
  assert.equal(localAssessment("diabetes", ["Above 7%", "Kidney Disease", "Heart Disease", "Foot Ulcers", "Very High stress"]).risk, "high");
});

import assert from "node:assert/strict";
import test from "node:test";
import { assessmentDefinitions, serializeAssessment, validateSection, visibleQuestions } from "./assessmentQuestionnaires";

test("all requested assessment definitions contain versioned sections", () => {
  for (const key of ["wellness", "pcos", "diabetes", "metabolic_reset", "autoimmune"]) {
    const definition = assessmentDefinitions[key];
    assert.ok(definition.version);
    assert.ok(definition.sections.length >= 7);
    assert.ok(definition.outputLabels.length >= 5);
  }
});

test("women's health questions are conditional on applicable onboarding gender", () => {
  const section = assessmentDefinitions.wellness.sections.find(item => item.id === "women")!;
  assert.equal(visibleQuestions(section, { gender: "Male" }).length, 0);
  assert.ok(visibleQuestions(section, { gender: "Female" }).length > 0);
});

test("required and bounded numeric questions validate safely", () => {
  const section = assessmentDefinitions.wellness.sections[0];
  assert.match(validateSection(section, {}) || "", /Please answer/);
  const answers = { age: "8", gender: "Female", height: "163", weight: "60", occupation: "Office Job" };
  assert.match(validateSection(section, answers) || "", /at least 13/);
});

test("serialized AI context excludes report fields and is bounded", () => {
  const definition = assessmentDefinitions.diabetes;
  const serialized = serializeAssessment(definition, { diabetes_status: "Prediabetes", report_upload: "private-reference" });
  assert.equal(serialized.length, 1);
  assert.match(serialized[0], /Prediabetes/);
  assert.ok(serialized.every(item => !item.includes("private-reference")));
  assert.ok(serialized.length <= 80);
});

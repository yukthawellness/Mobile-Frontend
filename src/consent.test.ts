import assert from "node:assert/strict";
import test from "node:test";
import { ageFromDateOfBirth, hasCurrentRequiredConsents, REQUIRED_POLICY_VERSION } from "./consentRules";

const today = new Date("2026-11-30T12:00:00.000Z");

test("age from a date of birth is whole years and respects the birthday", () => {
  assert.equal(ageFromDateOfBirth("2010-12-01", today), 15);
  assert.equal(ageFromDateOfBirth("2008-11-30", today), 18);
  assert.equal(ageFromDateOfBirth("2008-12-01", today), 17);
});

test("a date of birth that is not a real calendar date has no age", () => {
  assert.equal(ageFromDateOfBirth("2010-02-30", today), undefined);
  assert.equal(ageFromDateOfBirth("10/02/2010", today), undefined);
  assert.equal(ageFromDateOfBirth("", today), undefined);
});

test("required consents must both be at the current version", () => {
  const current = [
    { documentKey: "privacy_policy", version: REQUIRED_POLICY_VERSION },
    { documentKey: "health_data_terms", version: REQUIRED_POLICY_VERSION }
  ];
  assert.equal(hasCurrentRequiredConsents(current), true);
  assert.equal(hasCurrentRequiredConsents([current[0], { documentKey: "health_data_terms", version: "2026-07-10" }]), false);
  assert.equal(hasCurrentRequiredConsents([current[0]]), false);
  assert.equal(hasCurrentRequiredConsents(undefined), false);
});

test("the account status says what a member must do next", async () => {
  const { accountStatus } = await import("./consentRules");
  const current = [
    { documentKey: "privacy_policy", version: REQUIRED_POLICY_VERSION },
    { documentKey: "health_data_terms", version: REQUIRED_POLICY_VERSION }
  ];
  assert.equal(accountStatus({ profile: {} }, today), "dob_required");
  assert.equal(accountStatus({ profile: { dateOfBirth: "2010-01-01T00:00:00.000Z" }, consents: current }, today), "not_eligible");
  assert.equal(accountStatus({ profile: { dateOfBirth: "2000-01-01T00:00:00.000Z" }, consents: [] }, today), "consents_required");
  assert.equal(accountStatus({ profile: { dateOfBirth: "2000-01-01T00:00:00.000Z" }, consents: current }, today), "ok");
});

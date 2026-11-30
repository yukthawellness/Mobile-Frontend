// Pure consent and age rules. No native or network imports, so these can be unit tested in Node.

// Must match policyVersion in backend/src/services/policies.js. The server is the source of
// truth: it rejects a consent posted against any other version with POLICY_VERSION_STALE.
export const REQUIRED_POLICY_VERSION = "2026-11-30";

// Yuktha is for members aged 18 and over. Mirrors ADULT_AGE in backend/src/services/minors.js.
export const MINIMUM_AGE = 18;

type ConsentRecord = { documentKey: string; version?: string; grantedBy?: string };

/** True when the member has agreed to the current privacy policy and health data consent. */
export function hasCurrentRequiredConsents(consents?: ConsentRecord[]) {
  const current = (key: string) => consents?.some(consent => consent.documentKey === key && consent.version === REQUIRED_POLICY_VERSION);
  return Boolean(current("privacy_policy") && current("health_data_terms"));
}

export type AccountStatus = "ok" | "dob_required" | "not_eligible" | "consents_required";

/**
 * What the member must do before the app is usable. A date of birth is required for everyone,
 * because the age rule cannot be applied without one. Members under 18 are not eligible.
 */
export function accountStatus(user: { profile?: { dateOfBirth?: string }; consents?: ConsentRecord[] } | null | undefined, now = new Date()): AccountStatus {
  const dob = user?.profile?.dateOfBirth;
  if (!dob) return "dob_required";
  const age = ageFromDateOfBirth(dob.slice(0, 10), now);
  if (age === undefined || age < MINIMUM_AGE) return "not_eligible";
  return hasCurrentRequiredConsents(user?.consents) ? "ok" : "consents_required";
}

/**
 * Age in whole years from a YYYY-MM-DD date of birth, or undefined when the text is not a real
 * calendar date. Mirrors ageOn() in backend/src/services/minors.js.
 */
export function ageFromDateOfBirth(value: string, now = new Date()): number | undefined {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return undefined;
  const [year, month, day] = value.split("-").map(Number);
  const dob = new Date(Date.UTC(year, month - 1, day));
  if (dob.getUTCFullYear() !== year || dob.getUTCMonth() !== month - 1 || dob.getUTCDate() !== day) return undefined;
  let age = now.getUTCFullYear() - year;
  const monthDiff = now.getUTCMonth() - (month - 1);
  if (monthDiff < 0 || (monthDiff === 0 && now.getUTCDate() < day)) age -= 1;
  return age;
}

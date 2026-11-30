import { api } from "./api";

export { accountStatus, ageFromDateOfBirth, hasCurrentRequiredConsents, MINIMUM_AGE, REQUIRED_POLICY_VERSION } from "./consentRules";
export type { AccountStatus } from "./consentRules";

/** The version the server is serving right now for one consent text. */
export async function currentPolicyVersion(documentKey: string) {
  const policies = await api.get<{ key: string; version: string }[]>("/policies");
  const found = policies.find(policy => policy.key === documentKey);
  if (!found) throw new Error("Could not load the current consent text. Check your connection and try again.");
  return found.version;
}

/** Records the member's agreement to one consent text, against the version currently served. */
export async function acceptConsent(documentKey: string) {
  return api.post("/auth/consent", { documentKey, version: await currentPolicyVersion(documentKey) });
}

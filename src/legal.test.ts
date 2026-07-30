import assert from "node:assert/strict";
import test from "node:test";
import { PUBLIC_POLICIES } from "./legalPolicies";

test("production legal links use the approved Yuktha HTTPS pages", () => {
  assert.deepEqual(
    PUBLIC_POLICIES.map(policy => policy.url),
    [
      "https://www.yuktha.com/privacy",
      "https://www.yuktha.com/shipping",
      "https://www.yuktha.com/terms"
    ]
  );
  assert.equal(new Set(PUBLIC_POLICIES.map(policy => policy.key)).size, PUBLIC_POLICIES.length);
});

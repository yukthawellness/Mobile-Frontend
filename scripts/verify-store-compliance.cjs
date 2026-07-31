const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const pkg = require(path.join(root, "package.json"));
const app = require(path.join(root, "app.json")).expo;

function read(relativePath) {
  return fs.readFileSync(path.join(root, relativePath), "utf8");
}

assert.equal(pkg.dependencies.expo, "~56.0.18", "Expo SDK 56 must remain pinned to the reconciled release");
assert.equal(pkg.dependencies["react-native"], "0.85.3", "React Native must match Expo SDK 56");
assert.equal(app.ios.privacyManifests.NSPrivacyTracking, false, "Tracking must not be declared without review");

const policies = read("src/legalPolicies.ts");
for (const url of ["https://www.yuktha.com/privacy", "https://www.yuktha.com/shipping", "https://www.yuktha.com/terms"]) {
  assert.ok(policies.includes(url), `Missing public policy URL: ${url}`);
}

const careScreens = read("src/screens/converted/CareScreens.tsx");
assert.match(
  careScreens,
  /source:\s*params\.appointment\s*\?\s*"consultation"\s*:\s*params\.plan\s*\?\s*"physical_bundle"\s*:\s*"store"/,
  "Razorpay sources must remain limited to physical goods/bundles and private 1:1 consultations"
);
assert.doesNotMatch(careScreens, /source:\s*["'](?:plan|subscription|digital|ai)["']/i);
assert.match(careScreens, /Complete delivery address/);
assert.match(careScreens, /does not unlock digital app features/i);

const programScreens = read("src/screens/converted/ProgramScreens.tsx");
assert.match(programScreens, /Razorpay is used only for physical products/i);
assert.match(programScreens, /Digital access included in this payment:\s*No/i);

const installedIapPackages = Object.keys({ ...pkg.dependencies, ...pkg.devDependencies }).filter(name =>
  /(?:^|[-/])(iap|in-app-purchase|purchases)(?:$|[-/])/i.test(name)
);
assert.deepEqual(installedIapPackages, [], "Adding in-app purchase dependencies requires a new store compliance review");

console.log("Store payment, policy, and privacy compliance checks passed.");

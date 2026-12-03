const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const pkg = require(path.join(root, "package.json"));
const app = require(path.join(root, "app.json")).expo;

function read(relativePath) {
  return fs.readFileSync(path.join(root, relativePath), "utf8");
}

function sourceFiles(directory) {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    const absolutePath = path.join(directory, entry.name);
    return entry.isDirectory() ? sourceFiles(absolutePath) : [absolutePath];
  });
}

assert.equal(pkg.dependencies.expo, "~57.0.34", "Expo SDK 57 must remain pinned to the reconciled release");
assert.equal(pkg.dependencies["react-native"], "0.86.3", "React Native must match Expo SDK 57");
assert.equal(app.ios.privacyManifests.NSPrivacyTracking, false, "Tracking must not be declared without review");

const allowedMobileEnvironment = new Set([
  "EXPO_PUBLIC_API_URL",
  "EXPO_PUBLIC_API_TIMEOUT_MS",
  "EXPO_PUBLIC_EAS_PROJECT_ID",
  "EXPO_PUBLIC_SENTRY_DSN"
]);
const allowedConfigEnvironment = new Set(["EAS_BUILD_PROFILE", "EAS_BUILD_PLATFORM", "GOOGLE_SERVICES_JSON"]);
const mobileBundleFiles = [path.join(root, "index.js"), ...sourceFiles(path.join(root, "src"))];
for (const file of mobileBundleFiles) {
  const contents = fs.readFileSync(file, "utf8");
  assert.doesNotMatch(contents, /EXPO_PUBLIC_DEMO_MODE|EXPO_PUBLIC_DEMO_OFFLINE|DEMO_OFFLINE_MODE|DEMO_FIGURES/, `${path.relative(root, file)} must not include demo-account or dashboard behavior`);
  for (const match of contents.matchAll(/process\.env\.([A-Z][A-Z0-9_]*)/g)) {
    assert.ok(allowedMobileEnvironment.has(match[1]), `${path.relative(root, file)} references forbidden mobile environment variable ${match[1]}`);
    assert.doesNotMatch(match[1], /(?:SECRET|TOKEN|PASSWORD|CERTIFICATE|PRIVATE|API_KEY)/, `${match[1]} must never be bundled into the mobile app`);
  }
}
for (const match of read("app.config.js").matchAll(/process\.env\.([A-Z][A-Z0-9_]*)/g)) {
  assert.ok(
    allowedMobileEnvironment.has(match[1]) || allowedConfigEnvironment.has(match[1]),
    `app.config.js references forbidden environment variable ${match[1]}`
  );
}
assert.match(read("app.config.js"), /Production builds require the GOOGLE_SERVICES_JSON EAS File secret/);
assert.doesNotMatch(read("app.config.js"), /EXPO_PUBLIC_DEMO/);
assert.doesNotMatch(read("eas.json"), /"demo"\s*:/);

const policies = read("src/legalPolicies.ts");
for (const url of ["https://www.yuktha.com/privacy", "https://www.yuktha.com/shipping", "https://www.yuktha.com/terms"]) {
  assert.ok(policies.includes(url), `Missing public policy URL: ${url}`);
}

const careScreens = read("src/screens/converted/CareScreens.tsx");
const apiEntry = read("src/api.ts");
const apiClient = read("src/apiClient.ts");
assert.match(apiClient, /api\.post<[^\n]+>\("\/ai\/chat", \{ message, programKey \}\)/, "Chat must use the authenticated backend consent gate");
assert.doesNotMatch(apiClient, /api\/ask\/stream|fetcher\(CHATBOT_URL/, "Chat must not bypass backend consent enforcement");
assert.doesNotMatch(apiEntry, /EXPO_PUBLIC_CHATBOT_URL/, "Clients must not select a separate unguarded chatbot endpoint");
assert.match(careScreens, /sendChatbotMessage\(question, programKey\)/, "The AI assistant must use the authenticated chat client");
assert.doesNotMatch(careScreens, /localChat\(/, "Chat must not generate a local demo answer");
assert.doesNotMatch(careScreens, /offline-fallback/, "Live chat failures must not be presented as successful local responses");
assert.doesNotMatch(careScreens, /DEMO_OFFLINE_MODE|demoExperts|demoReminders|demoNotifications/);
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

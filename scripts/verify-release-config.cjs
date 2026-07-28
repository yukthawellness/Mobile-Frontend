const assert = require("node:assert/strict");
const path = require("node:path");
const staticConfig = require("../app.json").expo;

const configPath = path.resolve(__dirname, "..", "app.config.js");

function load(profile) {
  process.env.EAS_BUILD_PROFILE = profile;
  process.env.EXPO_PUBLIC_API_URL = profile === "production" ? "https://api.yuktha.example/api/v1" : "http://10.0.2.2:4000/api/v1";
  process.env.EXPO_PUBLIC_DEMO_MODE = "false";
  delete require.cache[configPath];
  return require(configPath)({ config: staticConfig });
}

function buildProperties(config) {
  return config.plugins.find(plugin => Array.isArray(plugin) && plugin[0] === "expo-build-properties")[1];
}

const preview = load("preview");
const production = load("production");

assert.equal(buildProperties(preview).android.minSdkVersion, 26);
assert.equal(buildProperties(preview).android.usesCleartextTraffic, true);
assert.equal(preview.extra.buildProfile, "preview");
assert.equal(buildProperties(production).android.minSdkVersion, 26);
assert.equal(buildProperties(production).android.usesCleartextTraffic, false);
assert.equal(production.extra.buildProfile, "production");
assert.equal(production.android.package, "com.yuktha.health");
assert.equal(production.ios.bundleIdentifier, "com.yuktha.health");
assert.equal(production.ios.config.usesNonExemptEncryption, false);

console.log("Release configuration checks passed.");

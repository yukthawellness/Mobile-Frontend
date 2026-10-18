const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");
const staticConfig = require("../app.json").expo;
const firebaseGradle = require("../plugins/withFirebaseAndroid.cjs");

const projectGradle = firebaseGradle.configureProject("buildscript { dependencies { classpath('com.android.tools.build:gradle') } }");
assert.match(projectGradle, /com\.google\.gms:google-services:4\.5\.0/);
assert.equal(firebaseGradle.configureProject(projectGradle), projectGradle);
assert.equal(firebaseGradle.configureProject(projectGradle.replace("4.5.0", "4.4.4")), projectGradle);
const appGradle = firebaseGradle.configureApp('apply plugin: "com.android.application"\ndependencies { }');
assert.match(appGradle, /apply plugin: "com.google.gms.google-services"/);
assert.match(appGradle, /com\.google\.firebase:firebase-bom:34\.18\.0/);
assert.equal(firebaseGradle.configureApp(appGradle), appGradle);
assert.throws(() => firebaseGradle.configureProject(""), /dependencies block/);
assert.throws(() => firebaseGradle.configureApp(""), /dependencies block/);

const configPath = path.resolve(__dirname, "..", "app.config.js");
const projectRoot = path.resolve(__dirname, "..");

function projectPath(relativePath) {
  return path.resolve(projectRoot, relativePath);
}

function pngDimensions(relativePath) {
  const buffer = fs.readFileSync(projectPath(relativePath));
  assert.equal(buffer.subarray(1, 4).toString("ascii"), "PNG", `${relativePath} must be a PNG`);
  return [buffer.readUInt32BE(16), buffer.readUInt32BE(20)];
}

function sha256(relativePath) {
  return crypto.createHash("sha256").update(fs.readFileSync(projectPath(relativePath))).digest("hex");
}

function load(profile, overrides = {}) {
  process.env.EAS_BUILD_PROFILE = profile;
  process.env.EAS_BUILD_PLATFORM = "";
  const release = profile === "production" || profile === "early-access";
  process.env.EXPO_PUBLIC_API_URL = release ? "https://api.yuktha.example/api/v1" : "http://10.0.2.2:4000/api/v1";
  process.env.GOOGLE_SERVICES_JSON = release ? "/eas/secret/google-services.json" : "";
  Object.assign(process.env, overrides);
  delete require.cache[configPath];
  return require(configPath)({ config: staticConfig });
}

function buildProperties(config) {
  return config.plugins.find(value => Array.isArray(value) && value[0] === "expo-build-properties")[1];
}

function plugin(config, name) {
  return config.plugins.find(value => value === name || (Array.isArray(value) && value[0] === name));
}

const preview = load("preview");
const production = load("production");
const earlyAccess = load("early-access");

assert.equal(buildProperties(preview).android.minSdkVersion, 26);
assert.equal(buildProperties(preview).android.usesCleartextTraffic, true);
assert.equal(preview.extra.buildProfile, "preview");
assert.equal(buildProperties(production).android.minSdkVersion, 26);
assert.equal(buildProperties(production).android.usesCleartextTraffic, false);
assert.equal(buildProperties(production).ios.deploymentTarget, "16.4");
assert.equal(production.extra.buildProfile, "production");
// The tester APK must be as locked down as the store build: HTTPS only, real API required.
assert.equal(buildProperties(earlyAccess).android.usesCleartextTraffic, false);
assert.throws(() => load("early-access", { EXPO_PUBLIC_API_URL: "http://10.0.2.2:4000/api/v1" }), /Production builds require EXPO_PUBLIC_API_URL/);
assert.equal(production.android.package, "com.yuktha.health");
assert.equal(production.android.googleServicesFile, "/eas/secret/google-services.json");
assert.equal(production.ios.bundleIdentifier, "com.yuktha.health");
assert.equal(production.ios.config.usesNonExemptEncryption, false);
assert.equal(production.icon, "./assets/icon.png");
assert.equal(production.ios.icon, "./assets/AppIcon.icon");
assert.equal(production.android.adaptiveIcon.foregroundImage, "./assets/adaptive-icon.png");
assert.equal(production.android.adaptiveIcon.monochromeImage, "./assets/notification-icon.png");
assert.equal(production.android.adaptiveIcon.backgroundColor, "#FFFFFF");
assert.equal(production.web.favicon, "./assets/icon.png");
assert.equal(production.experiments.reactCompiler, true);
assert.equal(production.newArchEnabled, undefined);
assert.equal(production.splash, undefined);
assert.ok(plugin(production, "@sentry/react-native/expo"));
assert.ok(plugin(production, "expo-sharing"));
assert.ok(plugin(production, "expo-status-bar"));
assert.ok(plugin(production, "expo-splash-screen"));

const privacy = production.ios.privacyManifests;
assert.equal(privacy.NSPrivacyTracking, false);
assert.deepEqual(privacy.NSPrivacyTrackingDomains, []);
assert.deepEqual(
  Object.fromEntries(privacy.NSPrivacyAccessedAPITypes.map(item => [item.NSPrivacyAccessedAPIType, item.NSPrivacyAccessedAPITypeReasons])),
  {
    NSPrivacyAccessedAPICategoryFileTimestamp: ["C617.1", "0A2A.1", "3B52.1"],
    NSPrivacyAccessedAPICategoryDiskSpace: ["E174.1", "85F4.1"],
    NSPrivacyAccessedAPICategoryUserDefaults: ["CA92.1"],
    NSPrivacyAccessedAPICategorySystemBootTime: ["35F9.1"]
  }
);

const expectedAssets = new Map([
  ["assets/icon.png", [1024, 1024]],
  ["assets/adaptive-icon.png", [1024, 1024]],
  ["assets/notification-icon.png", [192, 192]],
  ["assets/AppIcon.icon/Assets/icon.png", [4500, 4500]],
  ["distribution/app-icons/stores/appstore.png", [1024, 1024]],
  ["distribution/app-icons/stores/playstore.png", [512, 512]],
  ["distribution/app-icons/android/mipmap-mdpi/ic_launcher.png", [48, 48]],
  ["distribution/app-icons/android/mipmap-hdpi/ic_launcher.png", [72, 72]],
  ["distribution/app-icons/android/mipmap-xhdpi/ic_launcher.png", [96, 96]],
  ["distribution/app-icons/android/mipmap-xxhdpi/ic_launcher.png", [144, 144]],
  ["distribution/app-icons/android/mipmap-xxxhdpi/ic_launcher.png", [192, 192]]
]);

for (const [asset, dimensions] of expectedAssets) {
  assert.deepEqual(pngDimensions(asset), dimensions, `${asset} has unexpected dimensions`);
}

assert.doesNotThrow(() => JSON.parse(fs.readFileSync(projectPath("assets/AppIcon.icon/icon.json"), "utf8")));
assert.doesNotThrow(() => JSON.parse(fs.readFileSync(projectPath("distribution/app-icons/ios/AppIcon.appiconset/Contents.json"), "utf8")));
assert.equal(sha256("assets/icon.png"), sha256("distribution/app-icons/stores/appstore.png"));
assert.equal(sha256("assets/adaptive-icon.png"), sha256("distribution/app-icons/android/adaptive-foreground.png"));
assert.doesNotThrow(() => load("production", { GOOGLE_SERVICES_JSON: "" }));
assert.doesNotThrow(() => load("production", { EAS_BUILD_PLATFORM: "ios", GOOGLE_SERVICES_JSON: "" }));
assert.throws(() => load("production", { EAS_BUILD_PLATFORM: "android", GOOGLE_SERVICES_JSON: "" }), /GOOGLE_SERVICES_JSON EAS File secret/);
assert.throws(() => load("production", { EAS_BUILD_PLATFORM: "android" }), /readable Firebase Android configuration/);

const fixtureDirectory = fs.mkdtempSync(path.join(require("node:os").tmpdir(), "yuktha-firebase-"));
const fixturePath = path.join(fixtureDirectory, "google-services.json");
try {
  const fixture = {
    project_info: { project_id: "test-project", project_number: "123456789" },
    client: [{ client_info: { android_client_info: { package_name: "com.yuktha.health" } } }]
  };
  fs.writeFileSync(fixturePath, JSON.stringify(fixture));
  assert.doesNotThrow(() => load("production", { EAS_BUILD_PLATFORM: "android", GOOGLE_SERVICES_JSON: fixturePath }));
  fixture.client[0].client_info.android_client_info.package_name = "com.wrong.app";
  fs.writeFileSync(fixturePath, JSON.stringify(fixture));
  assert.throws(() => load("production", { EAS_BUILD_PLATFORM: "android", GOOGLE_SERVICES_JSON: fixturePath }), /Firebase Android app for com.yuktha.health/);
  fs.writeFileSync(fixturePath, JSON.stringify({ type: "service_account", private_key: "test-only" }));
  assert.throws(() => load("production", { EAS_BUILD_PLATFORM: "android", GOOGLE_SERVICES_JSON: fixturePath }), /not a private service account key/);
} finally {
  fs.rmSync(fixtureDirectory, { recursive: true, force: true });
}

const easIgnore = fs.readFileSync(projectPath(".easignore"), "utf8");
assert.match(easIgnore, /^\/android\s*$/m, "EAS must regenerate Android from config plugins");
assert.match(easIgnore, /^\/ios\s*$/m, "EAS must regenerate iOS from config plugins");

console.log("Release configuration checks passed.");

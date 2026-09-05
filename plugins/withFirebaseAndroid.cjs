const { withProjectBuildGradle, withAppBuildGradle } = require("expo/config-plugins");

function configureProject(contents) {
  const dependency = "com.google.gms:google-services:4.5.0";
  if (/com\.google\.gms:google-services:[^'"\s)]+/.test(contents)) {
    return contents.replace(/com\.google\.gms:google-services:[^'"\s)]+/g, dependency);
  }
  if (!/dependencies\s*\{/.test(contents)) throw new Error("Firebase: project Gradle dependencies block was not found");
  return contents.replace(/dependencies\s*\{/, `dependencies {\n    classpath('${dependency}')`);
}

function configureApp(contents) {
  if (!/apply\s+plugin:\s*['"]com\.google\.gms\.google-services['"]/.test(contents)) {
    contents += '\napply plugin: "com.google.gms.google-services"\n';
  }
  const bom = "com.google.firebase:firebase-bom:34.18.0";
  if (/com\.google\.firebase:firebase-bom:[^'"\s)]+/.test(contents)) {
    return contents.replace(/com\.google\.firebase:firebase-bom:[^'"\s)]+/g, bom);
  }
  if (!/dependencies\s*\{/.test(contents)) throw new Error("Firebase: app Gradle dependencies block was not found");
  return contents.replace(/dependencies\s*\{/, `dependencies {\n    implementation(platform("${bom}"))`);
}

// Expo copies android.googleServicesFile to android/app/google-services.json.
// Keep these Gradle additions reproducible when EAS regenerates the native project.
function withFirebaseAndroid(config) {
  if (!config.android?.googleServicesFile) return config;
  config = withProjectBuildGradle(config, mod => {
    if (mod.modResults.language !== "groovy") throw new Error("Firebase plugin expects this project's Groovy Gradle files");
    mod.modResults.contents = configureProject(mod.modResults.contents);
    return mod;
  });
  return withAppBuildGradle(config, mod => {
    if (mod.modResults.language !== "groovy") throw new Error("Firebase plugin expects this project's Groovy Gradle files");
    mod.modResults.contents = configureApp(mod.modResults.contents);
    return mod;
  });
}

module.exports = withFirebaseAndroid;
module.exports.configureProject = configureProject;
module.exports.configureApp = configureApp;

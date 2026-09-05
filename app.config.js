module.exports = ({ config }) => {
  const profile = process.env.EAS_BUILD_PROFILE || "development";
  const allowCleartext = profile !== "production";
  const apiUrl = process.env.EXPO_PUBLIC_API_URL || "";
  const demoMode = process.env.EXPO_PUBLIC_DEMO_MODE === "true";
  const demoOffline = process.env.EXPO_PUBLIC_DEMO_OFFLINE === "true";
  const googleServicesFile = process.env.GOOGLE_SERVICES_JSON || "";
  if (profile === "production") {
    if (!/^https:\/\/[^/]+\/api\/v1\/?$/.test(apiUrl)) {
      throw new Error("Production builds require EXPO_PUBLIC_API_URL=https://<api-host>/api/v1");
    }
    if (demoMode) throw new Error("EXPO_PUBLIC_DEMO_MODE must be false for production builds");
    if (demoOffline) throw new Error("EXPO_PUBLIC_DEMO_OFFLINE must be false for production builds");
    // Secret file variables are only available on the EAS builder, not in local CLI config resolution.
    if (process.env.EAS_BUILD_PLATFORM === "android" && !googleServicesFile) {
      throw new Error("Production builds require the GOOGLE_SERVICES_JSON EAS File secret");
    }
  }
  const expo = config;

  if (process.env.EAS_BUILD_PLATFORM === "android" && googleServicesFile) {
    let firebase;
    try {
      firebase = JSON.parse(require("node:fs").readFileSync(googleServicesFile, "utf8"));
    } catch {
      throw new Error("GOOGLE_SERVICES_JSON must point to a readable Firebase Android configuration JSON file");
    }
    if (firebase.type === "service_account" || firebase.private_key) {
      throw new Error("GOOGLE_SERVICES_JSON must be google-services.json, not a private service account key");
    }
    if (!firebase.project_info?.project_number || !firebase.project_info?.project_id ||
        !firebase.client?.some(client => client.client_info?.android_client_info?.package_name === expo.android.package)) {
      throw new Error(`GOOGLE_SERVICES_JSON must contain the Firebase Android app for ${expo.android.package}`);
    }
  }

  return {
    ...expo,
    android: {
      ...expo.android,
      ...(googleServicesFile && { googleServicesFile })
    },
    extra: {
      ...expo.extra,
      buildProfile: profile
    },
    plugins: expo.plugins.map(plugin => {
      if (!Array.isArray(plugin) || plugin[0] !== "expo-build-properties") return plugin;
      const options = plugin[1] || {};
      return [
        plugin[0],
        {
          ...options,
          android: {
            ...options.android,
            usesCleartextTraffic: allowCleartext
          }
        }
      ];
    })
  };
};

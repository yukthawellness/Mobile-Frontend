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
    if (!googleServicesFile) throw new Error("Production builds require the GOOGLE_SERVICES_JSON EAS File secret");
  }
  const expo = config;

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

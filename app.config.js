module.exports = ({ config }) => {
  const profile = process.env.EAS_BUILD_PROFILE || "development";
  const allowCleartext = profile !== "production";
  const expo = config;

  return {
    ...expo,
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

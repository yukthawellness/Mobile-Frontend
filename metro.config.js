const { getSentryExpoConfig } = require("@sentry/react-native/metro");

const config = getSentryExpoConfig(__dirname);
config.resolver.blockList = [...config.resolver.blockList, /[\\/]firebase\.json$/, /[\\/]tsconfig\.json$/];

config.transformer.getTransformOptions = async () => ({
  transform: {
    experimentalImportSupport: false,
    inlineRequires: true
  }
});

module.exports = config;

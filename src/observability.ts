import React from "react";
import * as Sentry from "@sentry/react-native";
import Constants from "expo-constants";

export function initializeObservability() {
  const dsn = process.env.EXPO_PUBLIC_SENTRY_DSN;
  const buildProfile = String(Constants.expoConfig?.extra?.buildProfile || (__DEV__ ? "development" : "production"));
  Sentry.init({
    dsn,
    enabled: Boolean(dsn),
    environment: buildProfile,
    tracesSampleRate: buildProfile === "production" ? 0.05 : 0,
    sendDefaultPii: false
  });
}

export const ErrorBoundary = Sentry.ErrorBoundary;

export function wrapApp<T extends React.ComponentType<any>>(component: T): T {
  return Sentry.wrap(component) as T;
}

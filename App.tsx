import "react-native-gesture-handler";
import React, { useEffect } from "react";
import * as Sentry from "@sentry/react-native";
import { StatusBar } from "expo-status-bar";
import Constants from "expo-constants";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { AuthProvider } from "./src/auth";
import { AppNavigator } from "./src/navigation/AppNavigator";
import { startForegroundHealthSync } from "./src/healthSync";
import { useAuth } from "./src/auth";
import { registerPushNotifications, startNotificationResponseHandling } from "./src/integrations";

const sentryDsn = process.env.EXPO_PUBLIC_SENTRY_DSN;
const buildProfile = String(Constants.expoConfig?.extra?.buildProfile || (__DEV__ ? "development" : "production"));

Sentry.init({
  dsn: sentryDsn,
  enabled: Boolean(sentryDsn),
  environment: buildProfile,
  tracesSampleRate: buildProfile === "production" ? 0.05 : 0,
  sendDefaultPii: false
});

function NativeServices() {
  const { user } = useAuth();
  useEffect(() => {
    if (!user) return;
    let stopNotificationHandling: undefined | (() => void);
    void startNotificationResponseHandling().then(stop => { stopNotificationHandling = stop; });
    void registerPushNotifications().then(result => {
      if (!result.ok) console.warn(result.status);
    });
    const stopHealthSync = startForegroundHealthSync();
    return () => { stopHealthSync(); stopNotificationHandling?.(); };
  }, [user?.id]);
  return <AppNavigator />;
}

function App() {
  return <SafeAreaProvider><AuthProvider><StatusBar style="dark" /><NativeServices /></AuthProvider></SafeAreaProvider>;
}

export default Sentry.wrap(App);

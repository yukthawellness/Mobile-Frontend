import "react-native-gesture-handler";
import React, { useEffect } from "react";
import { InteractionManager } from "react-native";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { AuthProvider, useAuth } from "./auth";
import { AppNavigator } from "./navigation/AppNavigator";
import { startForegroundHealthSync } from "./healthSync";
import { initializeObservability, wrapApp } from "./observability";

initializeObservability();

function NativeServices() {
  const { user } = useAuth();
  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    let stopNotificationHandling: undefined | (() => void);
    let stopHealthSync: undefined | (() => void);
    const startupTask = InteractionManager.runAfterInteractions(() => {
      if (cancelled) return;
      stopHealthSync = startForegroundHealthSync();
      void import("./integrations").then(async ({ registerPushNotifications, startNotificationResponseHandling }) => {
        if (cancelled) return;
        stopNotificationHandling = await startNotificationResponseHandling();
        if (cancelled) {
          stopNotificationHandling();
          return;
        }
        const result = await registerPushNotifications();
        if (!result.ok && !cancelled) console.warn(result.status);
      }).catch(() => {
        if (!cancelled) console.warn("Notification setup failed. It will retry next session.");
      });
    });
    return () => {
      cancelled = true;
      startupTask.cancel();
      stopHealthSync?.();
      stopNotificationHandling?.();
    };
  }, [user?.id]);
  return <AppNavigator />;
}

function App() {
  return <SafeAreaProvider><AuthProvider><StatusBar style="dark" /><NativeServices /></AuthProvider></SafeAreaProvider>;
}

export default wrapApp(App);

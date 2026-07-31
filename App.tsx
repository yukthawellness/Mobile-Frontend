import "react-native-gesture-handler";
import React, { useEffect } from "react";
import { InteractionManager } from "react-native";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { AuthProvider } from "./src/auth";
import { AppNavigator } from "./src/navigation/AppNavigator";
import { startForegroundHealthSync } from "./src/healthSync";
import { useAuth } from "./src/auth";
import { initializeObservability, wrapApp } from "./src/observability";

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
      void import("./src/integrations").then(async ({ registerPushNotifications, startNotificationResponseHandling }) => {
        if (cancelled) return;
        stopNotificationHandling = await startNotificationResponseHandling();
        const result = await registerPushNotifications();
        if (!result.ok && !cancelled) console.warn(result.status);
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

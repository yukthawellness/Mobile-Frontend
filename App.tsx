import "react-native-gesture-handler";
import React, { useEffect } from "react";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { AuthProvider } from "./src/auth";
import { AppNavigator } from "./src/navigation/AppNavigator";
import { startForegroundHealthSync } from "./src/healthSync";
import { useAuth } from "./src/auth";
import { registerPushNotifications, startNotificationResponseHandling } from "./src/integrations";
import { initializeObservability, wrapApp } from "./src/observability";

initializeObservability();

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

export default wrapApp(App);

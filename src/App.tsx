import "react-native-gesture-handler";
import React, { useEffect } from "react";
import { ActivityIndicator, InteractionManager, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { useFonts as useManropeFonts, Manrope_400Regular, Manrope_500Medium, Manrope_600SemiBold, Manrope_700Bold } from "@expo-google-fonts/manrope";
import { DMMono_400Regular } from "@expo-google-fonts/dm-mono";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { AuthProvider, useAuth } from "./auth";
import { AppNavigator } from "./navigation/AppNavigator";
import { startForegroundHealthSync } from "./healthSync";
import { ErrorBoundary, initializeObservability, wrapApp } from "./observability";
import { AppErrorFallback, OfflineBanner } from "./components/StatusViews";
import { colors, fonts } from "./theme";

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
  const [fontsLoaded, fontError] = useManropeFonts({
    [fonts.heading]: Manrope_700Bold,
    [fonts.title]: Manrope_600SemiBold,
    [fonts.body]: Manrope_400Regular,
    [fonts.caption]: Manrope_500Medium,
    [fonts.label]: DMMono_400Regular
  });

  if (!fontsLoaded && !fontError) {
    return <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.paper }}><ActivityIndicator color={colors.coral} /></View>;
  }

  return <SafeAreaProvider><AuthProvider><StatusBar style="dark" /><ErrorBoundary fallback={({ resetError }) => <AppErrorFallback resetError={resetError} />}><NativeServices /></ErrorBoundary><OfflineBanner /></AuthProvider></SafeAreaProvider>;
}

export default wrapApp(App);

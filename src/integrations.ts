import { Linking, Platform } from "react-native";
import Constants from "expo-constants";
import { api } from "./api";
import { enablePeriodicHealthSync, syncHealthData } from "./healthSync";
import { secureStorage } from "./secureStorage";

async function getNotificationsModule() {
  if (Constants.appOwnership === "expo") return null;
  try {
    return await import("expo-notifications");
  } catch {
    return null;
  }
}

let notificationHandlerConfigured = false;
async function ensureNotificationHandler() {
  if (notificationHandlerConfigured) return;
  const Notifications = await getNotificationsModule();
  if (Notifications) {
    try {
      Notifications.setNotificationHandler({
        handleNotification: async () => ({
          shouldPlaySound: true,
          shouldSetBadge: true,
          shouldShowBanner: true,
          shouldShowList: true
        })
      });
      notificationHandlerConfigured = true;
    } catch (e) {
      console.warn("Could not set notification handler:", e);
    }
  }
}

export async function registerPushNotifications() {
  if (Constants.appOwnership === "expo") {
    return { ok: false, status: "Push notifications require a Development Build or APK (not available in Expo Go)." };
  }
  const Notifications = await getNotificationsModule();
  if (!Notifications) {
    return { ok: false, status: "Notifications module not available on this device." };
  }
  try {
    await ensureNotificationHandler();
    if (Platform.OS === "android") {
      await Notifications.setNotificationChannelAsync("health-alerts", { name: "Health alerts", importance: Notifications.AndroidImportance.MAX, vibrationPattern: [0, 250, 250, 250] });
      await Notifications.setNotificationChannelAsync("health-insights", { name: "Health insights", importance: Notifications.AndroidImportance.DEFAULT });
    }
    const current: any = await Notifications.getPermissionsAsync();
    const currentGranted = current.granted || current.status === "granted";
    const permission: any = currentGranted ? current : await Notifications.requestPermissionsAsync();
    if (!(permission.granted || permission.status === "granted")) return { ok: false, status: "Notifications permission was not granted." };

    const projectId = process.env.EXPO_PUBLIC_EAS_PROJECT_ID || Constants.expoConfig?.extra?.eas?.projectId || Constants.easConfig?.projectId;
    if (!projectId) return { ok: false, status: "Set EXPO_PUBLIC_EAS_PROJECT_ID or extra.eas.projectId before registering push." };
    const token = await Notifications.getExpoPushTokenAsync({ projectId });
    if (await secureStorage.getItemAsync("pushToken") === token.data) {
      return { ok: true, status: "Push notifications are already registered for this device." };
    }
    await api.post("/push/tokens", {
      token: token.data,
      platform: Platform.OS === "ios" || Platform.OS === "android" ? Platform.OS : "unknown"
    });
    await secureStorage.setItemAsync("pushToken", token.data);
    return { ok: true, status: "Push notifications registered for this device." };
  } catch (err: any) {
    return { ok: false, status: err?.message || "Failed to register push notifications." };
  }
}

export async function startNotificationResponseHandling() {
  await ensureNotificationHandler();
  const Notifications = await getNotificationsModule();
  if (!Notifications) return () => undefined;
  const open = (response: any) => {
    const url = response?.notification?.request?.content?.data?.deepLink;
    if (typeof url === "string" && /^yuktha:\/\/(notifications|track)$/.test(url)) {
      void Linking.openURL(url).catch(() => console.warn("Unable to open notification destination."));
    }
  };
  const subscription = Notifications.addNotificationResponseReceivedListener(open);
  try {
    const last = await Notifications.getLastNotificationResponseAsync();
    if (last) {
      open(last);
      await Notifications.clearLastNotificationResponseAsync();
    }
  } catch (error) {
    subscription.remove();
    throw error;
  }
  return () => subscription.remove();
}

export async function connectNativeHealthSource() {
  if (Platform.OS === "ios") {
    const health = await import("@kingstinct/react-native-healthkit");
    if (!await health.isHealthDataAvailable()) return { ok: false, status: "Apple Health is not available on this device." };
    await health.requestAuthorization({
      toRead: [
        "HKQuantityTypeIdentifierStepCount",
        "HKQuantityTypeIdentifierHeartRate",
        "HKCategoryTypeIdentifierSleepAnalysis",
        "HKQuantityTypeIdentifierActiveEnergyBurned",
        "HKQuantityTypeIdentifierRestingHeartRate",
        "HKQuantityTypeIdentifierHeartRateVariabilitySDNN",
        "HKQuantityTypeIdentifierBodyMass",
        "HKQuantityTypeIdentifierBloodGlucose",
        "HKQuantityTypeIdentifierBloodPressureSystolic",
        "HKQuantityTypeIdentifierBloodPressureDiastolic"
      ]
    });
    await enablePeriodicHealthSync();
    await syncHealthData();
    return { ok: true, status: "Apple Health connected and periodic sync enabled." };
  }

  if (Platform.OS === "android") {
    const healthConnect = await import("react-native-health-connect");
    const initialized = await (healthConnect as any).initialize();
    if (!initialized) return { ok: false, status: "Google Health Connect is not available on this device." };
    const requestedPermissions = [
      { accessType: "read", recordType: "Steps" },
      { accessType: "read", recordType: "HeartRate" },
      { accessType: "read", recordType: "SleepSession" },
      { accessType: "read", recordType: "Weight" },
      { accessType: "read", recordType: "RestingHeartRate" },
      { accessType: "read", recordType: "HeartRateVariabilityRmssd" },
      { accessType: "read", recordType: "ActiveCaloriesBurned" },
      { accessType: "read", recordType: "BloodGlucose" },
      { accessType: "read", recordType: "BloodPressure" },
      { accessType: "read", recordType: "BackgroundAccessPermission" }
    ];
    const granted = await (healthConnect as any).requestPermission(requestedPermissions);
    const grantedTypes = new Set((granted || []).map((permission: { recordType?: string }) => permission.recordType));
    const hasHealthDataPermission = requestedPermissions
      .filter(permission => permission.recordType !== "BackgroundAccessPermission")
      .some(permission => grantedTypes.has(permission.recordType));
    if (!hasHealthDataPermission) return { ok: false, status: "No Health Connect data permission was granted. Choose at least one metric to connect Samsung Health or another Health Connect source." };
    const backgroundGranted = grantedTypes.has("BackgroundAccessPermission");
    await enablePeriodicHealthSync({ background: backgroundGranted });
    await syncHealthData();
    return {
      ok: true,
      status: backgroundGranted
        ? "Health Connect connected and background sync enabled."
        : "Health Connect connected. Background access was not granted, so Yuktha syncs while the app is active."
    };
  }

  return { ok: false, status: "Wearable sync needs iOS or Android." };
}

export async function joinAgoraRoom(appointmentId: string) {
  const room = await api.post<any>("/telehealth/video/rooms", { appointmentId });
  const agora = await import("react-native-agora");
  const engine = (agora as any).createAgoraRtcEngine();
  try {
    engine.initialize({ appId: room.appId });
    engine.enableVideo();
    engine.joinChannel(room.token, room.channelName, room.uid, {
      channelProfile: (agora as any).ChannelProfileType?.ChannelProfileCommunication,
      clientRoleType: (agora as any).ClientRoleType?.ClientRoleBroadcaster
    });
    return { engine, room, status: `Joined Agora channel ${room.channelName}.` };
  } catch (error) {
    try { engine.release(); } catch {}
    throw error;
  }
}

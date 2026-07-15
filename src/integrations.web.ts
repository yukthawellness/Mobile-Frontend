/** Browser-safe counterparts for integrations that require native device APIs. */
export async function registerPushNotifications() {
  return {
    ok: false,
    status: "Push notifications are available in the Yuktha Android and iOS builds."
  };
}

export async function startNotificationResponseHandling() {
  return () => undefined;
}

export async function connectNativeHealthSource() {
  return {
    ok: false,
    status: "HealthKit and Health Connect require the Yuktha iOS or Android app."
  };
}

export async function joinAgoraRoom(_appointmentId: string) {
  return {
    engine: null,
    room: null,
    status: "Secure video consultations require the Yuktha iOS or Android app."
  };
}

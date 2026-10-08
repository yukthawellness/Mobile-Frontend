import { secureStorage } from "./secureStorage";
import { createApiClient } from "./apiClient";
export { ApiError, isAuthenticationError } from "./apiTransport";

export const DEMO_OFFLINE_MODE = process.env.EXPO_PUBLIC_DEMO_MODE === "true"
  && (process.env.EXPO_PUBLIC_DEMO_OFFLINE === "true" || !process.env.EXPO_PUBLIC_API_URL);

const client = createApiClient({
  storage: secureStorage,
  apiUrl: process.env.EXPO_PUBLIC_API_URL || (__DEV__ ? "http://10.0.2.2:4000/api/v1" : ""),
  timeoutMs: Math.min(Math.max(Number(process.env.EXPO_PUBLIC_API_TIMEOUT_MS) || 20_000, 5_000), 60_000),
  demoMode: process.env.EXPO_PUBLIC_DEMO_MODE === "true",
  demoOffline: process.env.EXPO_PUBLIC_DEMO_OFFLINE === "true" || !process.env.EXPO_PUBLIC_API_URL
});
export const { api, signOut, saveTokens, clearTokens, sendChatbotMessage, sessionGeneration, setHealthSyncOwner, onSessionInvalidated } = client;

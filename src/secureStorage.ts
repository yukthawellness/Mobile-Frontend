import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

// Web has no hardware-backed store. Keep values in memory only: they are lost on reload, which
// means the user signs in again, rather than sitting in localStorage where any script on the page
// could read a refresh token.
const webMemory = new Map<string, string>();

export const secureStorage = {
  async getItemAsync(key: string) {
    if (Platform.OS === "web") return webMemory.get(key) ?? null;
    return SecureStore.getItemAsync(key);
  },
  async setItemAsync(key: string, value: string) {
    if (Platform.OS === "web") {
      webMemory.set(key, value);
      return;
    }
    return SecureStore.setItemAsync(key, value);
  },
  async deleteItemAsync(key: string) {
    if (Platform.OS === "web") {
      webMemory.delete(key);
      return;
    }
    return SecureStore.deleteItemAsync(key);
  }
};

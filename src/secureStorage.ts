import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

const browserStorage = () => (globalThis as any).localStorage;

export const secureStorage = {
  async getItemAsync(key: string) {
    if (Platform.OS === "web") return browserStorage()?.getItem(key) ?? null;
    return SecureStore.getItemAsync(key);
  },
  async setItemAsync(key: string, value: string) {
    if (Platform.OS === "web") {
      browserStorage()?.setItem(key, value);
      return;
    }
    return SecureStore.setItemAsync(key, value);
  },
  async deleteItemAsync(key: string) {
    if (Platform.OS === "web") {
      browserStorage()?.removeItem(key);
      return;
    }
    return SecureStore.deleteItemAsync(key);
  }
};

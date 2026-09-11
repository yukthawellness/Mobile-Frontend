import { Platform } from "react-native";

export const typography = {
  fontFamily: Platform.select({
    ios: "System",
    android: "sans-serif",
    default: 'Arial, Helvetica, sans-serif'
  })
};

export { colors } from "./colors";
export const spacing = { xs: 6, sm: 10, md: 16, lg: 24, xl: 32 };
export const radius = { sm: 12, md: 16, lg: 24 };

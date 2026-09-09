import { Platform } from "react-native";

export const typography = {
  fontFamily: Platform.select({
    ios: "System",
    android: "sans-serif",
    default: 'Arial, Helvetica, sans-serif'
  })
};

export const colors = {
  bgDeep: "#FFFFFF",
  bg: "#F6F7FA",
  bgEdge: "#EDEFF4",
  card: "#FFFFFF",
  glassTint: "#F7F9FC",
  border: "rgba(20,25,30,0.12)",
  divider: "rgba(20,25,30,0.09)",
  text: "#1A2828",
  muted: "rgba(26,40,40,0.62)",
  faint: "rgba(26,40,40,0.40)",
  primary: "#F05A4F",
  crimson: "#C43D49",
  rose: "#F05A4F",
  gold: "#E6A52E",
  amber: "#E6A52E",
  green: "#75C69A",
  sage: "#75C69A",
  purple: "#E6A52E",
  disabledText: "rgba(26,40,40,0.40)",
  disabledBg: "#F1F1F2",
  // Soft neutral fill for icon chips / pills, sharing the floor's cool undertone.
  wash: "#F1F3F7"
};
export const spacing = { xs: 6, sm: 10, md: 16, lg: 24, xl: 32 };
export const radius = { sm: 12, md: 16, lg: 24 };

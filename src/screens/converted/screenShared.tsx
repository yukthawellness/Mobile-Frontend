import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Check, ChevronLeft } from "lucide-react-native";
import { colors, spacing } from "../../theme";

export type NavProps = { navigation?: any; route?: { params?: Record<string, unknown> } };

export function Back({ navigation, title }: { navigation: any; title: string }) {
  return <View style={styles.backRow}><Pressable accessibilityRole="button" accessibilityLabel="Go back" hitSlop={8} onPress={() => navigation.goBack()} style={styles.iconBtn}><ChevronLeft color={colors.text} size={20} /></Pressable><Text numberOfLines={1} style={styles.navTitle}>{title}</Text><View style={styles.headerSpacer} /></View>;
}

export function Checklist({ label }: { label: string }) {
  return <View style={styles.check}><View style={styles.checkDot}><Check color="white" size={12} /></View><Text style={styles.white}>{label}</Text></View>;
}

export const styles = StyleSheet.create({
  content: { padding: spacing.lg, gap: 14, paddingBottom: 110 },
  list: { padding: spacing.lg, gap: 12, paddingBottom: 110 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  cardTitle: { color: colors.text, fontSize: 17, fontWeight: "800", marginVertical: 8 },
  big: { color: colors.text, fontSize: 28, fontWeight: "900", marginVertical: 8 },
  price: { color: colors.primary, fontSize: 18, fontWeight: "900", marginTop: 10 },
  white: { color: colors.text, fontWeight: "700" },
  backRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 4 },
  navTitle: { flex: 1, color: colors.text, fontSize: 18, fontWeight: "900", textAlign: "center", paddingHorizontal: 8 },
  headerSpacer: { width: 42, height: 42 },
  iconBtn: { width: 42, height: 42, borderRadius: 21, backgroundColor: "rgba(234,246,243,.85)", alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: colors.border },
  check: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 8 },
  checkDot: { width: 22, height: 22, borderRadius: 11, backgroundColor: colors.primary, alignItems: "center", justifyContent: "center" },
  bubble: { alignSelf: "flex-start", maxWidth: "86%", padding: 12, borderRadius: 16, backgroundColor: colors.card, marginVertical: 5, borderWidth: 1, borderColor: colors.border },
  userBubble: { alignSelf: "flex-end", backgroundColor: "rgba(155,35,53,0.09)", borderColor: colors.primary },
  inputRow: { flexDirection: "row", gap: 10, alignItems: "center" }
  ,visualRow: { flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 2 }
  ,visualIcon: { width: 42, height: 42, borderRadius: 21, backgroundColor: "rgba(100,180,170,0.14)", alignItems: "center", justifyContent: "center" }
});

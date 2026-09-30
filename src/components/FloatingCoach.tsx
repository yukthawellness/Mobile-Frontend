import React, { useState } from "react";
import { Modal, Pressable, StyleSheet, View } from "react-native";
import { Text } from "../components/Typography";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Bot, FileText, HeartPulse, MessageCircleQuestion, Sparkles, X } from "lucide-react-native";
import { colors, radius } from "../theme";

type Action = { label: string; hint: string; icon: React.ComponentType<{ color?: string; size?: number }>; run: (navigation: any) => void };

const ACTIONS: Action[] = [
  { label: "Ask a health question", hint: "Meals, movement, sleep, symptoms, reports", icon: MessageCircleQuestion, run: navigation => navigation.navigate("AIAssistant", {}) },
  { label: "Analyze my symptoms", hint: "Log today and get guidance", icon: HeartPulse, run: navigation => navigation.navigate("Symptoms") },
  { label: "Explain my reports", hint: "Understand your latest lab results", icon: FileText, run: navigation => navigation.navigate("Reports") },
  { label: "Today's guidance", hint: "Your highest-impact action right now", icon: Sparkles, run: navigation => navigation.navigate("AIAssistant", { prompt: "What is my highest-impact action today?" }) }
];

export function FloatingCoach({ navigation, visible = true }: { navigation: any; visible?: boolean }) {
  const [open, setOpen] = useState(false);
  const insets = useSafeAreaInsets();
  if (!navigation || !visible) return null;
  const go = (action: Action) => { setOpen(false); action.run(navigation); };
  return <>
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Open Yuktha AI coach"
      onPress={() => setOpen(true)}
      style={[styles.fab, { bottom: 74 + Math.max(insets.bottom, 6) }]}
    >
      <Bot color="#fff" size={24} />
    </Pressable>
    <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
      <Pressable style={styles.backdrop} onPress={() => setOpen(false)}>
        <Pressable style={[styles.sheet, { paddingBottom: 16 + Math.max(insets.bottom, 8) }]} onPress={() => undefined}>
          <View style={styles.sheetHead}>
            <View style={styles.sheetTitleRow}><Bot color={colors.primary} size={20} /><Text style={styles.sheetTitle}>Yuktha AI Coach</Text></View>
            <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={() => setOpen(false)} hitSlop={8}><X color={colors.muted} size={20} /></Pressable>
          </View>
          {ACTIONS.map(action => <Pressable key={action.label} accessibilityRole="button" style={styles.row} onPress={() => go(action)}>
            <View style={styles.rowIcon}><action.icon color={colors.primary} size={18} /></View>
            <View style={{ flex: 1 }}>
              <Text style={styles.rowLabel}>{action.label}</Text>
              <Text style={styles.rowHint}>{action.hint}</Text>
            </View>
          </Pressable>)}
          <Text style={styles.disclaimer}>Educational wellness guidance only — not a diagnosis or medical advice.</Text>
        </Pressable>
      </Pressable>
    </Modal>
  </>;
}

const styles = StyleSheet.create({
  fab: { position: "absolute", right: 16, width: 56, height: 56, borderRadius: 28, backgroundColor: colors.primary, alignItems: "center", justifyContent: "center", shadowColor: "#000", shadowOpacity: 0.22, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 6 },
  backdrop: { flex: 1, backgroundColor: "rgba(15,25,25,0.35)", justifyContent: "flex-end" },
  sheet: { backgroundColor: colors.bg, borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg, paddingHorizontal: 18, paddingTop: 16, gap: 6 },
  sheetHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 6 },
  sheetTitleRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  sheetTitle: { color: colors.text, fontSize: 17, fontWeight: "900" },
  row: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 12, borderTopWidth: 1, borderTopColor: colors.divider },
  rowIcon: { width: 38, height: 38, borderRadius: 19, backgroundColor: colors.mint, alignItems: "center", justifyContent: "center" },
  rowLabel: { color: colors.text, fontSize: 14, fontWeight: "800" },
  rowHint: { color: colors.faint, fontSize: 12, marginTop: 1 },
  disclaimer: { color: colors.faint, fontSize: 10, marginTop: 10, textAlign: "center" }
});

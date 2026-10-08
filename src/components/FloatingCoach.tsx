import React from "react";
import { Pressable, StyleSheet } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Sparkles } from "lucide-react-native";
import { colors } from "../theme";

export function FloatingCoach({ navigation, visible = true }: { navigation: any; visible?: boolean }) {
  const insets = useSafeAreaInsets();
  if (!navigation || !visible) return null;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Open Yuktha AI chatbot"
      onPress={() => navigation.navigate("AIAssistant", {})}
      style={[styles.fab, { bottom: 74 + Math.max(insets.bottom, 6) }]}
    >
      <Sparkles color="#fff" size={24} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fab: { position: "absolute", right: 16, width: 56, height: 56, borderRadius: 28, backgroundColor: colors.primary, alignItems: "center", justifyContent: "center", shadowColor: "#000", shadowOpacity: 0.22, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 6 }
});

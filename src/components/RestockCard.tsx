import React, { useState } from "react";
import { Alert, Pressable, StyleSheet, View } from "react-native";
import { Text } from "../components/Typography";
import { Package, RefreshCw } from "lucide-react-native";
import { api } from "../api";
import { Badge, GlassCard, Muted } from "../components";
import { colors, radius, spacing } from "../theme";

export type RestockItem = {
  id: string;
  productId: string;
  productName: string;
  qty: number;
  purchasedAt: string;
  runOutAt: string;
  daysLeft: number;
  due: boolean;
  status: string;
  impact?: { note?: string; adherencePct?: number | null; scoreBefore?: number | null; scoreAfter?: number | null } | null;
};

/**
 * The restock nudge. Shows the progress the user logged alongside the product and how much
 * of the pack is left; the copy is correlational on purpose, so nothing here should be
 * reworded into a claim that the product caused the change or that stopping undoes it.
 */
export function RestockCard({ item, onReorder, onResolved, onOpenCart }: {
  item: RestockItem;
  onReorder?: (item: RestockItem) => void;
  onResolved?: (id: string) => void;
  onOpenCart?: () => void;
}) {
  const [busy, setBusy] = useState("");

  const act = async (action: "reorder" | "snooze" | "dismiss") => {
    setBusy(action);
    try {
      await api.post(`/store/restock/${item.id}/${action}`, action === "snooze" ? { days: 7 } : {});
      onResolved?.(item.id);
      if (action === "reorder") {
        onReorder?.(item);
        onOpenCart?.();
      }
    } catch (error) {
      Alert.alert("Could not update this reminder", (error as Error).message);
    } finally {
      setBusy("");
    }
  };

  const daysLeft = item.daysLeft;
  const tone = daysLeft <= 0 ? "rose" : daysLeft <= 3 ? "amber" : "plain";
  const supplyLabel = daysLeft <= 0 ? "OUT NOW" : `${daysLeft} DAY${daysLeft === 1 ? "" : "S"} LEFT`;

  return <GlassCard contentStyle={{ gap: 12 }}>
    <View style={s.headerRow}>
      <View style={s.iconWell}><Package color={colors.primary} size={19} /></View>
      <View style={{ flex: 1 }}>
        <Text selectable style={s.title}>Running low on {item.productName}</Text>
        <Muted>Last ordered {new Date(item.purchasedAt).toLocaleDateString()}</Muted>
      </View>
      <Badge label={supplyLabel} tone={tone} />
    </View>

    {item.impact?.note ? <Muted>{item.impact.note}</Muted> : null}

    {item.impact?.adherencePct != null || item.impact?.scoreAfter != null ? <View style={s.statRow}>
      {item.impact?.adherencePct != null ? <View style={s.stat}>
        <Text selectable style={s.statLabel}>DOSES LOGGED</Text>
        <Text selectable style={s.statValue}>{item.impact.adherencePct}%</Text>
      </View> : null}
      {item.impact?.scoreBefore != null && item.impact?.scoreAfter != null ? <View style={s.stat}>
        <Text selectable style={s.statLabel}>HEALTH SCORE</Text>
        <Text selectable style={s.statValue}>{item.impact.scoreBefore} → {item.impact.scoreAfter}</Text>
      </View> : null}
    </View> : null}

    <View style={s.actions}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Reorder ${item.productName}`}
        accessibilityState={{ disabled: Boolean(busy) }}
        disabled={Boolean(busy)}
        onPress={() => act("reorder")}
        style={({ pressed }) => [s.primary, (pressed || busy === "reorder") && { opacity: .75 }]}
      >
        <RefreshCw color="white" size={16} />
        <Text style={s.primaryText}>{busy === "reorder" ? "Adding…" : "Reorder"}</Text>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Remind me about ${item.productName} in a week`}
        accessibilityState={{ disabled: Boolean(busy) }}
        disabled={Boolean(busy)}
        onPress={() => act("snooze")}
        style={({ pressed }) => [s.secondary, (pressed || busy === "snooze") && { opacity: .7 }]}
      >
        <Text style={s.secondaryText}>Remind me in a week</Text>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Stop reminding me about ${item.productName}`}
        accessibilityState={{ disabled: Boolean(busy) }}
        disabled={Boolean(busy)}
        onPress={() => act("dismiss")}
        style={({ pressed }) => [s.secondary, (pressed || busy === "dismiss") && { opacity: .7 }]}
      >
        <Text style={s.tertiaryText}>Don&apos;t remind me</Text>
      </Pressable>
    </View>

    <Text selectable style={s.disclaimer}>
      Progress shown is what you logged over this period, not a claim about the product&apos;s effect.
    </Text>
  </GlassCard>;
}

const s = StyleSheet.create({
  headerRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  iconWell: { width: 38, height: 38, borderRadius: 19, backgroundColor: `${colors.primary}1A`, alignItems: "center", justifyContent: "center" },
  title: { color: colors.text, fontSize: 16, fontWeight: "800", marginBottom: 2 },
  statRow: { flexDirection: "row", gap: 10 },
  stat: { flexGrow: 1, flexBasis: "44%", backgroundColor: colors.wash, borderRadius: radius.sm, paddingHorizontal: 12, paddingVertical: 10, gap: 4 },
  statLabel: { color: colors.faint, fontSize: 10, fontWeight: "800", letterSpacing: .6 },
  statValue: { color: colors.text, fontSize: 17, fontWeight: "900" },
  actions: { flexDirection: "row", alignItems: "center", gap: 10, flexWrap: "wrap" },
  primary: { minHeight: 44, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingHorizontal: 18, borderRadius: radius.md, backgroundColor: colors.primary },
  primaryText: { color: "white", fontSize: 15, fontWeight: "800" },
  secondary: { minHeight: 44, justifyContent: "center", paddingHorizontal: spacing.sm },
  secondaryText: { color: colors.muted, fontSize: 14, fontWeight: "700" },
  tertiaryText: { color: colors.faint, fontSize: 13, fontWeight: "600" },
  disclaimer: { color: colors.faint, fontSize: 11, lineHeight: 15 }
});

import React from "react";
import { StyleSheet, Text, View } from "react-native";
import Svg, { Circle } from "react-native-svg";
import { colors } from "../theme";

export function RingGauge({ value, max = 100, size = 88, strokeWidth = 9, color = colors.primary, centerLabel, caption }: { value: number; max?: number; size?: number; strokeWidth?: number; color?: string; centerLabel?: string; caption?: string }) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const pct = max ? Math.max(0, Math.min(1, value / max)) : 0;
  const offset = circumference * (1 - pct);
  return <View style={{ alignItems: "center", gap: 8 }}>
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size}>
        <Circle cx={size / 2} cy={size / 2} r={radius} stroke={colors.divider} strokeWidth={strokeWidth} fill="none" />
        <Circle
          cx={size / 2} cy={size / 2} r={radius}
          stroke={color} strokeWidth={strokeWidth} fill="none"
          strokeDasharray={`${circumference} ${circumference}`}
          strokeDashoffset={offset}
          strokeLinecap="round"
          rotation={-90}
          origin={`${size / 2}, ${size / 2}`}
        />
      </Svg>
      <View style={StyleSheet.absoluteFill}><View style={styles.ringCenter}><Text selectable style={[styles.ringText, { fontSize: size * 0.24 }]} numberOfLines={1}>{centerLabel ?? `${Math.round(pct * 100)}%`}</Text></View></View>
    </View>
    {caption ? <Text selectable style={styles.caption}>{caption}</Text> : null}
  </View>;
}

export function BarRow({ label, pct, tone = colors.primary, valueLabel }: { label: string; pct: number; tone?: string; valueLabel?: string }) {
  return <View style={styles.barRow}>
    <View style={styles.barHeader}><Text selectable style={styles.barLabel}>{label}</Text>{valueLabel ? <Text selectable style={styles.barValue}>{valueLabel}</Text> : null}</View>
    <View style={styles.barTrack}><View style={[styles.barFill, { width: `${Math.max(0, Math.min(100, pct))}%`, backgroundColor: tone }]} /></View>
  </View>;
}

export function StatTile({ label, value, tone = colors.text }: { label: string; value: string; tone?: string }) {
  return <View style={styles.tile}><Text selectable style={styles.tileLabel}>{label}</Text><Text selectable style={[styles.tileValue, { color: tone }]}>{value}</Text></View>;
}

const styles = StyleSheet.create({
  ringCenter: { flex: 1, alignItems: "center", justifyContent: "center" },
  ringText: { color: colors.text, fontWeight: "900" },
  caption: { color: colors.muted, fontSize: 12, textAlign: "center" },
  barRow: { gap: 6, marginVertical: 6 },
  barHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  barLabel: { color: colors.text, fontWeight: "700", fontSize: 13 },
  barValue: { color: colors.muted, fontSize: 12, fontWeight: "700" },
  barTrack: { height: 8, borderRadius: 4, backgroundColor: colors.divider, overflow: "hidden" },
  barFill: { height: 8, borderRadius: 4 },
  tile: { width: "48%", minHeight: 84, backgroundColor: colors.card, borderRadius: 16, borderWidth: 1, borderColor: colors.border, padding: 12, gap: 6 },
  tileLabel: { color: colors.faint, fontSize: 11, textTransform: "uppercase", letterSpacing: .5 },
  tileValue: { fontSize: 20, fontWeight: "900" }
});

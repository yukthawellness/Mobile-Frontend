import React from "react";
import { StyleSheet, View } from "react-native";
import { Text } from "../components/Typography";
import Svg, { Circle, Polygon, Polyline } from "react-native-svg";
import { colors, radius } from "../theme";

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

export function Sparkline({ points, width = 260, height = 64, color = colors.primary, min, max, band }: {
  points: number[];
  width?: number;
  height?: number;
  color?: string;
  min?: number;
  max?: number;
  band?: { low: number; high: number };
}) {
  const valid = points.filter(value => Number.isFinite(value));
  if (valid.length < 2) return <View style={{ height }}><Text style={styles.caption}>Not enough data yet</Text></View>;
  const lo = min ?? Math.min(...valid);
  const hi = max ?? Math.max(...valid);
  const span = hi - lo || 1;
  const stepX = width / (valid.length - 1);
  const y = (value: number) => height - ((value - lo) / span) * (height - 6) - 3;
  const line = valid.map((value, index) => `${(index * stepX).toFixed(1)},${y(value).toFixed(1)}`).join(" ");
  const bandTop = band ? y(Math.min(band.high, hi)) : 0;
  const bandBottom = band ? y(Math.max(band.low, lo)) : 0;
  return <View>
    <Svg width={width} height={height}>
      {band ? <Polygon points={`0,${bandTop} ${width},${bandTop} ${width},${bandBottom} 0,${bandBottom}`} fill={`${colors.green}22`} /> : null}
      <Polyline points={line} fill="none" stroke={color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
    </Svg>
  </View>;
}

export function MacroBar({ segments }: { segments: { label: string; grams: number; color: string }[] }) {
  const total = segments.reduce((sum, item) => sum + Math.max(0, item.grams), 0) || 1;
  return <View style={{ gap: 8 }}>
    <View style={styles.macroTrack}>
      {segments.map(segment => <View key={segment.label} style={{ width: `${(Math.max(0, segment.grams) / total) * 100}%`, backgroundColor: segment.color }} />)}
    </View>
    <View style={styles.macroLegend}>
      {segments.map(segment => <View key={segment.label} style={styles.macroLegendItem}>
        <View style={[styles.macroDot, { backgroundColor: segment.color }]} />
        <Text style={styles.macroLegendText}>{segment.label} {Math.round(segment.grams)}g</Text>
      </View>)}
    </View>
  </View>;
}

export function Chip({ label, tone = colors.primary, filled }: { label: string; tone?: string; filled?: boolean }) {
  return <View style={[styles.chip, { borderColor: `${tone}55`, backgroundColor: filled ? `${tone}1A` : "transparent" }]}>
    <Text style={[styles.chipText, { color: filled ? tone : colors.text }]}>{label}</Text>
  </View>;
}

const BAND_COLOR: Record<string, string> = { green: colors.green, amber: colors.gold, red: colors.crimson, unknown: colors.faint };
const BAND_LABEL: Record<string, string> = { green: "On track", amber: "Needs attention", red: "Priority", unknown: "Awaiting data" };

export function ScoreLegend({ band }: { band?: string }) {
  const key = band && BAND_COLOR[band] ? band : "unknown";
  return <View style={styles.legendRow}>
    {(["green", "amber", "red"] as const).map(item => <View key={item} style={styles.legendItem}>
      <View style={[styles.legendDot, { backgroundColor: BAND_COLOR[item], opacity: item === key ? 1 : 0.3 }]} />
      <Text style={[styles.legendText, { opacity: item === key ? 1 : 0.45 }]}>{BAND_LABEL[item]}</Text>
    </View>)}
  </View>;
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
  tile: { flexGrow: 1, flexBasis: "44%", minHeight: 84, backgroundColor: colors.card, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, padding: 12, gap: 6 },
  tileLabel: { color: colors.faint, fontSize: 11, textTransform: "uppercase", letterSpacing: .5 },
  tileValue: { fontSize: 20, fontWeight: "900" },
  macroTrack: { height: 12, borderRadius: 6, backgroundColor: colors.divider, overflow: "hidden", flexDirection: "row" },
  macroLegend: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  macroLegendItem: { flexDirection: "row", alignItems: "center", gap: 6 },
  macroDot: { width: 9, height: 9, borderRadius: 5 },
  macroLegendText: { color: colors.muted, fontSize: 12, fontWeight: "700" },
  chip: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999, borderWidth: 1 },
  chipText: { fontSize: 12, fontWeight: "700" },
  legendRow: { flexDirection: "row", flexWrap: "wrap", gap: 14 },
  legendItem: { flexDirection: "row", alignItems: "center", gap: 6 },
  legendDot: { width: 10, height: 10, borderRadius: 5 },
  legendText: { color: colors.muted, fontSize: 11, fontWeight: "700" }
});

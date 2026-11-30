import React from "react";
import { Pressable, StyleProp, StyleSheet, View, ViewStyle } from "react-native";
import { Text } from "../../components/Typography";
import {
  Activity, Bot, Droplets, FlaskConical, HeartPulse, Moon, Pill, Salad, Sparkles, TrendingUp
} from "lucide-react-native";
import { BlurView } from "expo-blur";
import { Muted } from "../../components";
import { BarRow, Chip, MacroBar, RingGauge, ScoreLegend, Sparkline, StatTile } from "../../components/dataViz";
import { colors } from "../../theme";
import { contentFor } from "./dashboardContent";
import { interpretBiomarker } from "./biomarkerRanges";

const SUBSCORE_LABELS: Record<string, string> = { metabolic: "Metabolic", lifestyle: "Lifestyle", nutrition: "Nutrition", sleepStress: "Sleep & HRV" };
const FLAG_TONE: Record<string, string> = { low: colors.gold, normal: colors.green, high: colors.crimson, unknown: colors.faint };

function num(value: unknown, digits = 0) {
  return value == null || !Number.isFinite(Number(value)) ? "--" : Number(value).toFixed(digits);
}

/** Frosted-glass surface shared by the condition dashboard cards. */
export function GlassSurface({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.glass, style]}>
    <BlurView intensity={45} tint="light" style={StyleSheet.absoluteFill} />
    <View style={styles.glassBody}>{children}</View>
  </View>;
}

export function SectionCard({ icon: Icon, tone, title, hint, children }: {
  icon: React.ComponentType<{ color?: string; size?: number }>;
  tone: string;
  title: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return <GlassSurface>
    <View style={styles.head}>
      <View style={[styles.headIcon, { backgroundColor: `${tone}1F` }]}><Icon color={tone} size={18} /></View>
      <Text style={styles.headTitle}>{title}</Text>
    </View>
    {children}
    {hint ? <Text style={styles.hint}>{hint}</Text> : null}
  </GlassSurface>;
}

/** Model output (AnalysisResult) → normalised shape the sections can consume. */
export type ModelResult = {
  score?: number | null;
  band?: string;
  subScores?: Record<string, number>;
  summary?: string;
  insights?: { title: string; detail?: string; severity?: string }[];
  recommendedActions?: string[];
  riskFlags?: { code: string; label: string; severity?: string }[];
  twin?: TwinOutput | null;
  modelName?: string;
  generatedAt?: string;
} | null;

export type TwinOutput = {
  dataWindowDays?: number;
  projections?: { metric: string; currentValue?: string; projectedChange?: string; timeframe?: string; confidence?: "low" | "medium" | "high"; basis?: string }[];
  levers?: { lever: string; impact?: "low" | "medium" | "high"; rationale?: string }[];
};

const CONFIDENCE_TONE: Record<string, string> = { high: colors.green, medium: colors.gold, low: colors.faint };
const IMPACT_TONE: Record<string, string> = { high: colors.crimson, medium: colors.gold, low: colors.faint };

export function HealthScoreSection({ tone, analysis, assessmentScores, model }: {
  tone: string;
  analysis: any;
  assessmentScores?: { label: string; score: number }[];
  model?: ModelResult;
}) {
  const score = model?.score ?? (Number.isFinite(analysis?.score) ? analysis.score : null);
  const band = model?.band || analysis?.band;
  const subScores: Record<string, number> = model?.subScores || analysis?.subScores || {};
  const rows = assessmentScores?.length
    ? assessmentScores.slice(0, 6).map(item => ({ label: item.label, value: item.score }))
    : Object.entries(subScores).map(([key, value]) => ({ label: SUBSCORE_LABELS[key] || key, value: Math.round(Number(value)) }));
  return <SectionCard icon={HeartPulse} tone={tone} title="Health score" hint={model?.modelName ? `Scored by ${model.modelName}` : "Deterministic score from your latest sync and assessment."}>
    <View style={styles.scoreRow}>
      {score != null ? <RingGauge value={score} color={tone} centerLabel={`${Math.round(score)}`} caption="out of 100" /> : <Muted>Complete an assessment or sync a device to generate your score.</Muted>}
      <View style={{ flex: 1, gap: 4 }}>
        {rows.length ? rows.map(row => <BarRow key={row.label} label={row.label} pct={row.value} tone={tone} valueLabel={String(row.value)} />) : null}
      </View>
    </View>
    <ScoreLegend band={band} />
  </SectionCard>;
}

export function HighestImpactSection({ tone, guidance, insight, model }: { tone: string; guidance: any; insight: any; model?: ModelResult }) {
  const headline = model?.summary || insight?.recommendation || guidance?.summary;
  const actions: string[] = model?.recommendedActions?.length
    ? model.recommendedActions
    : [
        ...(insight?.nextActions || []),
        ...(guidance?.activityPlan || []).map((item: any) => `${item.title} — ${item.durationMinutes} min (${item.intensity})`),
        ...(guidance?.recoveryAdvice || [])
      ];
  if (!headline && !actions.length) return null;
  return <SectionCard icon={Bot} tone={tone} title="Today's highest-impact action" hint="Educational guidance, not a prescription.">
    {headline ? <Text style={styles.body}>{headline}</Text> : null}
    {actions.slice(0, 4).map((action, index) => <View key={`${action}-${index}`} style={styles.listRow}><View style={[styles.bullet, { backgroundColor: tone }]} /><Text style={styles.listText}>{action}</Text></View>)}
  </SectionCard>;
}

export function BiomarkerSection({ tone, reports }: { tone: string; reports: any[] }) {
  const markers: { name: string; value: unknown; unit?: string }[] = [];
  for (const report of reports || []) {
    for (const marker of report.markers || []) {
      if (marker?.name && !markers.some(existing => existing.name === marker.name)) markers.push({ name: marker.name, value: marker.value, unit: marker.unit });
    }
  }
  return <SectionCard icon={FlaskConical} tone={tone} title="Blood report intelligence" hint="Reference ranges are educational. Review results with your clinician.">
    {markers.length ? markers.slice(0, 8).map(marker => {
      const reading = interpretBiomarker(marker.name, marker.value, marker.unit as string);
      return <View key={marker.name} style={styles.markerRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.markerName}>{marker.name}</Text>
          <Muted>{reading.interpretation}</Muted>
        </View>
        <View style={styles.markerValueWrap}>
          <Text style={[styles.markerValue, { color: FLAG_TONE[reading.flag] }]}>{num(reading.value, reading.value != null && reading.value < 10 ? 1 : 0)} {reading.unit}</Text>
          <Text style={[styles.markerFlag, { color: FLAG_TONE[reading.flag] }]}>{reading.flag}</Text>
        </View>
      </View>;
    }) : <Muted>No lab results attached yet. Upload a report from the Tests tab to see biomarker analysis.</Muted>}
  </SectionCard>;
}

export function LifestyleSection({ tone, analysis, metrics, adherencePct }: { tone: string; analysis: any; metrics: any; adherencePct: number | null }) {
  const sub: Record<string, number> = analysis?.subScores || {};
  const tiles: [string, number | undefined, boolean][] = [
    ["Sleep & HRV score", sub.sleepStress, false],
    ["Activity score", sub.lifestyle, false],
    ["Metabolic score", sub.metabolic, false],
    ["Routine completion", adherencePct ?? undefined, true]
  ];
  return <SectionCard icon={Activity} tone={tone} title="Lifestyle optimization" hint="Health scores use your latest sync. Routine completion is based on scheduled reminders you completed.">
    <View style={styles.grid}>
      {tiles.map(([label, value, isPercentage]) => <StatTile key={label} label={label} value={value == null ? "--" : isPercentage ? `${Math.round(value)}%` : `${Math.round(value)}/100`} tone={tone} />)}
    </View>
    <View style={styles.grid}>
      <StatTile label="Steps" value={metrics?.steps == null ? "--" : Number(metrics.steps).toLocaleString()} tone={tone} />
      <StatTile label="Sleep" value={metrics?.sleepHours == null ? "--" : `${num(metrics.sleepHours, 1)}h`} tone={tone} />
    </View>
  </SectionCard>;
}

export function NutritionSection({ tone, programKey, meals }: { tone: string; programKey: string; meals: any[] }) {
  const content = contentFor(programKey);
  const { protein, carbs, fat } = content.nutrition.macros;
  const recent = (meals || []).slice(0, 2);
  return <SectionCard icon={Salad} tone={tone} title="Personalised nutrition prescription" hint={`Target ~${content.nutrition.calories} kcal/day. Adjust with your care team.`}>
    <MacroBar segments={[
      { label: "Protein", grams: protein, color: tone },
      { label: "Carbs", grams: carbs, color: colors.gold },
      { label: "Fat", grams: fat, color: colors.green }
    ]} />
    <Text style={styles.subhead}>Prioritise</Text>
    <View style={styles.chipWrap}>{content.nutrition.prioritise.map(item => <Chip key={item} label={item} tone={colors.green} filled />)}</View>
    <Text style={styles.subhead}>Limit</Text>
    <View style={styles.chipWrap}>{content.nutrition.limit.map(item => <Chip key={item} label={item} tone={colors.crimson} />)}</View>
    {recent.length ? <>
      <Text style={styles.subhead}>Recent meals</Text>
      {recent.map(meal => <View key={meal._id} style={styles.listRow}><Text style={styles.listText}>{meal.mealName || "Meal"}{meal.aiAnalysis?.calories ? ` · ${meal.aiAnalysis.calories} kcal` : ""}</Text></View>)}
    </> : null}
  </SectionCard>;
}

export function RoadmapSection({ tone, milestones }: { tone: string; milestones: { timeframe?: string; goal?: string }[] }) {
  const rows = (milestones || []).filter(item => item?.goal);
  if (!rows.length) return null;
  return <SectionCard icon={TrendingUp} tone={tone} title="Progress roadmap">
    {rows.map((milestone, index) => <View key={milestone.timeframe || index} style={styles.milestone}>
      <View style={[styles.milestoneDot, { borderColor: tone }]} />
      <View style={{ flex: 1 }}>
        <Text style={[styles.milestoneTime, { color: tone }]}>{(milestone.timeframe || "").toUpperCase()}</Text>
        <Muted>{milestone.goal}</Muted>
      </View>
    </View>)}
  </SectionCard>;
}

export function MedicationSection({ tone, reminders, navigation }: { tone: string; reminders: any[]; navigation: any }) {
  const items = (reminders || []).filter(item => ["treatment", "monitoring"].includes(item.category) || item.supplementName).slice(0, 5);
  return <SectionCard icon={Pill} tone={tone} title="Medication & supplement support">
    {items.length ? items.map(item => <View key={item._id} style={styles.listRow}>
      <Text style={styles.listText}>{item.title || item.supplementName}{item.dosageAmount ? ` · ${item.dosageAmount}${item.dosageUnit || ""}` : ""}</Text>
      <Muted>{(item.timesOfDay || []).join(", ") || "As scheduled"}</Muted>
    </View>) : <Muted>No medication or supplement reminders yet.</Muted>}
    <Pressable accessibilityRole="button" onPress={() => navigation.navigate("Tabs", { screen: "Track" })}><Text style={[styles.link, { color: tone }]}>Manage in Daily Rhythm</Text></Pressable>
  </SectionCard>;
}

export type TwinInputs = { wearable: boolean; labs: boolean; symptoms: boolean; meals: boolean; routine: boolean };

export function TwinAISection({ tone, programKey, model, inputs, reports }: {
  tone: string;
  programKey: string;
  model?: ModelResult;
  inputs?: TwinInputs;
  reports?: any[];
}) {
  const content = contentFor(programKey);
  const projections = (model?.twin?.projections || []).filter(item => item?.metric);
  const levers = (model?.twin?.levers || []).filter(item => item?.lever);
  const insights = (model?.insights || []).map(item => item.detail || item.title).filter(Boolean) as string[];
  const outcomes = insights.length ? insights : content.predictedOutcomes;

  // Which of this programme's focus markers actually have a result on file (fuzzy match on marker name).
  const measuredNames = (reports || []).flatMap(report => (report.markers || []).map((marker: any) => String(marker?.name || "").toLowerCase()));
  const watching = content.focusBiomarkers.filter(name => measuredNames.some(measured => measured.includes(name.toLowerCase())));

  const inputRows: [string, boolean][] = inputs
    ? [["Wearable", inputs.wearable], ["Labs", inputs.labs], ["Symptoms", inputs.symptoms], ["Meals", inputs.meals], ["Routine", inputs.routine]]
    : [];
  const connected = inputRows.filter(([, on]) => on).length;

  const hint = model?.generatedAt
    ? `Last model run ${new Date(model.generatedAt).toLocaleDateString()}`
    : inputRows.length
      ? `Not modelled yet. ${connected}/5 inputs connected; more data sharpens the twin.`
      : undefined;

  return <SectionCard icon={Sparkles} tone={tone} title={content.twinName} hint={hint}>
    <Text style={styles.body}>{content.twinPitch}</Text>
    {inputRows.length ? <>
      <Text style={styles.subhead}>Twin inputs · {connected}/5</Text>
      <View style={styles.chipWrap}>{inputRows.map(([label, on]) => <Chip key={label} label={label} tone={on ? colors.green : colors.faint} filled={on} />)}</View>
    </> : null}
    {watching.length ? <>
      <Text style={styles.subhead}>Markers it is tracking</Text>
      <View style={styles.chipWrap}>{watching.map(name => <Chip key={name} label={name} tone={tone} filled />)}</View>
    </> : null}
    {projections.length ? <>
      <Text style={styles.subhead}>Projected from your data</Text>
      {projections.slice(0, 5).map((item, index) => <View key={`${item.metric}-${index}`} style={styles.projection}>
        <View style={styles.projectionHead}>
          <Text style={[styles.listText, { flex: 1 }]}>{item.metric}</Text>
          {item.confidence ? <Text style={[styles.markerFlag, { color: CONFIDENCE_TONE[item.confidence] }]}>{item.confidence} confidence</Text> : null}
        </View>
        <Text style={styles.body}>{[item.currentValue, item.projectedChange].filter(Boolean).join(" → ") || "Trend under review"}{item.timeframe ? ` · ${item.timeframe}` : ""}</Text>
        {item.basis ? <Muted>{item.basis}</Muted> : null}
      </View>)}
      {levers.length ? <>
        <Text style={styles.subhead}>Biggest levers</Text>
        {levers.slice(0, 4).map((item, index) => <View key={`${item.lever}-${index}`} style={styles.listRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.listText}>{item.lever.charAt(0).toUpperCase() + item.lever.slice(1)}</Text>
            {item.rationale ? <Muted>{item.rationale}</Muted> : null}
          </View>
          <Text style={[styles.markerFlag, { color: IMPACT_TONE[item.impact || "medium"] }]}>{item.impact || "medium"} impact</Text>
        </View>)}
      </> : null}
      <Muted>{`Model estimate${model?.modelName ? ` by ${model.modelName}` : ""}. Projections are not guarantees.`}</Muted>
    </> : <>
      <Text style={styles.subhead}>{insights.length ? "Model insights" : "Typical outcomes with consistent effort"}</Text>
      {outcomes.slice(0, 3).map((outcome, index) =>
        <View key={index} style={styles.listRow}><View style={[styles.bullet, { backgroundColor: tone }]} /><Text style={styles.listText}>{outcome}</Text></View>)}
      {!insights.length ? <Muted>These are typical ranges for this programme, not personal predictions.</Muted> : null}
    </>}
  </SectionCard>;
}

export function GlucoseSection({ tone, metrics }: { tone: string; metrics: any }) {
  const series: number[] = Array.isArray(metrics?.glucoseSeries)
    ? metrics.glucoseSeries.map((point: any) => Number(point?.mgDl ?? point)).filter(Number.isFinite)
    : [];
  const latest = Number(metrics?.latestGlucoseMgDl ?? series[series.length - 1]);
  return <SectionCard icon={Droplets} tone={tone} title="Glucose overview" hint="From your connected CGM or glucometer.">
    <View style={styles.grid}>
      <StatTile label="Latest" value={Number.isFinite(latest) ? `${Math.round(latest)} mg/dL` : "--"} tone={tone} />
      <StatTile label="Readings" value={series.length ? String(series.length) : "--"} tone={tone} />
    </View>
    {series.length >= 2 ? <Sparkline points={series} color={tone} band={{ low: 70, high: 140 }} min={60} max={Math.max(180, ...series)} /> : <Muted>Connect a CGM to see your 24-hour curve.</Muted>}
  </SectionCard>;
}

export function MenstrualSection({ tone, symptoms }: { tone: string; symptoms: any[] }) {
  const recent = (symptoms || []).slice(0, 4);
  return <SectionCard icon={Moon} tone={tone} title="Menstrual & symptom intelligence" hint="Educational cycle tracking — not contraception or fertility advice.">
    {recent.length ? recent.map(entry => <View key={entry._id || entry.date} style={styles.listRow}>
      <Text style={styles.listText}>{entry.date}</Text>
      <Muted>{Array.isArray(entry.categories) ? entry.categories.map((category: any) => category?.name || category).join(", ") : `Severity ${entry.severity ?? "--"}/10`}</Muted>
    </View>) : <Muted>Log cycle and symptoms from Daily Rhythm to build your pattern.</Muted>}
  </SectionCard>;
}

export function BodyCompositionSection({ tone, metrics, devices }: { tone: string; metrics: any; devices: any[] }) {
  const scale = (devices || []).find(device => device.type === "scale");
  const weight = metrics?.weightKg ?? scale?.metrics?.weightKg;
  const bodyFat = metrics?.bodyFatPct ?? scale?.metrics?.bodyFatPct;
  return <SectionCard icon={Activity} tone={tone} title="Body composition" hint={scale ? `From ${scale.vendor || "your scale"}` : "Connect a smart scale for trends."}>
    <View style={styles.grid}>
      <StatTile label="Weight" value={weight == null ? "--" : `${num(weight, 1)} kg`} tone={tone} />
      <StatTile label="Body fat" value={bodyFat == null ? "--" : `${num(bodyFat, 1)}%`} tone={tone} />
    </View>
  </SectionCard>;
}

export function InflammationSection({ tone, reports, symptoms }: { tone: string; reports: any[]; symptoms: any[] }) {
  const markers = (reports || []).flatMap(report => report.markers || []).filter(marker => ["hs-CRP", "hs-CRP (Inflammation Marker)", "ESR", "Ferritin"].includes(marker?.name));
  const flares = (symptoms || []).filter(entry => Number(entry.severity) >= 6).slice(0, 3);
  return <SectionCard icon={Activity} tone={tone} title="Inflammation & flare monitoring">
    {markers.length ? markers.map(marker => {
      const reading = interpretBiomarker(marker.name, marker.value, marker.unit);
      return <View key={marker.name} style={styles.listRow}><Text style={styles.listText}>{marker.name}</Text><Text style={[styles.markerFlag, { color: FLAG_TONE[reading.flag] }]}>{num(reading.value, 1)} {reading.unit} · {reading.flag}</Text></View>;
    }) : <Muted>Attach an inflammation panel (hs-CRP, ESR) for tracking.</Muted>}
    <Text style={styles.subhead}>Recent higher-severity days</Text>
    {flares.length ? flares.map(entry => <View key={entry._id || entry.date} style={styles.listRow}><Text style={styles.listText}>{entry.date}</Text><Muted>Severity {entry.severity}/10</Muted></View>) : <Muted>No flare-level symptom days logged recently.</Muted>}
  </SectionCard>;
}

const styles = StyleSheet.create({
  glass: {
    borderRadius: 20, overflow: "hidden", borderWidth: 1, borderColor: "rgba(255,255,255,0.75)",
    backgroundColor: "rgba(255,255,255,0.42)", shadowColor: "#0B2E2A", shadowOpacity: 0.08, shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 }, elevation: 2
  },
  glassBody: { padding: 16, gap: 10 },
  head: { flexDirection: "row", alignItems: "center", gap: 10 },
  headIcon: { width: 32, height: 32, borderRadius: 16, alignItems: "center", justifyContent: "center" },
  headTitle: { color: colors.text, fontSize: 16, fontWeight: "800", flex: 1 },
  hint: { color: colors.faint, fontSize: 11, marginTop: 2 },
  body: { color: colors.text, fontSize: 14, lineHeight: 20 },
  subhead: { color: colors.faint, fontSize: 11, fontWeight: "800", textTransform: "uppercase", letterSpacing: 0.5, marginTop: 4 },
  scoreRow: { flexDirection: "row", alignItems: "center", gap: 14 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  chipWrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  listRow: { gap: 2, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  listText: { color: colors.text, fontSize: 13, fontWeight: "600", flexShrink: 1 },
  bullet: { width: 6, height: 6, borderRadius: 3, marginRight: 8 },
  projection: { gap: 3, paddingTop: 8, borderTopWidth: 1, borderTopColor: colors.divider },
  projectionHead: { flexDirection: "row", alignItems: "center", gap: 8 },
  link: { fontWeight: "800", marginTop: 4, fontSize: 13 },
  markerRow: { flexDirection: "row", alignItems: "center", gap: 10, paddingTop: 8, borderTopWidth: 1, borderTopColor: colors.divider },
  markerName: { color: colors.text, fontSize: 13, fontWeight: "700" },
  markerValueWrap: { alignItems: "flex-end" },
  markerValue: { fontSize: 14, fontWeight: "900" },
  markerFlag: { fontSize: 11, fontWeight: "700", textTransform: "uppercase" },
  milestone: { flexDirection: "row", gap: 10, alignItems: "flex-start" },
  milestoneDot: { width: 12, height: 12, borderRadius: 6, borderWidth: 2, marginTop: 3 },
  milestoneTime: { fontSize: 11, fontWeight: "900", letterSpacing: 0.5, marginBottom: 2 }
});

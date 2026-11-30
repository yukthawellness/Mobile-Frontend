import React, { useEffect, useState } from "react";
import { Pressable, SafeAreaView, ScrollView, StyleSheet, View } from "react-native";
import { Text } from "../../components/Typography";
import { Activity, CheckCircle2, Flame, Flower2, HeartPulse, Moon, ShieldAlert, Sparkles, Waves, Zap } from "lucide-react-native";
import { api } from "../../api";
import { GlassCard, Muted, Screen } from "../../components";
import { BarRow, RingGauge, StatTile } from "../../components/dataViz";
import { colors, radius } from "../../theme";
import { ProgressAvatar, ProgressMood } from "../../components/ProgressAvatar";
import { Back, NavProps, ProgramIcon, styles as s } from "./screenShared";
import {
  BiomarkerSection, BodyCompositionSection, GlucoseSection, HealthScoreSection, HighestImpactSection,
  InflammationSection, LifestyleSection, MedicationSection, MenstrualSection, ModelResult,
  GlassSurface, NutritionSection, RoadmapSection, TwinAISection
} from "./dashboardSections";

export type DashboardHeroProps = {
  navigation: any;
  programKey: string;
  programName: string;
  healthScore: number | null;
  healthStatus: string;
  adherencePct: number | null;
  guidanceSummary?: string;
  nextAppointmentAt?: string | null;
  metrics: { steps?: number | null; sleepHours?: number | null; restingHeartRateBpm?: number | null; activeEnergyKcal?: number | null; systolicMmHg?: number | null; diastolicMmHg?: number | null; latestGlucoseMgDl?: number | null; hrvMs?: number | null };
  hideCta?: boolean;
};

const statusCopy: Record<string, string> = {
  waiting: "Connect Apple Health or Health Connect to start scoring your trends.",
  stable: "No threshold alerts in your latest sync.",
  alert: "Review your latest health notification."
};

function fmt(value: number | null | undefined, digits = 0) {
  return value == null ? "--" : Number(value).toFixed(digits);
}

function HeroShell({ icon: Icon, tone, eyebrow, title, healthScore, statusLine, children, navigation, programKey, hideCta }: {
  icon: React.ComponentType<{ color?: string; size?: number }>;
  tone: string;
  eyebrow: string;
  title: string;
  healthScore: number | null;
  statusLine: string;
  children?: React.ReactNode;
  navigation: any;
  programKey: string;
  hideCta?: boolean;
}) {
  return <GlassCard contentStyle={{ gap: 14 }}>
    <View style={styles.row}>
      <ProgramIcon icon={Icon} tone={tone} size={50} />
      <View style={{ flex: 1 }}>
        <Text selectable style={[styles.eyebrow, { color: tone }]}>{eyebrow}</Text>
        <Text selectable style={styles.title}>{title}</Text>
        <Muted>{statusLine}</Muted>
      </View>
      {healthScore != null ? <RingGauge value={healthScore} color={tone} caption="Health score" /> : null}
    </View>
    {children}
    {hideCta ? null : <Pressable accessibilityRole="button" onPress={() => navigation.push("ConditionDashboard", { programKey })} style={[styles.cta, { backgroundColor: colors.coral }]}><Text style={styles.ctaText}>View Full Dashboard</Text></Pressable>}
  </GlassCard>;
}

/**
 * The dashboard's adherence bar doubles as the entry point to the expanded progress page,
 * so the number the member sees here and the pillars behind it are one tap apart.
 */
function AdherenceBar({ navigation, label, pct, tone }: { navigation: any; label: string; pct: number; tone?: string }) {
  return <Pressable
    accessibilityRole="button"
    accessibilityLabel={`${label}, ${pct} percent. Open your progress page.`}
    onPress={() => navigation?.navigate("Progress")}
    style={({ pressed }) => (pressed ? { opacity: .7 } : null)}
  >
    <BarRow label={label} pct={pct} tone={tone} valueLabel={`${pct}%  ›`} />
  </Pressable>;
}

/**
 * Blood pressure only appears once a reading exists.
 *
 * Unlike steps or sleep, most members have no cuff, and a permanent "--" tile would read as
 * something they are failing to do rather than something they simply do not measure.
 */
function BloodPressureTile({ metrics, tone }: { metrics: DashboardHeroProps["metrics"]; tone?: string }) {
  if (metrics.systolicMmHg == null || metrics.diastolicMmHg == null) return null;
  return <StatTile label="Blood pressure" value={`${Math.round(metrics.systolicMmHg)}/${Math.round(metrics.diastolicMmHg)}`} tone={tone} />;
}

export function PCOSDashboardHero({ navigation, programKey, healthScore, healthStatus, adherencePct, guidanceSummary, metrics, hideCta }: DashboardHeroProps) {
  return <HeroShell icon={Flower2} tone={colors.primary} eyebrow="PCOS REVERSAL" title="Hormonal Health" healthScore={healthScore} statusLine={statusCopy[healthStatus] || statusCopy.waiting} navigation={navigation} programKey={programKey} hideCta={hideCta}>
    <View style={styles.grid}>
      <StatTile label="Sleep" value={metrics.sleepHours == null ? "--" : `${fmt(metrics.sleepHours, 1)}h`} tone={colors.primary} />
      <StatTile label="Steps" value={metrics.steps == null ? "--" : Number(metrics.steps).toLocaleString()} tone={colors.primary} />
    </View>
    {adherencePct != null ? <AdherenceBar navigation={navigation} label="Ritual adherence" pct={adherencePct} tone={colors.primary} /> : null}
    {guidanceSummary ? <View style={styles.tip}><Muted>{guidanceSummary}</Muted></View> : null}
  </HeroShell>;
}

export function MetabolicDashboardHero({ navigation, programKey, healthScore, healthStatus, adherencePct, guidanceSummary, metrics, hideCta }: DashboardHeroProps) {
  return <HeroShell icon={Flame} tone={colors.gold} eyebrow="METABOLIC RESET" title="Metabolic Health" healthScore={healthScore} statusLine={statusCopy[healthStatus] || statusCopy.waiting} navigation={navigation} programKey={programKey} hideCta={hideCta}>
    <View style={styles.grid}>
      <StatTile label="Active energy" value={metrics.activeEnergyKcal == null ? "--" : `${Math.round(metrics.activeEnergyKcal)} kcal`} tone={colors.gold} />
      <StatTile label="Steps" value={metrics.steps == null ? "--" : Number(metrics.steps).toLocaleString()} tone={colors.gold} />
      <BloodPressureTile metrics={metrics} tone={colors.gold} />
    </View>
    {adherencePct != null ? <AdherenceBar navigation={navigation} label="Plan adherence" pct={adherencePct} tone={colors.gold} /> : null}
    {guidanceSummary ? <View style={styles.tip}><Muted>{guidanceSummary}</Muted></View> : null}
  </HeroShell>;
}

export function DiabetesDashboardHero({ navigation, programKey, healthScore, healthStatus, adherencePct, guidanceSummary, metrics, hideCta }: DashboardHeroProps) {
  return <HeroShell icon={Waves} tone={colors.crimson} eyebrow="DIABETES CARE" title="Glucose & Metabolic Health" healthScore={healthScore} statusLine={statusCopy[healthStatus] || statusCopy.waiting} navigation={navigation} programKey={programKey} hideCta={hideCta}>
    <View style={styles.grid}>
      <StatTile label="Resting HR" value={metrics.restingHeartRateBpm == null ? "--" : `${Math.round(metrics.restingHeartRateBpm)} bpm`} tone={colors.crimson} />
      <StatTile label="Sleep" value={metrics.sleepHours == null ? "--" : `${fmt(metrics.sleepHours, 1)}h`} tone={colors.crimson} />
      <BloodPressureTile metrics={metrics} tone={colors.crimson} />
    </View>
    {adherencePct != null ? <AdherenceBar navigation={navigation} label="Medication & monitoring adherence" pct={adherencePct} tone={colors.crimson} /> : null}
    {guidanceSummary ? <View style={styles.tip}><Muted>{guidanceSummary}</Muted></View> : null}
  </HeroShell>;
}

export function AutoimmuneDashboardHero({ navigation, programKey, healthScore, healthStatus, adherencePct, guidanceSummary, metrics, hideCta }: DashboardHeroProps) {
  return <HeroShell icon={ShieldAlert} tone={colors.sage} eyebrow="AUTOIMMUNE SUPPORT" title="Inflammation & Resilience" healthScore={healthScore} statusLine={statusCopy[healthStatus] || statusCopy.waiting} navigation={navigation} programKey={programKey} hideCta={hideCta}>
    <View style={styles.grid}>
      <StatTile label="Sleep" value={metrics.sleepHours == null ? "--" : `${fmt(metrics.sleepHours, 1)}h`} tone={colors.sage} />
      <StatTile label="Resting HR" value={metrics.restingHeartRateBpm == null ? "--" : `${Math.round(metrics.restingHeartRateBpm)} bpm`} tone={colors.sage} />
    </View>
    {adherencePct != null ? <AdherenceBar navigation={navigation} label="Recovery routine adherence" pct={adherencePct} tone={colors.sage} /> : null}
    {guidanceSummary ? <View style={styles.tip}><Muted>{guidanceSummary}</Muted></View> : null}
  </HeroShell>;
}

export function BeautyDashboardHero({ navigation, programKey, healthScore, healthStatus, adherencePct, guidanceSummary, metrics, hideCta }: DashboardHeroProps) {
  return <HeroShell icon={Sparkles} tone={colors.gold} eyebrow="BEAUTY & SKIN" title="Radiance Profile" healthScore={healthScore} statusLine={statusCopy[healthStatus] || statusCopy.waiting} navigation={navigation} programKey={programKey} hideCta={hideCta}>
    <View style={styles.grid}>
      <StatTile label="Sleep" value={metrics.sleepHours == null ? "--" : `${fmt(metrics.sleepHours, 1)}h`} tone={colors.gold} />
      <StatTile label="Steps" value={metrics.steps == null ? "--" : Number(metrics.steps).toLocaleString()} tone={colors.gold} />
    </View>
    {adherencePct != null ? <AdherenceBar navigation={navigation} label="Skincare ritual adherence" pct={adherencePct} tone={colors.gold} /> : null}
    {guidanceSummary ? <View style={styles.tip}><Muted>{guidanceSummary}</Muted></View> : null}
  </HeroShell>;
}

export function WellnessDashboardHero({ navigation, programKey, healthScore, healthStatus, adherencePct, guidanceSummary, metrics, hideCta }: DashboardHeroProps) {
  return <HeroShell icon={HeartPulse} tone={colors.primary} eyebrow="EVERYDAY WELLNESS" title="Holistic Health" healthScore={healthScore} statusLine={statusCopy[healthStatus] || statusCopy.waiting} navigation={navigation} programKey={programKey} hideCta={hideCta}>
    <View style={styles.grid}>
      <StatTile label="Sleep" value={metrics.sleepHours == null ? "--" : `${fmt(metrics.sleepHours, 1)}h`} />
      <StatTile label="Steps" value={metrics.steps == null ? "--" : Number(metrics.steps).toLocaleString()} />
      <StatTile label="Resting HR" value={metrics.restingHeartRateBpm == null ? "--" : `${Math.round(metrics.restingHeartRateBpm)} bpm`} />
      <StatTile label="Active energy" value={metrics.activeEnergyKcal == null ? "--" : `${Math.round(metrics.activeEnergyKcal)} kcal`} />
      <BloodPressureTile metrics={metrics} />
    </View>
    {adherencePct != null ? <AdherenceBar navigation={navigation} label="Daily ritual adherence" pct={adherencePct} /> : null}
    {guidanceSummary ? <View style={styles.tip}><Muted>{guidanceSummary}</Muted></View> : null}
  </HeroShell>;
}

const HERO_BY_PROGRAM: Record<string, React.ComponentType<DashboardHeroProps>> = {
  pcos: PCOSDashboardHero,
  metabolic: MetabolicDashboardHero,
  metabolic_reset: MetabolicDashboardHero,
  diabetes: DiabetesDashboardHero,
  autoimmune: AutoimmuneDashboardHero,
  beauty: BeautyDashboardHero,
  wellness: WellnessDashboardHero
};

export function ConditionDashboardHero(props: DashboardHeroProps) {
  const Hero = HERO_BY_PROGRAM[props.programKey] || WellnessDashboardHero;
  return <Hero {...props} />;
}

export function HealthOverviewDashboard({ navigation, programKey, programName, healthScore, adherencePct, guidanceSummary, metrics, metabolicScore, sleepHrvScore, adherenceDays, avatarMood = "resting", avatarImageUrl }: DashboardHeroProps & { metabolicScore?: number | null; sleepHrvScore?: number | null; adherenceDays?: number | null; avatarMood?: ProgressMood; avatarImageUrl?: string | null }) {
  const hasMetabolicData = metrics.latestGlucoseMgDl != null || metrics.restingHeartRateBpm != null || metrics.systolicMmHg != null;
  const hasSleepHrvData = metrics.sleepHours != null || metrics.hrvMs != null;
  const metricRows = [
    { label: "Sleep", value: metrics.sleepHours == null ? "No reading" : `${fmt(metrics.sleepHours, 1)} hr`, detail: metrics.sleepHours == null ? "Connect a health source" : "Last 24 hours", icon: Moon, tone: colors.primary },
    { label: "Blood glucose", value: metrics.latestGlucoseMgDl == null ? "No reading" : `${Math.round(metrics.latestGlucoseMgDl)} mg/dL`, detail: metrics.latestGlucoseMgDl == null ? "Connect a glucose monitor" : "Most recent reading", icon: Waves, tone: colors.crimson },
    { label: "Metabolic score", value: !hasMetabolicData || metabolicScore == null ? "--" : `${Math.round(metabolicScore)}/100`, detail: hasMetabolicData ? "Estimate from health data" : "Connect glucose or heart-rate data", icon: Flame, tone: colors.gold },
    { label: "Sleep & HRV estimate", value: !hasSleepHrvData || sleepHrvScore == null ? "--" : `${Math.round(sleepHrvScore)}/100`, detail: hasSleepHrvData ? "Not a stress diagnosis" : "Connect sleep or HRV data", icon: Activity, tone: colors.sage },
    { label: "Active energy", value: metrics.activeEnergyKcal == null ? "No reading" : `${Math.round(metrics.activeEnergyKcal)} kcal`, detail: metrics.activeEnergyKcal == null ? "Connect a health source" : "Today", icon: Zap, tone: colors.green },
    { label: "Routine completion", value: adherencePct == null ? "--" : `${Math.round(adherencePct)}%`, detail: adherenceDays == null ? "Scheduled reminders" : `Scheduled reminders, ${adherenceDays} days`, icon: CheckCircle2, tone: colors.primary }
  ];

  // A brand-new member has nothing to chart yet. Show the first steps instead of a grid of dashes.
  const hasAnyData = healthScore != null || adherencePct != null || metricRows.some(row => row.value !== "No reading" && row.value !== "--");

  return <GlassCard contentStyle={{ gap: 14 }}>
    <View style={overviewStyles.top}>
      <View style={{ flex: 1 }}>
        <Text selectable style={overviewStyles.eyebrow}>{programName.toUpperCase()}</Text>
        <Text selectable style={overviewStyles.title}>Your health today</Text>
        <Muted>Readings appear when a supported source is connected.</Muted>
      </View>
      {healthScore == null
        ? <View style={overviewStyles.emptyScore}><Text selectable style={overviewStyles.emptyScoreValue}>--</Text><Muted>out of 100</Muted></View>
        : <RingGauge value={healthScore} color={colors.green} caption="Wellness score" />}
    </View>

    <View style={overviewStyles.avatarStage}>
      <ProgressAvatar mood={avatarMood} size={72} imageUrl={avatarImageUrl} />
    </View>

    {!hasAnyData ? <View style={overviewStyles.getStarted}>
      <Text selectable style={overviewStyles.getStartedTitle}>Get started for a healthier future</Text>
      <Muted>Your dashboard comes alive as you go. Take your assessment and connect a health source to see your score, sleep, glucose and routine trends here.</Muted>
      <Pressable accessibilityRole="button" onPress={() => navigation.push("AssessmentQuiz", { programKey })} style={[styles.cta, { backgroundColor: colors.coral }]}><Text style={styles.ctaText}>Take your health assessment</Text></Pressable>
      <Pressable accessibilityRole="button" onPress={() => navigation.push("Utility", { type: "devices" })} style={overviewStyles.secondaryCta}><Text style={overviewStyles.secondaryCtaText}>Connect a health device</Text></Pressable>
    </View> : <View style={overviewStyles.grid}>
      {metricRows.map(({ label, value, detail, icon: Icon, tone }) => <View key={label} style={overviewStyles.metric}>
        <View style={overviewStyles.metricHead}><Icon color={tone} size={16} /><Text selectable style={overviewStyles.metricLabel}>{label}</Text></View>
        <Text selectable style={[overviewStyles.metricValue, value === "No reading" && overviewStyles.missingValue]}>{value}</Text>
        <Muted>{detail}</Muted>
      </View>)}
    </View>}

    {guidanceSummary ? <View style={overviewStyles.insight}>
      <Sparkles color={colors.gold} size={17} />
      <View style={{ flex: 1, gap: 3 }}><Text selectable style={overviewStyles.insightLabel}>TODAY&apos;S INSIGHT</Text><Muted>{guidanceSummary}</Muted></View>
    </View> : null}

    <Pressable accessibilityRole="button" onPress={() => navigation.push("ConditionDashboard", { programKey })} style={[styles.cta, { backgroundColor: colors.coral }]}>
      <Text style={styles.ctaText}>View Full Dashboard</Text>
    </Pressable>
  </GlassCard>;
}

const overviewStyles = StyleSheet.create({
  top: { flexDirection: "row", alignItems: "center", gap: 12 },
  getStarted: { gap: 10, padding: 14, backgroundColor: colors.wash, borderRadius: 8 },
  getStartedTitle: { color: colors.text, fontSize: 17, fontWeight: "800" },
  secondaryCta: { minHeight: 44, borderRadius: 999, borderWidth: 1.5, borderColor: colors.coral, alignItems: "center", justifyContent: "center", paddingHorizontal: 16 },
  secondaryCtaText: { color: colors.coral, fontWeight: "800" },
  avatarStage: { minHeight: 104, alignItems: "center", justifyContent: "center", backgroundColor: colors.wash, borderRadius: 8, overflow: "hidden" },
  eyebrow: { color: colors.muted, fontSize: 10, fontWeight: "900", letterSpacing: 0.8 },
  title: { color: colors.text, fontSize: 20, fontWeight: "800", marginVertical: 3 },
  emptyScore: { width: 88, height: 88, borderRadius: 44, borderWidth: 8, borderColor: colors.divider, alignItems: "center", justifyContent: "center" },
  emptyScoreValue: { color: colors.text, fontSize: 22, fontWeight: "800" },
  grid: { flexDirection: "row", flexWrap: "wrap", columnGap: 16, rowGap: 12 },
  metric: { flexBasis: "46%", flexGrow: 1, minWidth: 130, borderTopWidth: 1, borderTopColor: colors.divider, paddingTop: 10, gap: 3 },
  metricHead: { flexDirection: "row", alignItems: "center", gap: 6 },
  metricLabel: { color: colors.muted, fontSize: 12, fontWeight: "700", flexShrink: 1 },
  metricValue: { color: colors.text, fontSize: 19, fontWeight: "800", fontVariant: ["tabular-nums"] },
  missingValue: { color: colors.faint, fontSize: 15 },
  insight: { flexDirection: "row", alignItems: "flex-start", gap: 10, padding: 12, backgroundColor: colors.wash, borderRadius: 8 },
  insightLabel: { color: colors.gold, fontSize: 10, fontWeight: "900", letterSpacing: 0.6 }
});

const PROGRAM_TITLES: Record<string, string> = { pcos: "PCOS Reversal", metabolic: "Metabolic Reset", metabolic_reset: "Metabolic Reset", diabetes: "Diabetes Care", autoimmune: "Autoimmune Support", beauty: "Beauty & Skin", wellness: "Everyday Wellness" };

type DashboardData = {
  loading: boolean;
  health: any;
  guidance: any;
  insight: any;
  adherence: any;
  reminders: any[];
  meals: any[];
  symptoms: any[];
  programs: any[];
  assessments: any[];
  reports: any[];
  appointments: any[];
  devices: any[];
  model: ModelResult;
};

const EMPTY: Omit<DashboardData, "loading"> = { health: null, guidance: null, insight: null, adherence: null, reminders: [], meals: [], symptoms: [], programs: [], assessments: [], reports: [], appointments: [], devices: [], model: null };

function useConditionDashboardData(programKey: string): DashboardData {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<Omit<DashboardData, "loading">>(EMPTY);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const q = encodeURIComponent(programKey);
    Promise.allSettled([
      api.get<any>("/devices/health/summary"),
      api.post<any>("/ai/personalized-guidance", { programKey }),
      api.get<any>("/tracking/reminders/adherence?days=7"),
      api.get<any[]>("/tracking/reminders"),
      api.get<any[]>("/tracking/meals"),
      api.get<any[]>(`/tracking/symptoms?programKey=${q}`),
      api.get<any[]>("/programs"),
      api.get<any[]>("/ai/assessments"),
      api.get<any[]>("/diagnostics/reports"),
      api.get<any[]>("/telehealth/appointments"),
      api.get<any>(`/ai/insight?programKey=${q}`),
      api.get<any>(`/analysis/me/results/latest?programKey=${q}`),
      api.get<any[]>("/devices")
    ]).then(results => {
      if (!active) return;
      const value = <T,>(index: number, fallback: T): T => results[index].status === "fulfilled" ? (results[index] as PromiseFulfilledResult<T>).value ?? fallback : fallback;
      setData({
        health: value(0, null),
        guidance: value(1, null),
        adherence: value(2, null),
        reminders: value(3, [] as any[]),
        meals: value(4, [] as any[]),
        symptoms: value(5, [] as any[]),
        programs: value(6, [] as any[]),
        assessments: value(7, [] as any[]),
        reports: value(8, [] as any[]),
        appointments: value(9, [] as any[]),
        insight: value(10, null),
        model: value<ModelResult>(11, null),
        devices: value(12, [] as any[])
      });
      setLoading(false);
    });
    return () => { active = false; };
  }, [programKey]);

  return { loading, ...data };
}

function assessmentScoresFor(assessments: any[], programKey: string): { label: string; score: number }[] {
  const canonical = programKey === "metabolic" ? "metabolic_reset" : programKey;
  const match = (assessments || []).find(row => row.programKey === programKey || row.programKey === canonical);
  const scores = match?.result?.scores;
  return Array.isArray(scores) ? scores.filter((item: any) => item && typeof item.label === "string" && Number.isFinite(item.score)) : [];
}

function milestonesFor(assessments: any[], programKey: string): { timeframe?: string; goal?: string }[] {
  const canonical = programKey === "metabolic" ? "metabolic_reset" : programKey;
  const match = (assessments || []).find(row => row.programKey === programKey || row.programKey === canonical);
  return Array.isArray(match?.result?.milestones) ? match.result.milestones : [];
}

function heroPropsFrom(data: DashboardData, navigation: any, programKey: string): DashboardHeroProps {
  const metrics = data.health?.metrics || {};
  return {
    navigation,
    programKey,
    programName: PROGRAM_TITLES[programKey] || "Everyday Wellness",
    healthScore: Number.isFinite(data.health?.analysis?.score) ? data.health.analysis.score : null,
    healthStatus: data.health?.analysis?.status || "waiting",
    adherencePct: data.adherence?.adherencePct ?? null,
    guidanceSummary: data.guidance?.summary,
    nextAppointmentAt: null,
    metrics: { steps: metrics.steps ?? null, sleepHours: metrics.sleepHours ?? null, restingHeartRateBpm: metrics.restingHeartRateBpm ?? null, activeEnergyKcal: metrics.activeEnergyKcal ?? null }
  };
}

function RemindersSection({ title, reminders, navigation }: { title: string; reminders: any[]; navigation: any }) {
  const items = (reminders || []).filter(item => item.isActive).slice(0, 5);
  return <GlassSurface>
    <Text style={styles.sectionTitle}>{title}</Text>
    {items.length ? items.map(item => <View key={item._id} style={styles.listRow}><Text style={styles.listRowTitle}>{item.title || item.supplementName}</Text><Muted>{item.actionText || `${item.dosageAmount || ""} ${item.dosageUnit || ""}`.trim() || "Daily reminder"}</Muted></View>) : <Muted>Get started by adding your first reminder in Today’s tasks. Small daily actions build lasting change.</Muted>}
    <Pressable accessibilityRole="button" onPress={() => navigation.navigate("Tabs", { screen: "Track" })}><Text style={styles.link}>Open Daily Rhythm</Text></Pressable>
  </GlassSurface>;
}

function MealsSection({ meals }: { meals: any[] }) {
  const items = (meals || []).slice(0, 3);
  return <GlassSurface>
    <Text style={styles.sectionTitle}>Recent meals</Text>
    {items.length ? items.map(item => <View key={item._id} style={styles.listRow}><Text style={styles.listRowTitle}>{item.mealName || "Meal scan"}</Text><Muted>{item.aiAnalysis?.calories != null ? `${item.aiAnalysis.calories} kcal` : "Calories not analysed"}{item.aiAnalysis?.glucoseImpact ? ` - ${item.aiAnalysis.glucoseImpact} glucose impact` : ""}</Muted></View>) : <Muted>No meals logged yet. Scan your next meal to see its calories and glucose impact here.</Muted>}
  </GlassSurface>;
}

function SymptomsSection({ symptoms }: { symptoms: any[] }) {
  const items = (symptoms || []).slice(0, 5);
  return <GlassSurface>
    <Text style={styles.sectionTitle}>Recent symptom check-ins</Text>
    {items.length ? items.map(item => <View key={item._id || item.date} style={styles.listRow}><Text style={styles.listRowTitle}>{item.date}</Text><Muted>Severity {item.severity ?? "--"}/10{(item.categories || []).length ? ` - ${item.categories.join(", ")}` : ""}</Muted></View>) : <Muted>No symptom check-ins logged yet.</Muted>}
  </GlassSurface>;
}

function ExploreProgramsSection({ programs, programKey, navigation }: { programs: any[]; programKey: string; navigation: any }) {
  const items = (programs || []).filter(item => item.status === "active" && item.key !== programKey).slice(0, 3);
  if (!items.length) return null;
  return <GlassSurface>
    <Text style={styles.sectionTitle}>Explore other programmes</Text>
    {items.map(item => <Pressable key={item._id} accessibilityRole="button" onPress={() => navigation.push("ProgramLanding", { programKey: item.key })}><View style={styles.listRow}><Text style={styles.listRowTitle}>{item.name}</Text><Muted>{item.tagline}</Muted></View></Pressable>)}
  </GlassSurface>;
}

function ProgramPlanLink({ navigation, programKey }: { navigation: any; programKey: string }) {
  return <Pressable accessibilityRole="button" onPress={() => navigation.push("ProgramDashboard", { programKey })}><GlassSurface><Text style={styles.sectionTitle}>Program plan & trackers</Text><Muted>Open your structured today plan, trackers, labs and milestones.</Muted></GlassSurface></Pressable>;
}

const TONE_BY_PROGRAM: Record<string, string> = {
  pcos: colors.primary, metabolic: colors.gold, metabolic_reset: colors.gold, diabetes: colors.crimson,
  autoimmune: colors.sage, beauty: colors.gold, wellness: colors.primary
};

const RITUAL_TITLE: Record<string, string> = {
  pcos: "Today's hormonal rituals", metabolic: "Today's metabolic rituals", metabolic_reset: "Today's metabolic rituals",
  diabetes: "Medication & monitoring", autoimmune: "Recovery rituals", beauty: "Skincare & beauty rituals", wellness: "Daily rituals"
};

const HERO_COMPONENT: Record<string, React.ComponentType<DashboardHeroProps>> = HERO_BY_PROGRAM;

function ConditionExtras({ programKey, tone, data }: { programKey: string; tone: string; data: DashboardData }) {
  const metrics = data.health?.metrics || {};
  if (programKey === "diabetes") return <GlucoseSection tone={tone} metrics={metrics} />;
  if (programKey === "pcos") return <MenstrualSection tone={tone} symptoms={data.symptoms} />;
  if (programKey === "metabolic" || programKey === "metabolic_reset") return <BodyCompositionSection tone={tone} metrics={metrics} devices={data.devices} />;
  if (programKey === "autoimmune") return <InflammationSection tone={tone} reports={data.reports} symptoms={data.symptoms} />;
  return null;
}

function ConditionDashboardBody({ navigation, programKey }: { navigation: any; programKey: string }) {
  const data = useConditionDashboardData(programKey);
  const tone = TONE_BY_PROGRAM[programKey] || colors.primary;
  const Hero = HERO_COMPONENT[programKey] || WellnessDashboardHero;
  const adherencePct = data.adherence?.adherencePct ?? null;
  return <Screen background={[`${tone}40`, colors.bg, colors.bgEdge]}><SafeAreaView style={{ flex: 1 }}><ScrollView contentContainerStyle={s.content}>
    <Back navigation={navigation} title={PROGRAM_TITLES[programKey] || "Everyday Wellness"} />
    <Hero {...heroPropsFrom(data, navigation, programKey)} hideCta />
    <HealthScoreSection tone={tone} analysis={data.health?.analysis} assessmentScores={assessmentScoresFor(data.assessments, programKey)} model={data.model} />
    <HighestImpactSection tone={tone} guidance={data.guidance} insight={data.insight} model={data.model} />
    <ConditionExtras programKey={programKey} tone={tone} data={data} />
    <BiomarkerSection tone={tone} reports={data.reports} />
    <LifestyleSection tone={tone} analysis={data.health?.analysis} metrics={data.health?.metrics} adherencePct={adherencePct} />
    <NutritionSection tone={tone} programKey={programKey} meals={data.meals} />
    <RoadmapSection tone={tone} milestones={milestonesFor(data.assessments, programKey)} />
    <MedicationSection tone={tone} reminders={data.reminders} navigation={navigation} />
    <RemindersSection title={RITUAL_TITLE[programKey] || "Daily rituals"} reminders={data.reminders} navigation={navigation} />
    {programKey === "wellness" ? <ExploreProgramsSection programs={data.programs} programKey={programKey} navigation={navigation} /> : null}
    <TwinAISection tone={tone} programKey={programKey} model={data.model} reports={data.reports} inputs={{
      wearable: data.devices.length > 0 || Object.values(data.health?.metrics || {}).some(value => value != null),
      labs: data.reports.some((report: any) => (report.markers || []).length > 0),
      symptoms: data.symptoms.length > 0,
      meals: data.meals.length > 0,
      routine: adherencePct != null && adherencePct > 0
    }} />
    <ProgramPlanLink navigation={navigation} programKey={programKey} />
  </ScrollView></SafeAreaView></Screen>;
}

export function ConditionDashboardScreen({ navigation, route }: NavProps) {
  const programKey = String(route?.params?.programKey || "wellness");
  return <ConditionDashboardBody navigation={navigation} programKey={programKey} />;
}

export const PCOSDashboardScreen = (props: NavProps) => <ConditionDashboardBody navigation={props.navigation} programKey={String(props.route?.params?.programKey || "pcos")} />;
export const MetabolicDashboardScreen = (props: NavProps) => <ConditionDashboardBody navigation={props.navigation} programKey={String(props.route?.params?.programKey || "metabolic")} />;
export const DiabetesDashboardScreen = (props: NavProps) => <ConditionDashboardBody navigation={props.navigation} programKey={String(props.route?.params?.programKey || "diabetes")} />;
export const AutoimmuneDashboardScreen = (props: NavProps) => <ConditionDashboardBody navigation={props.navigation} programKey={String(props.route?.params?.programKey || "autoimmune")} />;
export const BeautyDashboardScreen = (props: NavProps) => <ConditionDashboardBody navigation={props.navigation} programKey={String(props.route?.params?.programKey || "beauty")} />;
export const WellnessDashboardScreen = (props: NavProps) => <ConditionDashboardBody navigation={props.navigation} programKey={String(props.route?.params?.programKey || "wellness")} />;

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 14 },
  eyebrow: { fontSize: 11, fontWeight: "900", letterSpacing: 0.6, marginBottom: 2 },
  title: { color: colors.text, fontSize: 21, fontWeight: "900", marginBottom: 4 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  tip: { backgroundColor: colors.wash, borderRadius: radius.sm, padding: 12 },
  cta: { minHeight: 46, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  ctaText: { color: "white", fontWeight: "800", fontSize: 14 },
  sectionTitle: { color: colors.text, fontSize: 16, fontWeight: "800", marginBottom: 8 },
  listRow: { paddingVertical: 8, borderTopWidth: 1, borderTopColor: colors.divider },
  listRowTitle: { color: colors.text, fontSize: 14, fontWeight: "700", marginBottom: 2 },
  link: { color: colors.primary, fontWeight: "800", marginTop: 10 }
});

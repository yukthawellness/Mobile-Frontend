import React, { useEffect, useState } from "react";
import { Pressable, SafeAreaView, ScrollView, StyleSheet, Text, View } from "react-native";
import { Flame, Flower2, HeartPulse, ShieldAlert, Sparkles, Waves } from "lucide-react-native";
import { api } from "../../api";
import { Card, GlassCard, Muted, Screen } from "../../components";
import { BarRow, RingGauge, StatTile } from "../../components/dataViz";
import { colors } from "../../theme";
import { Back, NavProps, styles as s } from "./screenShared";

export type DashboardHeroProps = {
  navigation: any;
  programKey: string;
  programName: string;
  healthScore: number | null;
  healthStatus: string;
  adherencePct: number | null;
  guidanceSummary?: string;
  nextAppointmentAt?: string | null;
  metrics: { steps?: number | null; sleepHours?: number | null; restingHeartRateBpm?: number | null; activeEnergyKcal?: number | null };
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
      <View style={{ flex: 1 }}>
        <View style={styles.eyebrowRow}><Icon color={tone} size={16} /><Text selectable style={[styles.eyebrow, { color: tone }]}>{eyebrow}</Text></View>
        <Text selectable style={styles.title}>{title}</Text>
        <Muted>{statusLine}</Muted>
      </View>
      {healthScore != null ? <RingGauge value={healthScore} color={tone} caption="Health score" /> : null}
    </View>
    {children}
    {hideCta ? null : <Pressable accessibilityRole="button" onPress={() => navigation.navigate("ConditionDashboard", { programKey })} style={[styles.cta, { backgroundColor: tone }]}><Text style={styles.ctaText}>View Full Dashboard</Text></Pressable>}
  </GlassCard>;
}

export function PCOSDashboardHero({ navigation, programKey, healthScore, healthStatus, adherencePct, guidanceSummary, metrics, hideCta }: DashboardHeroProps) {
  return <HeroShell icon={Flower2} tone={colors.primary} eyebrow="PCOS REVERSAL" title="Hormonal Health" healthScore={healthScore} statusLine={statusCopy[healthStatus] || statusCopy.waiting} navigation={navigation} programKey={programKey} hideCta={hideCta}>
    <View style={styles.grid}>
      <StatTile label="Sleep" value={metrics.sleepHours == null ? "--" : `${fmt(metrics.sleepHours, 1)}h`} tone={colors.primary} />
      <StatTile label="Steps" value={metrics.steps == null ? "--" : Number(metrics.steps).toLocaleString()} tone={colors.primary} />
    </View>
    {adherencePct != null ? <BarRow label="Ritual adherence" pct={adherencePct} tone={colors.primary} valueLabel={`${adherencePct}%`} /> : null}
    {guidanceSummary ? <Card style={styles.tip}><Muted>{guidanceSummary}</Muted></Card> : null}
  </HeroShell>;
}

export function MetabolicDashboardHero({ navigation, programKey, healthScore, healthStatus, adherencePct, guidanceSummary, metrics, hideCta }: DashboardHeroProps) {
  return <HeroShell icon={Flame} tone={colors.gold} eyebrow="METABOLIC RESET" title="Metabolic Health" healthScore={healthScore} statusLine={statusCopy[healthStatus] || statusCopy.waiting} navigation={navigation} programKey={programKey} hideCta={hideCta}>
    <View style={styles.grid}>
      <StatTile label="Active energy" value={metrics.activeEnergyKcal == null ? "--" : `${Math.round(metrics.activeEnergyKcal)} kcal`} tone={colors.gold} />
      <StatTile label="Steps" value={metrics.steps == null ? "--" : Number(metrics.steps).toLocaleString()} tone={colors.gold} />
    </View>
    {adherencePct != null ? <BarRow label="Plan adherence" pct={adherencePct} tone={colors.gold} valueLabel={`${adherencePct}%`} /> : null}
    {guidanceSummary ? <Card style={styles.tip}><Muted>{guidanceSummary}</Muted></Card> : null}
  </HeroShell>;
}

export function DiabetesDashboardHero({ navigation, programKey, healthScore, healthStatus, adherencePct, guidanceSummary, metrics, hideCta }: DashboardHeroProps) {
  return <HeroShell icon={Waves} tone={colors.crimson} eyebrow="DIABETES CARE" title="Glucose & Metabolic Health" healthScore={healthScore} statusLine={statusCopy[healthStatus] || statusCopy.waiting} navigation={navigation} programKey={programKey} hideCta={hideCta}>
    <View style={styles.grid}>
      <StatTile label="Resting HR" value={metrics.restingHeartRateBpm == null ? "--" : `${Math.round(metrics.restingHeartRateBpm)} bpm`} tone={colors.crimson} />
      <StatTile label="Sleep" value={metrics.sleepHours == null ? "--" : `${fmt(metrics.sleepHours, 1)}h`} tone={colors.crimson} />
    </View>
    {adherencePct != null ? <BarRow label="Medication & monitoring adherence" pct={adherencePct} tone={colors.crimson} valueLabel={`${adherencePct}%`} /> : null}
    {guidanceSummary ? <Card style={styles.tip}><Muted>{guidanceSummary}</Muted></Card> : null}
  </HeroShell>;
}

export function AutoimmuneDashboardHero({ navigation, programKey, healthScore, healthStatus, adherencePct, guidanceSummary, metrics, hideCta }: DashboardHeroProps) {
  return <HeroShell icon={ShieldAlert} tone={colors.sage} eyebrow="AUTOIMMUNE SUPPORT" title="Inflammation & Resilience" healthScore={healthScore} statusLine={statusCopy[healthStatus] || statusCopy.waiting} navigation={navigation} programKey={programKey} hideCta={hideCta}>
    <View style={styles.grid}>
      <StatTile label="Sleep" value={metrics.sleepHours == null ? "--" : `${fmt(metrics.sleepHours, 1)}h`} tone={colors.sage} />
      <StatTile label="Resting HR" value={metrics.restingHeartRateBpm == null ? "--" : `${Math.round(metrics.restingHeartRateBpm)} bpm`} tone={colors.sage} />
    </View>
    {adherencePct != null ? <BarRow label="Recovery routine adherence" pct={adherencePct} tone={colors.sage} valueLabel={`${adherencePct}%`} /> : null}
    {guidanceSummary ? <Card style={styles.tip}><Muted>{guidanceSummary}</Muted></Card> : null}
  </HeroShell>;
}

export function BeautyDashboardHero({ navigation, programKey, healthScore, healthStatus, adherencePct, guidanceSummary, metrics, hideCta }: DashboardHeroProps) {
  return <HeroShell icon={Sparkles} tone={colors.gold} eyebrow="BEAUTY & SKIN" title="Radiance Profile" healthScore={healthScore} statusLine={statusCopy[healthStatus] || statusCopy.waiting} navigation={navigation} programKey={programKey} hideCta={hideCta}>
    <View style={styles.grid}>
      <StatTile label="Sleep" value={metrics.sleepHours == null ? "--" : `${fmt(metrics.sleepHours, 1)}h`} tone={colors.gold} />
      <StatTile label="Steps" value={metrics.steps == null ? "--" : Number(metrics.steps).toLocaleString()} tone={colors.gold} />
    </View>
    {adherencePct != null ? <BarRow label="Skincare ritual adherence" pct={adherencePct} tone={colors.gold} valueLabel={`${adherencePct}%`} /> : null}
    {guidanceSummary ? <Card style={styles.tip}><Muted>{guidanceSummary}</Muted></Card> : null}
  </HeroShell>;
}

export function WellnessDashboardHero({ navigation, programKey, healthScore, healthStatus, adherencePct, guidanceSummary, metrics, hideCta }: DashboardHeroProps) {
  return <HeroShell icon={HeartPulse} tone={colors.primary} eyebrow="EVERYDAY WELLNESS" title="Holistic Health" healthScore={healthScore} statusLine={statusCopy[healthStatus] || statusCopy.waiting} navigation={navigation} programKey={programKey} hideCta={hideCta}>
    <View style={styles.grid}>
      <StatTile label="Sleep" value={metrics.sleepHours == null ? "--" : `${fmt(metrics.sleepHours, 1)}h`} />
      <StatTile label="Steps" value={metrics.steps == null ? "--" : Number(metrics.steps).toLocaleString()} />
      <StatTile label="Resting HR" value={metrics.restingHeartRateBpm == null ? "--" : `${Math.round(metrics.restingHeartRateBpm)} bpm`} />
      <StatTile label="Active energy" value={metrics.activeEnergyKcal == null ? "--" : `${Math.round(metrics.activeEnergyKcal)} kcal`} />
    </View>
    {adherencePct != null ? <BarRow label="Daily ritual adherence" pct={adherencePct} valueLabel={`${adherencePct}%`} /> : null}
    {guidanceSummary ? <Card style={styles.tip}><Muted>{guidanceSummary}</Muted></Card> : null}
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

const PROGRAM_TITLES: Record<string, string> = { pcos: "PCOS Reversal", metabolic: "Metabolic Reset", metabolic_reset: "Metabolic Reset", diabetes: "Diabetes Care", autoimmune: "Autoimmune Support", beauty: "Beauty & Skin", wellness: "Everyday Wellness" };

type DashboardData = {
  loading: boolean;
  health: any;
  guidance: any;
  adherence: any;
  reminders: any[];
  meals: any[];
  symptoms: any[];
  programs: any[];
};

function useConditionDashboardData(programKey: string): DashboardData {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<Omit<DashboardData, "loading">>({ health: null, guidance: null, adherence: null, reminders: [], meals: [], symptoms: [], programs: [] });

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.allSettled([
      api.get<any>("/devices/health/summary"),
      api.post<any>("/ai/personalized-guidance", { programKey }),
      api.get<any>("/tracking/reminders/adherence?days=7"),
      api.get<any[]>("/tracking/reminders"),
      api.get<any[]>("/tracking/meals"),
      api.get<any[]>(`/tracking/symptoms?programKey=${encodeURIComponent(programKey)}`),
      api.get<any[]>("/programs")
    ]).then(results => {
      if (!active) return;
      const [health, guidance, adherence, reminders, meals, symptoms, programs] = results;
      setData({
        health: health.status === "fulfilled" ? health.value : null,
        guidance: guidance.status === "fulfilled" ? guidance.value : null,
        adherence: adherence.status === "fulfilled" ? adherence.value : null,
        reminders: reminders.status === "fulfilled" ? reminders.value : [],
        meals: meals.status === "fulfilled" ? meals.value : [],
        symptoms: symptoms.status === "fulfilled" ? symptoms.value : [],
        programs: programs.status === "fulfilled" ? programs.value : []
      });
      setLoading(false);
    });
    return () => { active = false; };
  }, [programKey]);

  return { loading, ...data };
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
  return <Card>
    <Text style={styles.sectionTitle}>{title}</Text>
    {items.length ? items.map(item => <View key={item._id} style={styles.listRow}><Text style={styles.listRowTitle}>{item.title || item.supplementName}</Text><Muted>{item.actionText || `${item.dosageAmount || ""} ${item.dosageUnit || ""}`.trim() || "Daily reminder"}</Muted></View>) : <Muted>No active reminders yet. Add one from Daily Rhythm.</Muted>}
    <Pressable accessibilityRole="button" onPress={() => navigation.navigate("Tabs", { screen: "Track" })}><Text style={styles.link}>Open Daily Rhythm</Text></Pressable>
  </Card>;
}

function MealsSection({ meals }: { meals: any[] }) {
  const items = (meals || []).slice(0, 3);
  return <Card>
    <Text style={styles.sectionTitle}>Recent meals</Text>
    {items.length ? items.map(item => <View key={item._id} style={styles.listRow}><Text style={styles.listRowTitle}>{item.mealName || "Meal scan"}</Text><Muted>{item.aiAnalysis?.calories != null ? `${item.aiAnalysis.calories} kcal` : "Calories not analysed"}{item.aiAnalysis?.glucoseImpact ? ` - ${item.aiAnalysis.glucoseImpact} glucose impact` : ""}</Muted></View>) : <Muted>No meals logged yet. Analyze a meal from Food AI.</Muted>}
  </Card>;
}

function SymptomsSection({ symptoms }: { symptoms: any[] }) {
  const items = (symptoms || []).slice(0, 5);
  return <Card>
    <Text style={styles.sectionTitle}>Recent symptom check-ins</Text>
    {items.length ? items.map(item => <View key={item._id || item.date} style={styles.listRow}><Text style={styles.listRowTitle}>{item.date}</Text><Muted>Severity {item.severity ?? "--"}/10{(item.categories || []).length ? ` - ${item.categories.join(", ")}` : ""}</Muted></View>) : <Muted>No symptom check-ins logged yet.</Muted>}
  </Card>;
}

function ExploreProgramsSection({ programs, programKey, navigation }: { programs: any[]; programKey: string; navigation: any }) {
  const items = (programs || []).filter(item => item.status === "active" && item.key !== programKey).slice(0, 3);
  if (!items.length) return null;
  return <Card>
    <Text style={styles.sectionTitle}>Explore other programmes</Text>
    {items.map(item => <Pressable key={item._id} accessibilityRole="button" onPress={() => navigation.navigate("ProgramLanding", { programKey: item.key })}><View style={styles.listRow}><Text style={styles.listRowTitle}>{item.name}</Text><Muted>{item.tagline}</Muted></View></Pressable>)}
  </Card>;
}

function ProgramPlanLink({ navigation, programKey }: { navigation: any; programKey: string }) {
  return <Pressable accessibilityRole="button" onPress={() => navigation.navigate("ProgramDashboard", { programKey })}><Card><Text style={styles.sectionTitle}>Program plan & trackers</Text><Muted>Open your structured today plan, trackers, labs and milestones.</Muted></Card></Pressable>;
}

export function PCOSDashboardScreen({ navigation, route }: NavProps) {
  const programKey = String(route?.params?.programKey || "pcos");
  const data = useConditionDashboardData(programKey);
  return <Screen><SafeAreaView style={{ flex: 1 }}><ScrollView contentContainerStyle={s.content}>
    <Back navigation={navigation} title={PROGRAM_TITLES[programKey] || "PCOS Reversal"} />
    <PCOSDashboardHero {...heroPropsFrom(data, navigation, programKey)} hideCta />
    <RemindersSection title="Today's hormonal rituals" reminders={data.reminders} navigation={navigation} />
    <MealsSection meals={data.meals} />
    <ProgramPlanLink navigation={navigation} programKey={programKey} />
  </ScrollView></SafeAreaView></Screen>;
}

export function MetabolicDashboardScreen({ navigation, route }: NavProps) {
  const programKey = String(route?.params?.programKey || "metabolic");
  const data = useConditionDashboardData(programKey);
  return <Screen><SafeAreaView style={{ flex: 1 }}><ScrollView contentContainerStyle={s.content}>
    <Back navigation={navigation} title={PROGRAM_TITLES[programKey] || "Metabolic Reset"} />
    <MetabolicDashboardHero {...heroPropsFrom(data, navigation, programKey)} hideCta />
    <RemindersSection title="Today's metabolic rituals" reminders={data.reminders} navigation={navigation} />
    <MealsSection meals={data.meals} />
    <ProgramPlanLink navigation={navigation} programKey={programKey} />
  </ScrollView></SafeAreaView></Screen>;
}

export function DiabetesDashboardScreen({ navigation, route }: NavProps) {
  const programKey = String(route?.params?.programKey || "diabetes");
  const data = useConditionDashboardData(programKey);
  return <Screen><SafeAreaView style={{ flex: 1 }}><ScrollView contentContainerStyle={s.content}>
    <Back navigation={navigation} title={PROGRAM_TITLES[programKey] || "Diabetes Care"} />
    <DiabetesDashboardHero {...heroPropsFrom(data, navigation, programKey)} hideCta />
    <RemindersSection title="Medication & monitoring" reminders={data.reminders} navigation={navigation} />
    <MealsSection meals={data.meals} />
    <ProgramPlanLink navigation={navigation} programKey={programKey} />
  </ScrollView></SafeAreaView></Screen>;
}

export function AutoimmuneDashboardScreen({ navigation, route }: NavProps) {
  const programKey = String(route?.params?.programKey || "autoimmune");
  const data = useConditionDashboardData(programKey);
  return <Screen><SafeAreaView style={{ flex: 1 }}><ScrollView contentContainerStyle={s.content}>
    <Back navigation={navigation} title={PROGRAM_TITLES[programKey] || "Autoimmune Support"} />
    <AutoimmuneDashboardHero {...heroPropsFrom(data, navigation, programKey)} hideCta />
    <RemindersSection title="Recovery rituals" reminders={data.reminders} navigation={navigation} />
    <SymptomsSection symptoms={data.symptoms} />
    <ProgramPlanLink navigation={navigation} programKey={programKey} />
  </ScrollView></SafeAreaView></Screen>;
}

export function BeautyDashboardScreen({ navigation, route }: NavProps) {
  const programKey = String(route?.params?.programKey || "beauty");
  const data = useConditionDashboardData(programKey);
  return <Screen><SafeAreaView style={{ flex: 1 }}><ScrollView contentContainerStyle={s.content}>
    <Back navigation={navigation} title={PROGRAM_TITLES[programKey] || "Beauty & Skin"} />
    <BeautyDashboardHero {...heroPropsFrom(data, navigation, programKey)} hideCta />
    <RemindersSection title="Skincare & beauty rituals" reminders={data.reminders} navigation={navigation} />
    <MealsSection meals={data.meals} />
    <ProgramPlanLink navigation={navigation} programKey={programKey} />
  </ScrollView></SafeAreaView></Screen>;
}

export function WellnessDashboardScreen({ navigation, route }: NavProps) {
  const programKey = String(route?.params?.programKey || "wellness");
  const data = useConditionDashboardData(programKey);
  return <Screen><SafeAreaView style={{ flex: 1 }}><ScrollView contentContainerStyle={s.content}>
    <Back navigation={navigation} title={PROGRAM_TITLES[programKey] || "Everyday Wellness"} />
    <WellnessDashboardHero {...heroPropsFrom(data, navigation, programKey)} hideCta />
    <RemindersSection title="Daily rituals" reminders={data.reminders} navigation={navigation} />
    <ExploreProgramsSection programs={data.programs} programKey={programKey} navigation={navigation} />
    <ProgramPlanLink navigation={navigation} programKey={programKey} />
  </ScrollView></SafeAreaView></Screen>;
}

const SCREEN_BY_PROGRAM: Record<string, React.ComponentType<NavProps>> = {
  pcos: PCOSDashboardScreen,
  metabolic: MetabolicDashboardScreen,
  metabolic_reset: MetabolicDashboardScreen,
  diabetes: DiabetesDashboardScreen,
  autoimmune: AutoimmuneDashboardScreen,
  beauty: BeautyDashboardScreen,
  wellness: WellnessDashboardScreen
};

export function ConditionDashboardScreen({ navigation, route }: NavProps) {
  const programKey = String(route?.params?.programKey || "wellness");
  const DashboardScreenComponent = SCREEN_BY_PROGRAM[programKey] || WellnessDashboardScreen;
  return <DashboardScreenComponent navigation={navigation} route={route} />;
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 14 },
  eyebrowRow: { flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 4 },
  eyebrow: { fontSize: 11, fontWeight: "900", letterSpacing: 0.6 },
  title: { color: colors.text, fontSize: 21, fontWeight: "900", marginBottom: 4 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  tip: { backgroundColor: "rgba(255,255,255,0.55)" },
  cta: { minHeight: 46, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  ctaText: { color: "white", fontWeight: "800", fontSize: 14 },
  sectionTitle: { color: colors.text, fontSize: 16, fontWeight: "800", marginBottom: 8 },
  listRow: { paddingVertical: 8, borderTopWidth: 1, borderTopColor: colors.divider },
  listRowTitle: { color: colors.text, fontSize: 14, fontWeight: "700", marginBottom: 2 },
  link: { color: colors.primary, fontWeight: "800", marginTop: 10 }
});

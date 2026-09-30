import React, { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, RefreshControl, SafeAreaView, ScrollView, StyleSheet, View } from "react-native";
import { Text } from "../components/Typography";
import { Brain, Droplets, Flame, Footprints, Pill, RefreshCw } from "lucide-react-native";
import { api } from "../api";
import { demoProgress } from "../demoData";
import { Badge, Card, GlassCard, Muted, Screen } from "../components";
import { BarRow } from "../components/dataViz";
import { ProgressAvatar, ProgressMood } from "../components/ProgressAvatar";
import { CaricatureCard, CaricatureState } from "../components/CaricatureCard";
import { colors, radius, spacing } from "../theme";
import { Back, NavProps, styles as s } from "./converted/screenShared";

const DEMO_MODE = process.env.EXPO_PUBLIC_DEMO_MODE === "true";

type Pillar = { key: string; label: string; tracked: boolean; met: boolean; scheduled: number; completed: number; pct: number; detail: string };
type StreakDay = { date: string; state: "full" | "part" | "miss" | "empty"; met: number; missed: number; tracked: number };
type Progress = {
  date: string;
  score: number | null;
  band: string;
  subScores: { metabolic: number; lifestyle: number; sleepStress: number; nutrition: number } | null;
  mood: ProgressMood;
  coach: { icon: string; text: string };
  pillars: Pillar[];
  metToday: number;
  trackedToday: number;
  streak: { current: number; breaksAt: number; days: StreakDay[] };
};

const PILLAR_ICON: Record<string, React.ComponentType<{ color?: string; size?: number }>> = {
  hydration: Droplets, activity: Footprints, medicine: Pill, mindset: Brain
};
// Hydration needs a blue the palette does not carry; the rest come straight from the tokens.
const PILLAR_TONE: Record<string, string> = {
  hydration: "#3E9CC0", activity: colors.green, medicine: colors.primary, mindset: colors.gold
};
const MOOD_COPY: Record<ProgressMood, { status: string; tone: string }> = {
  thriving: { status: "On track", tone: colors.green },
  good: { status: "Good progress", tone: colors.green },
  steady: { status: "In progress", tone: colors.gold },
  slipping: { status: "Start small", tone: colors.primary },
  resting: { status: "No data yet", tone: colors.muted }
};
const SUB_SCORE_LABEL: Record<string, string> = {
  metabolic: "Metabolic score", lifestyle: "Lifestyle score", sleepStress: "Sleep & HRV score", nutrition: "Nutrition score"
};
const SUB_SCORE_TONE: Record<string, string> = {
  metabolic: colors.primary, lifestyle: colors.green, sleepStress: "#3E9CC0", nutrition: colors.gold
};

const dayLabel = (date: string) => {
  const parsed = new Date(`${date}T12:00:00.000Z`);
  return parsed.toLocaleDateString(undefined, { day: "numeric", month: "short" });
};

/**
 * The expanded progress page, opened from the adherence bar on the condition dashboard.
 *
 * Shows both tiers the member is scored on: the four pillars they act on today, and the four
 * dimensions the health score is built from. Mood, coaching copy and the streak all come from
 * the server so this page and any notification tell the same story.
 */
export function ProgressScreen({ navigation }: NavProps) {
  const [data, setData] = useState<Progress | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [caricature, setCaricature] = useState<CaricatureState | null>(null);

  const load = useCallback(async (fresh = false) => {
    setError("");
    try {
      const get = fresh ? api.getFresh : api.get;
      setData(await get<Progress>("/tracking/progress?days=7"));
      // The avatar is a nicety: a failure here must never take down the progress page.
      get<CaricatureState>("/users/me/caricature").then(setCaricature).catch(() => undefined);
    } catch (e) {
      if (DEMO_MODE) { setData(demoProgress as Progress); return; }
      setError((e as Error).message || "We could not load your progress.");
    }
  }, []);

  useEffect(() => { load().finally(() => setLoading(false)); }, [load]);
  const refresh = async () => { setRefreshing(true); try { await load(true); } finally { setRefreshing(false); } };

  if (loading) {
    return <Screen><SafeAreaView style={st.center}>
      <ActivityIndicator color={colors.primary} size="large" />
      <Text selectable style={s.cardTitle}>Working out your day</Text>
      <Muted>Bringing together your routines, device data and health score.</Muted>
    </SafeAreaView></Screen>;
  }

  const mood = data?.mood || "resting";
  const status = MOOD_COPY[mood];
  const openPillars = (data?.pillars || []).filter(pillar => pillar.tracked && !pillar.met);

  return <Screen><SafeAreaView style={{ flex: 1 }}>
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={s.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.primary} />}
    >
      <Back navigation={navigation} title="Your progress" />

      {error ? <Card><Text selectable style={s.cardTitle}>Progress unavailable</Text><Muted>{error}</Muted></Card> : null}

      {data ? <>
        <GlassCard contentStyle={{ gap: 12 }}>
          <View style={st.heroTop}>
            <View style={{ flex: 1 }}>
              <Text selectable style={st.eyebrow}>WELLNESS SCORE</Text>
              <Text selectable style={st.score}>
                {data.score == null ? "--" : data.score}
                <Text style={st.scoreOutOf}> / 100</Text>
              </Text>
              <Muted>Based on connected health data. Educational estimate, not a diagnosis.</Muted>
            </View>
            <Badge label={status.status.toUpperCase()} tone={mood === "slipping" ? "rose" : mood === "steady" ? "amber" : mood === "resting" ? "plain" : "green"} />
          </View>

          <View style={st.avatarRow}>
            <View style={st.avatarSide}>
              {data.pillars.slice(0, 2).map(pillar => <PillarFlag key={pillar.key} pillar={pillar} align="left" />)}
            </View>
            <ProgressAvatar mood={mood} size={126} imageUrl={caricature?.urls?.[mood]} />
            <View style={st.avatarSide}>
              {data.pillars.slice(2).map(pillar => <PillarFlag key={pillar.key} pillar={pillar} align="right" />)}
            </View>
          </View>

          <View style={st.coach}>
            <Text selectable style={st.coachText}>{data.coach?.text}</Text>
          </View>

          <Muted>{data.trackedToday === 0
            ? "No routines scheduled today, so nothing counts against your streak."
            : `${data.metToday} of ${data.trackedToday} pillars done today.`}</Muted>
        </GlassCard>

        <CaricatureCard state={caricature} onChange={setCaricature} />

        <Text selectable style={st.sectionTitle}>Today&apos;s pillars</Text>
        <Muted>Stress & sleep routines are reminders you scheduled, such as a wind-down or stress break. They are separate from the Sleep & HRV score below.</Muted>
        <View style={st.pillarGrid}>
          {data.pillars.map(pillar => {
            const Icon = PILLAR_ICON[pillar.key] || Droplets;
            const tone = PILLAR_TONE[pillar.key] || colors.primary;
            return <Card key={pillar.key} style={st.pillarCard} contentStyle={{ gap: 8 }}>
              <View style={st.pillarHead}>
                <View style={[st.pillarIcon, { backgroundColor: `${tone}1F` }]}><Icon color={tone} size={16} /></View>
                <Text selectable style={st.pillarName}>{pillar.label}</Text>
              </View>
              <Text selectable style={[st.pillarValue, { color: pillar.tracked ? tone : colors.faint }]}>
                {pillar.tracked ? `${pillar.pct}%` : "--"}
              </Text>
              <Text selectable style={st.pillarDetail}>{pillar.detail}</Text>
              <View style={st.track}><View style={[st.trackFill, { width: `${pillar.pct}%`, backgroundColor: tone }]} /></View>
            </Card>;
          })}
        </View>

        <Card contentStyle={{ gap: 12 }}>
          <View style={st.cardHead}>
            <Text selectable style={s.cardTitle}>Streak</Text>
            <View style={st.streakBadge}>
              <Flame color={colors.gold} size={14} />
              <Text selectable style={st.streakBadgeText}>{data.streak.current} day{data.streak.current === 1 ? "" : "s"}</Text>
            </View>
          </View>
          <View style={st.days}>
            {data.streak.days.map((day, index) => {
              const isToday = index === data.streak.days.length - 1;
              const filled = day.state === "full" || day.state === "part";
              return <View key={day.date} style={st.day}>
                <View style={[
                  st.flame,
                  filled && st.flameOn,
                  day.state === "part" && st.flamePart,
                  isToday && st.flameToday
                ]}>
                  <Flame
                    color={filled ? colors.gold : colors.faint}
                    size={17}
                  />
                </View>
                <Text selectable style={[st.dayLabel, isToday && st.dayLabelToday]}>{dayLabel(day.date)}</Text>
              </View>;
            })}
          </View>
          <Muted>Your streak keeps going unless {data.streak.breaksAt} pillars are missed in a day. Days with nothing scheduled never count against you.</Muted>
        </Card>

        {data.subScores ? <Card contentStyle={{ gap: 10 }}>
          <Text selectable style={s.cardTitle}>What your score is built from</Text>
          <Muted>These four come from your connected health data, not from today&apos;s check-ins.</Muted>
          {(Object.keys(SUB_SCORE_LABEL) as Array<keyof typeof SUB_SCORE_LABEL>).map(key => (
            <BarRow
              key={key}
              label={SUB_SCORE_LABEL[key]}
              pct={Number((data.subScores as any)[key]) || 0}
              tone={SUB_SCORE_TONE[key]}
              valueLabel={`${Math.round(Number((data.subScores as any)[key]) || 0)}/100`}
            />
          ))}
        </Card> : <Card><Text selectable style={s.cardTitle}>Score breakdown unavailable</Text><Muted>Connect Apple Health or Health Connect to see the four dimensions behind your score.</Muted></Card>}

        {openPillars.length ? <Card contentStyle={{ gap: 6 }}>
          <View style={st.cardHead}>
            <RefreshCw color={colors.primary} size={16} />
            <Text selectable style={s.cardTitle}>Still open today</Text>
          </View>
          {openPillars.map(pillar => <Muted key={pillar.key}>{pillar.label} — {pillar.detail}</Muted>)}
        </Card> : null}

        <Text selectable style={st.disclaimer}>
          Progress reflects what you logged and what your connected devices reported. Educational guidance only, not a diagnosis.
        </Text>
      </> : null}
    </ScrollView>
  </SafeAreaView></Screen>;
}

function PillarFlag({ pillar, align }: { pillar: Pillar; align: "left" | "right" }) {
  const tone = PILLAR_TONE[pillar.key] || colors.primary;
  const on = pillar.met;
  return <View style={[st.flag, align === "right" && st.flagRight]}>
    <View style={[st.flagDot, { backgroundColor: on ? tone : colors.wash, borderColor: on ? tone : colors.border }]} />
    <Text
      selectable
      numberOfLines={2}
      style={[st.flagText, { color: on ? colors.text : colors.faint }, align === "right" && st.flagTextRight]}
    >
      {pillar.label}
    </Text>
  </View>;
}

const st = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center", padding: spacing.lg, gap: 6 },
  heroTop: { flexDirection: "row", alignItems: "flex-start", gap: 10 },
  eyebrow: { color: colors.faint, fontSize: 10, fontWeight: "900", letterSpacing: 0.8 },
  score: { color: colors.text, fontSize: 38, fontWeight: "900", marginTop: 2 },
  scoreOutOf: { color: colors.faint, fontSize: 16, fontWeight: "700" },
  avatarRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 4 },
  avatarSide: { flex: 1, gap: 16 },
  flag: { flexDirection: "row", alignItems: "center", gap: 7 },
  flagRight: { flexDirection: "row-reverse" },
  flagDot: { width: 12, height: 12, borderRadius: 6, borderWidth: 1.5 },
  flagText: { flex: 1, fontSize: 11, fontWeight: "800" },
  flagTextRight: { textAlign: "right" },
  coach: { backgroundColor: colors.wash, borderRadius: radius.sm, paddingHorizontal: 12, paddingVertical: 10 },
  coachText: { color: colors.text, fontSize: 13.5, fontWeight: "700" },
  sectionTitle: { color: colors.text, fontSize: 19, fontWeight: "800", marginTop: 4 },
  pillarGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  pillarCard: { flexGrow: 1, flexBasis: "44%" },
  pillarHead: { flexDirection: "row", alignItems: "center", gap: 8 },
  pillarIcon: { width: 28, height: 28, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  pillarName: { color: colors.muted, fontSize: 12, fontWeight: "800" },
  pillarValue: { fontSize: 22, fontWeight: "900" },
  pillarDetail: { color: colors.muted, fontSize: 11, minHeight: 28 },
  track: { height: 6, borderRadius: 3, backgroundColor: colors.divider, overflow: "hidden" },
  trackFill: { height: 6, borderRadius: 3 },
  cardHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 },
  streakBadge: {
    flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 10, paddingVertical: 5,
    borderRadius: 999, backgroundColor: `${colors.gold}1F`, borderWidth: 1, borderColor: `${colors.gold}66`
  },
  streakBadgeText: { color: colors.text, fontSize: 12, fontWeight: "800" },
  days: { flexDirection: "row", gap: 5 },
  day: { flex: 1, alignItems: "center", gap: 5 },
  flame: {
    width: "100%", aspectRatio: 1, maxHeight: 40, borderRadius: radius.sm,
    alignItems: "center", justifyContent: "center",
    backgroundColor: colors.wash, borderWidth: 1.5, borderColor: "transparent"
  },
  flameOn: { backgroundColor: `${colors.gold}26`, borderColor: `${colors.gold}80` },
  flamePart: { backgroundColor: `${colors.gold}14` },
  flameToday: { borderColor: colors.primary },
  dayLabel: { color: colors.faint, fontSize: 9, fontWeight: "700" },
  dayLabelToday: { color: colors.primary, fontWeight: "900" },
  disclaimer: { color: colors.faint, fontSize: 11, lineHeight: 15, marginTop: 4 }
});

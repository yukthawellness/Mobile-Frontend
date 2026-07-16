import React, { useEffect, useState } from "react";
import { Alert, FlatList, Pressable, RefreshControl, SafeAreaView, ScrollView, StyleSheet, Text, View } from "react-native";
import { Activity, Camera, ClipboardList, FileText, Heart, Moon, Search, ShoppingBag, Sparkles, Stethoscope, Watch, Zap } from "lucide-react-native";
import { api } from "../api";
import { useAuth } from "../auth";
import { Button, Card, GlassCard, Muted, Screen, Title } from "../components";
import { demoProducts, demoReminders } from "../demoData";
import { localInsight } from "../healthLogic";
import { syncHealthData } from "../healthSync";
import { colors, spacing } from "../theme";

const DEMO_MODE = process.env.EXPO_PUBLIC_DEMO_MODE === "true";

export function HomeScreen({ navigation }: any) {
  const { user } = useAuth();
  const [refreshing, setRefreshing] = useState(false);
  const [insight, setInsight] = useState(localInsight("pcos"));
  const [health, setHealth] = useState<any>(null);
  const [guidance, setGuidance] = useState<any>(null);
  const [subscription, setSubscription] = useState<any>(null);
  const [aiCapabilities, setAiCapabilities] = useState<any>(null);
  const [recommendedPrograms, setRecommendedPrograms] = useState<any[]>([]);
  const [recommendedProducts, setRecommendedProducts] = useState<any[]>([]);
  const [dashboardAdherence, setDashboardAdherence] = useState<any>(null);
  const [nextAppointment, setNextAppointment] = useState<any>(null);
  const loadHealth = () => api.get<any>("/devices/health/summary").then(setHealth).catch(() => undefined);
  const loadGuidance = () => api.post<any>("/ai/personalized-guidance", { programKey: "pcos" }).then(setGuidance).catch(() => undefined);
  const loadInsight = () => api.get<any>("/ai/insight?programKey=pcos").then(setInsight).catch(() => setInsight(localInsight("pcos")));
  useEffect(() => {
    api.get<any[]>("/subscriptions").then(rows => {
      const active = rows.find(row => row.status === "active" && (!row.currentPeriodEnd || new Date(row.currentPeriodEnd) > new Date())) || null;
      setSubscription(active);
      if (active) void loadGuidance();
    }).catch(() => undefined);
    api.get<any>("/ai/capabilities").then(setAiCapabilities).catch(() => undefined);
    void loadInsight();
    api.get<any[]>("/programs").then(rows => setRecommendedPrograms(rows.filter(row => row.status === "active").slice(0, 2))).catch(() => undefined);
    api.get<any[]>("/store/products").then(rows => setRecommendedProducts(rows.slice(0, 2))).catch(() => undefined);
    api.get<any>("/tracking/reminders/adherence").then(setDashboardAdherence).catch(() => undefined);
    api.get<any[]>("/telehealth/appointments").then(rows => setNextAppointment(rows.find(row => ["booked", "confirmed"].includes(row.status)) || null)).catch(() => undefined);
    void loadHealth();
  }, []);
  const refresh = async () => { setRefreshing(true); try { await syncHealthData(); await Promise.all([loadHealth(), loadInsight(), ...(subscription ? [loadGuidance()] : [])]); } finally { setRefreshing(false); } };
  const metrics = health?.metrics || {};
  const status = health?.analysis?.status || "waiting";
  const score = status === "urgent" ? 35 : status === "attention" ? 60 : status === "stable" ? 85 : 74;
  const stats = [
    { icon: Activity, label: "Active energy", value: metrics.activeEnergyKcal == null ? "--" : String(Math.round(metrics.activeEnergyKcal)), sub: "kcal" },
    { icon: Heart, label: "Heart Rate", value: metrics.restingHeartRateBpm == null ? "--" : String(Math.round(metrics.restingHeartRateBpm)), sub: "bpm resting" },
    { icon: Moon, label: "Sleep", value: metrics.sleepHours == null ? "--" : Number(metrics.sleepHours).toFixed(1), sub: "hrs" },
    { icon: Zap, label: "Steps", value: metrics.steps == null ? "--" : Number(metrics.steps).toLocaleString(), sub: health?.capturedAt ? `Synced ${new Date(health.capturedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}` : "Connect a device" }
  ];
  const utility = (type: string) => navigation.navigate("Utility", { type });
  const programKey = subscription?.programKey || "wellness";
  const programNames: Record<string, string> = { pcos: "PCOS Reversal", metabolic: "Metabolic Reset", metabolic_reset: "Metabolic Reset", diabetes: "Diabetes Care", beauty: "Beauty From Within", autoimmune: "Autoimmune Support", wellness: "Everyday Wellness" };
  return <Screen><SafeAreaView style={{ flex: 1 }}><ScrollView
    contentContainerStyle={s.content}
    refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor="white" />}
  >
    <Muted>Hello,</Muted><Title>{user?.profile?.name || "Your Dashboard"}</Title>
    <Text style={s.date}>{new Date().toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" })}</Text>
    <GlassCard contentStyle={s.row}><View style={s.healthCopy}><Muted>CONNECTED HEALTH STATUS</Muted><Text style={s.score}>{score} / 100</Text><Text style={s.good}>{status === "waiting" ? "Connect Apple Health or Health Connect" : status === "stable" ? "No threshold alerts in the latest sync" : "Review your latest health notification"}</Text></View><View style={s.ring}><Text style={s.ringText}>{score}</Text></View></GlassCard>
    <View style={s.grid}>{stats.map(({ icon: Icon, ...x }) => <Card key={x.label} style={s.stat}><Icon size={16} color={colors.rose} /><Muted>{x.label}</Muted><Text style={s.statValue}>{x.value}</Text><Text style={s.date}>{x.sub}</Text></Card>)}</View>
    <GlassCard><View style={s.iconTitle}><Sparkles color={colors.gold} size={18} /><Text style={s.cardTitle}>Tip of the day</Text></View><Muted>{insight.nextActions?.[0] || insight.recommendation}</Muted></GlassCard>
    <Card><Text style={s.cardTitle}>{aiCapabilities?.active ? "Smart AI features active" : "Unlock smart AI analytics"}</Text><Muted>{aiCapabilities?.active ? "Assessment reports, meal analysis, lifestyle advice, dashboard intelligence and periodic vital insights are enabled." : "Activate a subscription to enable OpenAI-powered personalized features."}</Muted></Card>
    <Pressable onPress={() => navigation.navigate("ProgramDashboard", { programKey })}><Card><Text style={s.cardTitle}>{programNames[programKey] || "Your Wellness Program"}</Text><Muted>{subscription ? `${subscription.planLabel} - ${subscription.status}` : "Complete an assessment and choose a plan to personalize your journey."}</Muted><View style={s.progress}><View style={[s.progressFill, { width: subscription ? "12%" : "4%" }]} /></View><Text style={s.date}>{subscription?.currentPeriodEnd ? `Current period ends ${new Date(subscription.currentPeriodEnd).toLocaleDateString()}` : "Start your personalized plan"}</Text></Card></Pressable>
    <Pressable onPress={() => navigation.navigate("AIAssistant", { programKey: "pcos" })}><GlassCard><View style={s.iconTitle}><Sparkles color={colors.gold} /><Text style={s.cardTitle}>AI health insight</Text></View><Muted>{insight.recommendation}</Muted></GlassCard></Pressable>
    {guidance ? <GlassCard><View style={s.iconTitle}><ClipboardList color={colors.primary} /><Text style={s.cardTitle}>Today&apos;s personalized plan</Text></View><Muted>{guidance.summary}</Muted><Text style={s.guidanceTitle}>Meal idea</Text><Muted>{guidance.mealPlan?.breakfast?.[0] || "Open your plan for meal guidance."}</Muted><Text style={s.guidanceTitle}>Activity</Text><Muted>{guidance.activityPlan?.[0] ? `${guidance.activityPlan[0].title} · ${guidance.activityPlan[0].durationMinutes} min · ${guidance.activityPlan[0].intensity}` : "Activity guidance will appear after health sync."}</Muted><Text style={s.disclaimer}>{guidance.disclaimer}</Text></GlassCard> : null}
    {subscription ? <Card><Text style={s.cardTitle}>Subscriber activity</Text><Muted>Reminder adherence: {dashboardAdherence?.adherencePct ?? 0}%</Muted><Muted>{nextAppointment ? `Next consult: ${new Date(nextAppointment.scheduledAt).toLocaleString()}` : "No upcoming consultation"}</Muted><Muted>Reports, assessments and daily tracking are available below.</Muted></Card> : null}
    {!subscription && recommendedPrograms.length ? <View><Text style={s.cardTitle}>Recommended programs</Text>{recommendedPrograms.map(item => <Pressable key={item._id} onPress={() => navigation.navigate("ProgramLanding", { programKey: item.key })}><Card><Text style={s.cardTitle}>{item.name}</Text><Muted>{item.tagline}</Muted></Card></Pressable>)}</View> : null}
    {recommendedProducts.length ? <View><Text style={s.cardTitle}>Recommended from the store</Text>{recommendedProducts.map(item => <Pressable key={item._id} onPress={() => navigation.navigate("ProductDetail", { item })}><Card><Text style={s.cardTitle}>{item.name}</Text><Muted>{item.description}</Muted><Text style={s.price}>Rs {item.priceInInr}</Text></Card></Pressable>)}</View> : null}
    <View style={s.quickGrid}>
      <Quick icon={ClipboardList} label="Tests" onPress={() => navigation.navigate("Tests")} />
      <Quick icon={Stethoscope} label="Experts" onPress={() => navigation.navigate("Experts")} />
      <Quick icon={FileText} label="Reports" onPress={() => utility("reports")} />
      <Quick icon={Watch} label="Devices" onPress={() => utility("devices")} />
      <Quick icon={Camera} label="Food AI" onPress={() => utility("camera")} />
      <Quick icon={Search} label="Search" onPress={() => utility("search")} />
    </View>
  </ScrollView></SafeAreaView></Screen>;
}

export function StoreScreen({ navigation }: any) {
  const [items, setItems] = useState<any[]>([]);
  useEffect(() => { api.get<any[]>("/store/products").then(setItems).catch(() => setItems(DEMO_MODE ? demoProducts : [])); }, []);
  const add = async (item: any) => { try { await api.post("/store/cart/items", { productId: item._id, qty: 1 }); navigation.navigate("Cart"); } catch (error) { Alert.alert("Could not add to cart", (error as Error).message); } };
  return <Screen><SafeAreaView style={{ flex: 1 }}><View style={[s.header, s.row]}><View style={{ flex: 1 }}><Title>Wellness Store</Title><Muted>Products selected for your health journey</Muted></View><Pressable accessibilityRole="button" accessibilityLabel="Open cart" hitSlop={12} onPress={() => navigation.navigate("Cart")}><ShoppingBag color={colors.rose} /></Pressable></View><FlatList data={items} keyExtractor={x => x._id} contentContainerStyle={s.list} ListEmptyComponent={<Card><ShoppingBag color={colors.rose} /><Text style={s.cardTitle}>Catalog unavailable</Text><Muted>Check backend connectivity or seed the product catalog.</Muted></Card>} renderItem={({ item }) => <Pressable onPress={() => navigation.navigate("ProductDetail", { item })}><Card><Text style={s.cardTitle}>{item.name}</Text><Muted>{item.description}</Muted><Text style={s.price}>Rs {item.priceInInr}</Text><Pressable onPress={() => add(item)}><Text style={s.add}>Add to cart</Text></Pressable></Card></Pressable>} /></SafeAreaView></Screen>;
}

export function TrackScreen({ navigation }: any) {
  const [reminders, setReminders] = useState<any[]>([]);
  const [adherence, setAdherence] = useState<any>(null);
  const [today, setToday] = useState<Record<string, string>>({});
  const load = async () => { try { const [rows, summary] = await Promise.all([api.get<any[]>("/tracking/reminders"), api.get<any>("/tracking/reminders/adherence")]); setReminders(rows); setAdherence(summary); const date = new Date().toISOString().slice(0, 10); setToday(Object.fromEntries((summary.checkIns || []).filter((x: any) => x.date === date).map((x: any) => [x.reminderId, x.status]))); } catch { setReminders(DEMO_MODE ? demoReminders : []); } };
  useEffect(() => { const unsubscribe = navigation.addListener("focus", () => void load()); return unsubscribe; }, [navigation]);
  const checkIn = async (id: string, status: "taken" | "skipped") => { try { await api.post(`/tracking/reminders/${id}/check-in`, { status }); await load(); } catch (error) { Alert.alert("Could not update reminder", (error as Error).message); } };
  return <Screen><SafeAreaView style={{ flex: 1 }}><View style={[s.header, s.row]}><View style={{ flex: 1 }}><Title>Track</Title><Muted>Symptoms, meals and daily medication</Muted></View><Pressable hitSlop={12} onPress={() => navigation.getParent()?.navigate("AddReminder")}><Text style={s.add}>+ Add</Text></Pressable></View>{adherence ? <View style={{ paddingHorizontal: spacing.lg }}><GlassCard><View style={s.iconTitle}><Activity color={colors.green} /><Text style={s.cardTitle}>{adherence.adherencePct}% adherence</Text></View><Muted>{adherence.taken} taken - {adherence.skipped} skipped in {adherence.days} days</Muted></GlassCard></View> : null}<View style={s.quickGridPadded}><Quick icon={ClipboardList} label="Symptoms" onPress={() => navigation.getParent()?.navigate("Utility", { type: "symptoms" })} /><Quick icon={Camera} label="Food AI" onPress={() => navigation.getParent()?.navigate("Utility", { type: "camera" })} /></View><FlatList data={reminders} keyExtractor={x => x._id} contentContainerStyle={s.list} ListEmptyComponent={<Card><Text style={s.cardTitle}>No reminders yet</Text><Muted>Add supplements and medication to build a consistent routine.</Muted></Card>} renderItem={({ item }) => <Card><Text style={s.cardTitle}>{item.supplementName}</Text><Muted>{item.dosageAmount} {item.dosageUnit} - {item.timesOfDay?.join(", ")} - {item.alertsEnabled === false ? "alerts off" : "alerts on"}</Muted><View style={s.row}><Pressable onPress={() => checkIn(item._id, "taken")}><Text style={s.add}>{today[item._id] === "taken" ? "Taken today" : "Mark Taken"}</Text></Pressable><Pressable onPress={() => checkIn(item._id, "skipped")}><Text style={s.add}>{today[item._id] === "skipped" ? "Skipped today" : "Skip"}</Text></Pressable><Pressable onPress={() => navigation.getParent()?.navigate("Utility", { type: "reminder-edit", reminder: item })}><Text style={s.add}>Manage</Text></Pressable></View></Card>} /></SafeAreaView></Screen>;
}

export function ProfileScreen() {
  const { user, logout } = useAuth();
  return <Screen><SafeAreaView style={{ flex: 1 }}><ScrollView contentContainerStyle={s.content}><Title>{user?.profile?.name || "Yuktha Member"}</Title><Muted>{user?.email}</Muted><Card><Text style={s.cardTitle}>Health profile</Text><Muted>Personal details, goals, conditions and emergency contact</Muted></Card><Card><Text style={s.cardTitle}>Privacy & data</Text><Muted>Consent settings, export and account controls</Muted></Card><Button title="Log Out" onPress={logout} /></ScrollView></SafeAreaView></Screen>;
}

function Quick({ label, onPress, icon: Icon }: { label: string; onPress: () => void; icon: React.ComponentType<{ color?: string; size?: number }> }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={({ pressed }) => [s.quick, pressed && { opacity: .72 }]}><Icon color={colors.primary} size={21} /><Text style={s.quickText}>{label}</Text></Pressable>;
}

const s = StyleSheet.create({
  content: { padding: spacing.lg, gap: 14, paddingBottom: 110 },
  header: { padding: spacing.lg, gap: 6 },
  list: { padding: spacing.lg, gap: 12, paddingBottom: 110 },
  date: { color: colors.faint, fontSize: 12 },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 },
  healthCopy: { flex: 1, paddingRight: 4 },
  score: { color: colors.text, fontWeight: "800", fontSize: 28, marginVertical: 6 },
  good: { color: colors.green, fontSize: 12 },
  ring: { width: 78, height: 78, borderRadius: 39, borderWidth: 8, borderColor: colors.primary, alignItems: "center", justifyContent: "center" },
  ringText: { color: colors.text, fontSize: 23, fontWeight: "800" },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  stat: { width: "48%" },
  statValue: { color: colors.text, fontSize: 23, fontWeight: "800", marginTop: 6 },
  cardTitle: { color: colors.text, fontSize: 17, fontWeight: "700", marginBottom: 6 },
  progress: { height: 6, backgroundColor: colors.divider, borderRadius: 4, marginVertical: 14 },
  progressFill: { height: 6, width: "38%", backgroundColor: colors.primary, borderRadius: 4 },
  price: { color: colors.primary, fontSize: 18, fontWeight: "800", marginTop: 10 },
  add: { color: colors.primary, fontWeight: "900", marginTop: 8 },
  quickGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  quickGridPadded: { flexDirection: "row", flexWrap: "wrap", gap: 10, paddingHorizontal: spacing.lg },
  quick: { width: "48%", minHeight: 70, padding: 14, gap: 8, borderRadius: 18, borderWidth: 1, borderColor: "rgba(255,255,255,.94)", backgroundColor: "rgba(255,255,255,.58)", alignItems: "center", justifyContent: "center" },
  quickText: { color: colors.text, fontWeight: "800", textAlign: "center" }
  ,iconTitle: { flexDirection: "row", alignItems: "center", gap: 9, marginBottom: 4 }
  ,guidanceTitle: { color: colors.primary, fontWeight: "800", marginTop: 10, marginBottom: 3 }
  ,disclaimer: { color: colors.faint, fontSize: 10, lineHeight: 14, marginTop: 12 }
});

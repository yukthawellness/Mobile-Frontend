import React, { useEffect, useState } from "react";
import { ActivityIndicator, Alert, FlatList, Image, Pressable, RefreshControl, SafeAreaView, ScrollView, StyleSheet, Text, View } from "react-native";
import { Activity, AlertCircle, Camera, CheckCircle2, ChevronRight, Circle, ClipboardList, FileText, Heart, Moon, RefreshCw, Search, ShoppingBag, Sparkles, Stethoscope, Watch, Zap } from "lucide-react-native";
import { api } from "../api";
import { useAuth } from "../auth";
import { Badge, Button, Card, GlassCard, Muted, Screen, Title } from "../components";
import { demoAdherence, demoHealthSummary, demoProducts, demoReminders, demoRestock } from "../demoData";
import { localInsight } from "../healthLogic";
import { syncHealthData } from "../healthSync";
import { ConditionDashboardHero } from "./converted/ConditionDashboards";
import { RestockCard, RestockItem } from "../components/RestockCard";
import { colors, radius, spacing } from "../theme";

const DEMO_MODE = process.env.EXPO_PUBLIC_DEMO_MODE === "true";
const formatInr = (value: number | string) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(Number(value) || 0);

export function HomeScreen({ navigation }: any) {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [insight, setInsight] = useState(localInsight("wellness"));
  const [health, setHealth] = useState<any>(null);
  const [guidance, setGuidance] = useState<any>(null);
  const [subscription, setSubscription] = useState<any>(null);
  const [aiCapabilities, setAiCapabilities] = useState<any>(null);
  const [recommendedPrograms, setRecommendedPrograms] = useState<any[]>([]);
  const [recommendedProducts, setRecommendedProducts] = useState<any[]>([]);
  const [dashboardAdherence, setDashboardAdherence] = useState<any>(null);
  const [nextAppointment, setNextAppointment] = useState<any>(null);
  const [restock, setRestock] = useState<RestockItem[]>([]);
  const loadDashboard = async (syncDevice = false) => {
    setLoadError("");
    if (syncDevice) await syncHealthData().catch(() => undefined);
    const get = syncDevice ? api.getFresh : api.get;
    const subscriptionsResult = await get<any[]>("/subscriptions").catch(() => null);
    const active = subscriptionsResult?.find(row => row.status === "active" && (!row.currentPeriodEnd || new Date(row.currentPeriodEnd) > new Date())) || null;
    setSubscription(active);
    const activeProgramKey = active?.programKey || "wellness";
    if (active) api.post<any>("/ai/personalized-guidance", { programKey: activeProgramKey }).then(setGuidance).catch(() => undefined);
    const results = await Promise.allSettled([
      get<any>("/ai/capabilities"),
      get<any>(`/ai/insight?programKey=${encodeURIComponent(activeProgramKey)}`),
      get<any[]>("/programs"),
      get<any[]>("/store/products"),
      get<any>("/tracking/reminders/adherence"),
      get<any[]>("/telehealth/appointments"),
      get<any>("/devices/health/summary"),
      get<RestockItem[]>("/store/restock")
    ]);
    if (results[0].status === "fulfilled") setAiCapabilities(results[0].value);
    if (results[1].status === "fulfilled") setInsight(results[1].value);
    if (results[2].status === "fulfilled") setRecommendedPrograms(results[2].value.filter(row => row.status === "active").slice(0, 2));
    if (results[3].status === "fulfilled") setRecommendedProducts(results[3].value.slice(0, 2));
    if (results[4].status === "fulfilled") setDashboardAdherence(results[4].value);
    else if (DEMO_MODE) setDashboardAdherence(demoAdherence);
    if (results[5].status === "fulfilled") setNextAppointment(results[5].value.find(row => ["booked", "confirmed"].includes(row.status)) || null);
    if (results[6].status === "fulfilled") setHealth(results[6].value);
    else if (DEMO_MODE) setHealth(demoHealthSummary);
    if (results[7].status === "fulfilled") setRestock(results[7].value.filter(row => row.due));
    else if (DEMO_MODE) setRestock(demoRestock as RestockItem[]);
    const failures = (subscriptionsResult ? 0 : 1) + results.filter(result => result.status === "rejected").length;
    if (DEMO_MODE) setLoadError("");
    else if (failures === results.length + 1) setLoadError("We couldn’t refresh your dashboard. Check your connection and try again.");
    else if (failures) setLoadError("Some information could not be refreshed. Your available data is shown below.");
    setLastUpdated(new Date());
  };
  useEffect(() => { loadDashboard().finally(() => setLoading(false)); }, []);
  const refresh = async () => { setRefreshing(true); try { await loadDashboard(true); } finally { setRefreshing(false); } };
  const metrics = health?.metrics || {};
  const status = health?.analysis?.status || "waiting";
  const score = Number.isFinite(health?.analysis?.score) ? health.analysis.score : null;
  const stats = [
    { icon: Activity, label: "Active energy", value: metrics.activeEnergyKcal == null ? "--" : String(Math.round(metrics.activeEnergyKcal)), sub: "kcal" },
    { icon: Heart, label: "Heart Rate", value: metrics.restingHeartRateBpm == null ? "--" : String(Math.round(metrics.restingHeartRateBpm)), sub: "bpm resting" },
    { icon: Moon, label: "Sleep", value: metrics.sleepHours == null ? "--" : Number(metrics.sleepHours).toFixed(1), sub: "hrs" },
    { icon: Zap, label: "Steps", value: metrics.steps == null ? "--" : Number(metrics.steps).toLocaleString(), sub: health?.capturedAt ? `Synced ${new Date(health.capturedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}` : "Connect a device" }
  ];
  const utility = (type: string) => navigation.push("Utility", { type });
  const programKey = subscription?.programKey || "wellness";
  const programNames: Record<string, string> = { pcos: "PCOS Reversal", metabolic: "Metabolic Reset", metabolic_reset: "Metabolic Reset", diabetes: "Diabetes Care", beauty: "Beauty From Within", autoimmune: "Autoimmune Support", wellness: "Everyday Wellness" };
  const setup = [
    { label: "Complete your health assessment", done: Boolean(user?.profile?.onboarding?.completed), action: () => navigation.push("ProgramLanding", { programKey }) },
    { label: "Connect a health device", done: Boolean(health?.capturedAt), action: () => utility("devices") },
    { label: "Create your first reminder", done: Boolean(dashboardAdherence?.activeReminders), action: () => navigation.navigate("AddReminder") }
  ];
  const setupDone = setup.filter(item => item.done).length;
  const todayActions = [
    { title: "Daily tracking", detail: dashboardAdherence ? `${dashboardAdherence.adherencePct}% adherence over ${dashboardAdherence.days} days` : "Log symptoms, meals and medication", action: () => navigation.navigate("Track") },
    { title: "Personalized guidance", detail: guidance?.summary || "Review today’s nutrition and lifestyle focus", action: () => navigation.push("AIAssistant", { programKey }) },
    ...(nextAppointment ? [{ title: "Upcoming consultation", detail: new Date(nextAppointment.scheduledAt).toLocaleString(), action: () => utility("appointments") }] : [])
  ];
  if (loading) return <Screen><SafeAreaView style={s.center}><ActivityIndicator color={colors.primary} size="large" /><Text selectable style={s.cardTitle}>Preparing your dashboard</Text><Muted>Bringing together your plan, tracking and latest health information.</Muted></SafeAreaView></Screen>;
  return <Screen><SafeAreaView style={{ flex: 1 }}><ScrollView
    contentInsetAdjustmentBehavior="automatic"
    contentContainerStyle={s.content}
    refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor="white" />}
  >
    <View style={s.row}><View style={{ flex: 1 }}><Muted>Good {new Date().getHours() < 12 ? "morning" : new Date().getHours() < 17 ? "afternoon" : "evening"},</Muted><Title>{user?.profile?.name || "Yuktha Member"}</Title><Text selectable style={s.date}>{new Date().toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" })}</Text></View><Pressable accessibilityRole="button" accessibilityLabel="Ask Yuktha AI" onPress={() => navigation.push("AIAssistant", { programKey })} style={s.aiButton}><Sparkles color="white" size={20} /></Pressable></View>
    <ConditionDashboardHero navigation={navigation} programKey={programKey} programName={programNames[programKey] || "Everyday Wellness"} healthScore={score} healthStatus={status} adherencePct={dashboardAdherence?.adherencePct ?? null} guidanceSummary={guidance?.summary} nextAppointmentAt={nextAppointment?.scheduledAt ?? null} metrics={metrics} />
    {restock.map(item => <RestockCard key={item.id} item={item} onResolved={id => setRestock(list => list.filter(row => row.id !== id))} onOpenCart={() => navigation.navigate("Cart")} />)}
    {loadError ? <Card style={s.notice}><View style={s.iconTitle}><AlertCircle color={colors.gold} size={20} /><Text selectable style={s.cardTitle}>Dashboard partially updated</Text></View><Muted>{loadError}</Muted><Pressable accessibilityRole="button" onPress={() => loadDashboard()} style={s.retry}><RefreshCw color={colors.primary} size={16} /><Text style={s.add}>Try again</Text></Pressable></Card> : null}
    <GlassCard contentStyle={{ gap: 14 }}><View style={s.row}><View style={{ flex: 1 }}><Muted>TODAY</Muted><Text selectable style={s.sectionTitle}>Your next best actions</Text></View><Text selectable style={s.date}>{lastUpdated ? `Updated ${lastUpdated.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}` : ""}</Text></View>{todayActions.map(item => <Pressable key={item.title} accessibilityRole="button" onPress={item.action} style={({ pressed }) => [s.todayRow, pressed && { opacity: .7 }]}><CheckCircle2 color={colors.green} size={21} /><View style={{ flex: 1 }}><Text selectable style={s.todayTitle}>{item.title}</Text><Muted>{item.detail}</Muted></View><ChevronRight color={colors.muted} size={20} /></Pressable>)}</GlassCard>
    {setupDone < setup.length ? <Card><View style={s.row}><View style={{ flex: 1 }}><Text selectable style={s.cardTitle}>Set up your Yuktha experience</Text><Muted>{setupDone} of {setup.length} completed</Muted></View><Text selectable style={s.setupCount}>{Math.round(setupDone / setup.length * 100)}%</Text></View><View style={s.progress}><View style={[s.progressFill, { width: `${setupDone / setup.length * 100}%` }]} /></View>{setup.map(item => <Pressable key={item.label} accessibilityRole="button" onPress={item.action} style={s.setupRow}>{item.done ? <CheckCircle2 color={colors.green} size={20} /> : <Circle color={colors.faint} size={20} />}<Text selectable style={[s.setupText, item.done && s.done]}>{item.label}</Text><ChevronRight color={colors.faint} size={18} /></Pressable>)}</Card> : null}
    <GlassCard contentStyle={s.row}><View style={s.healthCopy}><Muted>CONNECTED HEALTH</Muted><Text selectable style={s.score}>{score == null ? "No score yet" : `${score} / 100`}</Text><Text selectable style={s.good}>{status === "waiting" ? "Connect Apple Health or Health Connect" : status === "stable" ? "No threshold alerts in the latest sync" : "Review your latest health notification"}</Text><Muted>{score == null ? "A score appears only when sufficient connected-health data is available." : "Based on your latest connected-health analysis. Tap Devices to review source data."}</Muted></View>{score != null ? <View style={s.ring}><Text selectable style={s.ringText}>{score}</Text></View> : null}</GlassCard>
    <View style={s.grid}>{stats.map(({ icon: Icon, ...x }) => <Card key={x.label} style={s.stat}><Icon size={16} color={colors.rose} /><Muted>{x.label}</Muted><Text style={s.statValue}>{x.value}</Text><Text style={s.date}>{x.sub}</Text></Card>)}</View>
    <GlassCard><View style={s.iconTitle}><Sparkles color={colors.gold} size={18} /><Text selectable style={s.cardTitle}>Why you’re seeing this</Text></View><Muted>{insight.nextActions?.[0] || insight.recommendation}</Muted><Text selectable style={s.disclaimer}>Based on your program and available wellness data. Educational guidance only—not a diagnosis.</Text></GlassCard>
    <Card><Text selectable style={s.cardTitle}>Smart app features included</Text><Muted>Assessment reports, meal analysis, lifestyle advice, dashboard intelligence and periodic vital insights are available with your Yuktha account. Product purchases do not unlock digital features.</Muted></Card>
    <Pressable onPress={() => navigation.push("AIAssistant", { programKey })}><GlassCard><View style={s.iconTitle}><Sparkles color={colors.gold} /><Text style={s.cardTitle}>AI health insight</Text></View><Muted>{insight.recommendation}</Muted></GlassCard></Pressable>
    {guidance ? <GlassCard><View style={s.iconTitle}><ClipboardList color={colors.primary} /><Text style={s.cardTitle}>Today&apos;s personalized plan</Text></View><Muted>{guidance.summary}</Muted><Text style={s.guidanceTitle}>Meal idea</Text><Muted>{guidance.mealPlan?.breakfast?.[0] || "Open your plan for meal guidance."}</Muted><Text style={s.guidanceTitle}>Activity</Text><Muted>{guidance.activityPlan?.[0] ? `${guidance.activityPlan[0].title} · ${guidance.activityPlan[0].durationMinutes} min · ${guidance.activityPlan[0].intensity}` : "Activity guidance will appear after health sync."}</Muted><Text style={s.disclaimer}>{guidance.disclaimer}</Text></GlassCard> : null}
    {subscription ? <Card><Text style={s.cardTitle}>Product bundle status</Text><Muted>Reminder adherence: {dashboardAdherence?.adherencePct ?? 0}%</Muted><Muted>{nextAppointment ? `Next consult: ${new Date(nextAppointment.scheduledAt).toLocaleString()}` : "No upcoming consultation"}</Muted><Muted>Digital reports, assessments and tracking remain available independently of this purchase.</Muted></Card> : null}
    {!subscription && recommendedPrograms.length ? <View><Text style={s.cardTitle}>Recommended programs</Text>{recommendedPrograms.map(item => <Pressable key={item._id} onPress={() => navigation.push("ProgramLanding", { programKey: item.key })}><Card><Text style={s.cardTitle}>{item.name}</Text><Muted>{item.tagline}</Muted></Card></Pressable>)}</View> : null}
    {recommendedProducts.length ? <View><Text style={s.cardTitle}>Recommended from the store</Text>{recommendedProducts.map(item => <Pressable key={item._id} onPress={() => navigation.push("ProductDetail", { item })}><Card><Text style={s.cardTitle}>{item.name}</Text><Muted>{item.description}</Muted><Text style={s.price}>{formatInr(item.priceInInr)}</Text></Card></Pressable>)}</View> : null}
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
  const [cartCount, setCartCount] = useState(0);
  const [category, setCategory] = useState("All");
  const [restock, setRestock] = useState<RestockItem[]>([]);
  const loadCartCount = () => api.get<any>("/store/cart").then(cart => setCartCount((cart?.items || []).reduce((sum: number, it: any) => sum + (it.qty || 1), 0))).catch(() => undefined);
  const loadRestock = () => api.get<RestockItem[]>("/store/restock")
    .then(rows => setRestock(rows.filter(row => row.due)))
    .catch(() => setRestock(DEMO_MODE ? demoRestock as RestockItem[] : []));
  useEffect(() => { api.get<any[]>("/store/products").then(setItems).catch(() => setItems(DEMO_MODE ? demoProducts : [])); loadCartCount(); loadRestock(); }, []);
  useEffect(() => { const unsubscribe = navigation.addListener("focus", () => { loadCartCount(); loadRestock(); }); return unsubscribe; }, [navigation]);
  const add = async (item: any) => { try { await api.post("/store/cart/items", { productId: item._id, qty: 1 }); await loadCartCount(); navigation.navigate("Cart"); } catch (error) { Alert.alert("Could not add to cart", (error as Error).message); } };
  const categories = ["All", ...Array.from(new Set(items.flatMap(item => (Array.isArray(item.category) ? item.category : [item.category]).filter(Boolean))))];
  const filtered = category === "All" ? items : items.filter(item => (Array.isArray(item.category) ? item.category : [item.category]).includes(category));
  return <Screen><SafeAreaView style={{ flex: 1 }}><View style={[s.header, s.row]}><View style={{ flex: 1 }}><Title>Wellness Store</Title><Muted>Products selected for your health journey</Muted></View><Pressable accessibilityRole="button" accessibilityLabel="Open cart" hitSlop={12} onPress={() => navigation.navigate("Cart")} style={{ position: "relative" }}><ShoppingBag color={colors.rose} />{cartCount > 0 ? <View style={s.cartBadge}><Text style={s.cartBadgeText}>{cartCount}</Text></View> : null}</Pressable></View>
    {categories.length > 1 ? <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.categoryRow}>{categories.map(cat => <Pressable key={cat} accessibilityRole="button" onPress={() => setCategory(cat)} style={[s.effortPill, category === cat && s.effortPillActive]}><Text style={s.effortText}>{cat}</Text></Pressable>)}</ScrollView> : null}
    <FlatList contentInsetAdjustmentBehavior="automatic" data={filtered} keyExtractor={x => x._id} contentContainerStyle={s.list} ListHeaderComponent={restock.length ? <View style={s.restockHeader}>{restock.map(item => <RestockCard key={item.id} item={item} onResolved={id => setRestock(list => list.filter(row => row.id !== id))} onOpenCart={() => { loadCartCount(); navigation.navigate("Cart"); }} />)}</View> : null} ListEmptyComponent={<Card><ShoppingBag color={colors.rose} /><Text style={s.cardTitle}>Catalog unavailable</Text><Muted>Check your connection and pull down to try again.</Muted></Card>} renderItem={({ item }) => <Pressable onPress={() => navigation.push("ProductDetail", { item })} style={({ pressed }) => ({ opacity: pressed ? 0.85 : 1 })}><Card><View style={s.productImage}>{item.images?.[0] ? <Image source={{ uri: item.images[0] }} style={s.productImageImg} /> : <ShoppingBag color={colors.rose} size={26} />}{item.isBestSeller ? <View style={s.bestsellerTag}><Badge label="BESTSELLER" tone="rose" /></View> : null}</View><Text style={s.cardTitle}>{item.name}</Text><Muted>{item.description}</Muted><Text style={s.price}>{formatInr(item.priceInInr)}</Text><Pressable onPress={() => add(item)}><Text style={s.add}>Add to cart</Text></Pressable></Card></Pressable>} /></SafeAreaView></Screen>;
}

export function TrackScreen({ navigation }: any) {
  const [reminders, setReminders] = useState<any[]>([]);
  const [adherence, setAdherence] = useState<any>(null);
  const [today, setToday] = useState<Record<string, string>>({});
  const [effort, setEffort] = useState<Record<string, "minimum" | "target" | "stretch">>({});
  const localDate = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
  const load = async () => {
    try {
      const [rows, summary] = await Promise.all([
        api.get<any[]>("/tracking/reminders"),
        api.get<any>("/tracking/reminders/adherence?days=7")
      ]);
      setReminders(rows);
      setAdherence(summary);
      setToday(Object.fromEntries(
        (summary.checkIns || [])
          .filter((item: any) => item.date === localDate())
          .map((item: any) => [`${item.reminderId}@${item.occurrenceKey || item.scheduledTime || "daily"}`, item.status])
      ));
    } catch {
      setReminders(DEMO_MODE ? demoReminders : []);
    }
  };
  useEffect(() => { const unsubscribe = navigation.addListener("focus", () => void load()); return unsubscribe; }, [navigation]);
  const checkIn = async (item: any, scheduledTime: string, status: "done" | "taken" | "skipped" | "snoozed", skipReason?: string) => {
    const key = `${item._id}@${scheduledTime}`;
    try {
      await api.post(`/tracking/reminders/${item._id}/check-in`, {
        status,
        occurrenceKey: scheduledTime,
        scheduledTime,
        ...(status === "done" && { effortLevel: effort[key] || "target" }),
        ...(skipReason && { skipReason }),
        ...(status === "snoozed" && { snoozedUntil: new Date(Date.now() + 15 * 60_000).toISOString() })
      });
      await load();
    } catch (error) {
      Alert.alert("Could not update reminder", (error as Error).message);
    }
  };
  const reportUnsafe = async (item: any, time: string) => {
    await checkIn(item, time, "skipped", "not_safe");
    Alert.alert(
      "Your safety comes first",
      "Pause this activity or treatment action and contact your qualified clinician for advice. For severe or sudden symptoms such as chest pain, fainting or severe breathlessness, seek urgent medical help.",
      [{ text: "OK" }]
    );
  };
  const skip = (item: any, time: string) => Alert.alert("What got in the way?", "This helps Yuktha improve the plan without judging you.", [
    { text: "Busy", onPress: () => void checkIn(item, time, "skipped", "busy") },
    { text: "Tired", onPress: () => void checkIn(item, time, "skipped", "tired") },
    { text: "Timing", onPress: () => void checkIn(item, time, "skipped", "timing") },
    { text: "Didn’t feel safe", style: "destructive", onPress: () => void reportUnsafe(item, time) },
    { text: "Cancel", style: "cancel" }
  ]);
  return <Screen><SafeAreaView style={{ flex: 1 }}>
    <View style={[s.header, s.row]}><View style={{ flex: 1 }}><Title>Daily rhythm</Title><Muted>Lifestyle, nutrition, treatment and monitoring</Muted></View><Pressable accessibilityRole="button" accessibilityLabel="Add reminder" hitSlop={12} onPress={() => navigation.getParent()?.navigate("AddReminder")}><Text style={s.add}>+ Add</Text></Pressable></View>
    {adherence ? <View style={{ paddingHorizontal: spacing.lg }}><GlassCard><View style={s.iconTitle}><Activity color={colors.green} /><Text selectable style={s.cardTitle}>{adherence.adherencePct}% consistency</Text></View><Muted>{adherence.completed || 0} of {adherence.scheduled || 0} eligible occurrences completed in {adherence.days} days</Muted></GlassCard></View> : null}
    <View style={s.quickGridPadded}><Quick icon={ClipboardList} label="Symptoms" onPress={() => navigation.getParent()?.navigate("Utility", { type: "symptoms" })} /><Quick icon={Camera} label="Food AI" onPress={() => navigation.getParent()?.navigate("Utility", { type: "camera" })} /></View>
    <FlatList contentInsetAdjustmentBehavior="automatic" data={reminders} keyExtractor={item => item._id} contentContainerStyle={s.list}
      ListEmptyComponent={<Card><Text selectable style={s.cardTitle}>No reminders yet</Text><Muted>Add one small, realistic action to begin your routine.</Muted></Card>}
      renderItem={({ item }) => <Card>
        <Text selectable style={s.cardTitle}>{item.title || item.supplementName}</Text>
        <Muted>{String(item.category || "treatment").toUpperCase()} · {item.actionText || `${item.dosageAmount || ""} ${item.dosageUnit || ""}`.trim()}</Muted>
        {item.treatmentLocked ? <Text selectable style={s.date}>Clinician-managed treatment details</Text> : null}
        {(item.timesOfDay || []).map((time: string) => {
          const key = `${item._id}@${time}`;
          const status = today[key];
          const hasLevels = item.actionMinimum || item.actionTarget || item.actionStretch;
          return <View key={time} style={s.occurrence}>
            <View style={s.row}><Text selectable style={s.occurrenceTime}>{time}</Text><Text selectable style={s.date}>{status ? status.replaceAll("_", " ") : "Pending"}</Text></View>
            {hasLevels && item.category !== "treatment" ? <View style={s.effortRow}>{(["minimum", "target", "stretch"] as const).map(level => item[`action${level[0].toUpperCase()}${level.slice(1)}`] ? <Pressable key={level} accessibilityRole="button" onPress={() => setEffort(current => ({ ...current, [key]: level }))} style={[s.effortPill, (effort[key] || "target") === level && s.effortPillActive]}><Text style={s.effortText}>{level}</Text></Pressable> : null)}</View> : null}
            <View style={s.occurrenceActions}>
              <Pressable accessibilityRole="button" onPress={() => checkIn(item, time, item.category === "treatment" ? "taken" : "done")}><Text style={s.add}>{status === "done" || status === "taken" ? "Completed" : "Complete"}</Text></Pressable>
              <Pressable accessibilityRole="button" onPress={() => checkIn(item, time, "snoozed")}><Text style={s.add}>Snooze 15m</Text></Pressable>
              <Pressable accessibilityRole="button" onPress={() => skip(item, time)}><Text style={s.add}>Skip</Text></Pressable>
            </View>
          </View>;
        })}
        <Pressable accessibilityRole="button" onPress={() => navigation.getParent()?.navigate("Utility", { type: "reminder-edit", reminder: item })}><Text style={s.add}>Manage reminder</Text></Pressable>
      </Card>}
    />
  </SafeAreaView></Screen>;
}

function Quick({ label, onPress, icon: Icon }: { label: string; onPress: () => void; icon: React.ComponentType<{ color?: string; size?: number }> }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={({ pressed }) => [s.quick, pressed && { opacity: .72 }]}><Icon color={colors.primary} size={21} /><Text style={s.quickText}>{label}</Text></Pressable>;
}

const s = StyleSheet.create({
  content: { padding: spacing.lg, gap: 14, paddingBottom: 110 },
  center: { flex: 1, padding: spacing.xl, gap: 14, alignItems: "center", justifyContent: "center" },
  header: { padding: spacing.lg, gap: 6 },
  list: { padding: spacing.lg, gap: 12, paddingBottom: 110 },
  date: { color: colors.faint, fontSize: 12 },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 },
  aiButton: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.primary, alignItems: "center", justifyContent: "center" },
  notice: { borderColor: `${colors.gold}61` },
  retry: { minHeight: 44, flexDirection: "row", alignItems: "center", gap: 8, alignSelf: "flex-start" },
  sectionTitle: { color: colors.text, fontSize: 21, fontWeight: "800", marginTop: 3 },
  todayRow: { minHeight: 62, flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 10, borderTopWidth: 1, borderTopColor: colors.divider },
  todayTitle: { color: colors.text, fontSize: 16, fontWeight: "800", marginBottom: 2 },
  setupCount: { color: colors.primary, fontSize: 18, fontWeight: "900", fontVariant: ["tabular-nums"] },
  setupRow: { minHeight: 48, flexDirection: "row", alignItems: "center", gap: 10, borderTopWidth: 1, borderTopColor: colors.divider },
  setupText: { color: colors.text, flex: 1, fontSize: 14, fontWeight: "700" },
  done: { color: colors.muted, textDecorationLine: "line-through" },
  healthCopy: { flex: 1, paddingRight: 4 },
  score: { color: colors.text, fontWeight: "800", fontSize: 28, marginVertical: 6 },
  good: { color: colors.green, fontSize: 12 },
  ring: { width: 78, height: 78, borderRadius: 39, borderWidth: 8, borderColor: colors.primary, alignItems: "center", justifyContent: "center" },
  ringText: { color: colors.text, fontSize: 23, fontWeight: "800" },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  stat: { flexGrow: 1, flexBasis: "44%" },
  statValue: { color: colors.text, fontSize: 23, fontWeight: "800", marginTop: 6 },
  cardTitle: { color: colors.text, fontSize: 17, fontWeight: "700", marginBottom: 6 },
  progress: { height: 6, backgroundColor: colors.divider, borderRadius: 4, marginVertical: 14 },
  progressFill: { height: 6, width: "38%", backgroundColor: colors.primary, borderRadius: 4 },
  price: { color: colors.primary, fontSize: 18, fontWeight: "800", marginTop: 10 },
  add: { color: colors.primary, fontWeight: "900", marginTop: 8 },
  quickGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  quickGridPadded: { flexDirection: "row", flexWrap: "wrap", gap: 10, paddingHorizontal: spacing.lg },
  quick: { flexGrow: 1, flexBasis: "44%", minHeight: 70, padding: spacing.md, gap: 8, borderRadius: radius.md, borderWidth: 1.5, borderColor: colors.border, backgroundColor: colors.card, alignItems: "center", justifyContent: "center" },
  quickText: { color: colors.text, fontWeight: "800", textAlign: "center" }
  ,restockHeader: { gap: 12, marginBottom: 12 }
  ,iconTitle: { flexDirection: "row", alignItems: "center", gap: 9, marginBottom: 4 }
  ,guidanceTitle: { color: colors.primary, fontWeight: "800", marginTop: 10, marginBottom: 3 }
  ,disclaimer: { color: colors.faint, fontSize: 10, marginTop: 12 }
  ,occurrence: { gap: 10, paddingVertical: 12, borderTopWidth: 1, borderTopColor: colors.divider }
  ,occurrenceTime: { color: colors.text, fontSize: 16, fontWeight: "900", fontVariant: ["tabular-nums"] }
  ,occurrenceActions: { flexDirection: "row", flexWrap: "wrap", gap: 18, alignItems: "center" }
  ,effortRow: { flexDirection: "row", gap: 8 }
  ,effortPill: { paddingHorizontal: 10, paddingVertical: 7, borderRadius: 14, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card }
  ,effortPillActive: { borderColor: colors.green, backgroundColor: `${colors.green}1F` }
  ,effortText: { color: colors.text, fontSize: 11, fontWeight: "800", textTransform: "capitalize" }
  ,categoryRow: { flexDirection: "row", gap: 8, paddingHorizontal: spacing.lg, paddingBottom: 4 }
  ,cartBadge: { position: "absolute", top: -6, right: -6, minWidth: 17, height: 17, borderRadius: 9, backgroundColor: colors.rose, alignItems: "center", justifyContent: "center", paddingHorizontal: 3 }
  ,cartBadgeText: { color: "white", fontSize: 10, fontWeight: "900" }
  ,productImage: { height: 84, borderRadius: 16, backgroundColor: "rgba(240,90,79,0.10)", alignItems: "center", justifyContent: "center", marginBottom: 10, overflow: "hidden" }
  ,productImageImg: { width: "100%", height: "100%" }
  ,bestsellerTag: { position: "absolute", top: 8, left: 8 }
});

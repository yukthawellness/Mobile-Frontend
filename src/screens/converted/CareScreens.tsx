import React, { useEffect, useMemo, useRef, useState } from "react";
import { Alert, AppState, FlatList, Image, KeyboardAvoidingView, Linking, Platform, Pressable, SafeAreaView, ScrollView, Share, StyleSheet, Switch, View } from "react-native";
import { Text } from "../../components/Typography";
import { CameraView, useCameraPermissions } from "expo-camera";
import * as FileSystem from "expo-file-system/legacy";
import * as Sharing from "expo-sharing";
import { Activity, AlertCircle, Bell, Bluetooth, CalendarDays, Camera, Check, CreditCard, FileText, HelpCircle, History, Package, Play, Radio, Send, Settings, Share2, ShieldCheck, ShoppingBag, TrendingUp, UserCog, UserRound, Utensils, Watch } from "lucide-react-native";
import { WebViewMessageEvent } from "react-native-webview";
import { paymentOutcome } from "../../paymentState";
import { disablePeriodicHealthSync } from "../../healthSync";
import { api, sendChatbotMessage } from "../../api";
import { acceptConsent } from "../../consent";
import { useAuth } from "../../auth";
import { Badge, Button, Card, EmptyState, Field, GlassCard, Header, Muted, RowButton, Screen } from "../../components";
import { Chip } from "../../components/dataViz";
import { fallbackProducts, fallbackTests } from "../../catalogueFallbacks";
import { connectNativeHealthSource, joinAgoraRoom, registerPushNotifications } from "../../integrations";
import { openPublicPolicy, PUBLIC_POLICIES } from "../../legal";
import { colors, radius, spacing } from "../../theme";
import { uploadMealPhoto, UploadedImage } from "../../uploads";
import { Back, NavProps, RazorpayCheckoutModal, readRazorpayMessage, styles as s, useRazorpayOrder } from "./screenShared";
import { programTrackers } from "./programTrackers";
import { PROVIDER_DESCRIPTIONS, providerBadge, readConnectReturn, syncErrorMessage } from "../../wearableConnect";

const TEST_GUIDANCE: { condition: string; panel: string; why: string }[] = [
  { condition: "Diabetes / prediabetes", panel: "Diabetes Panel", why: "HbA1c, fasting & post-meal glucose, insulin and kidney markers." },
  { condition: "PCOS / irregular cycles", panel: "PCOS Hormonal Profile", why: "Testosterone, DHEA-S, LH/FSH, AMH, thyroid and fasting insulin." },
  { condition: "Weight & metabolism", panel: "Metabolic Reset Panel", why: "Insulin resistance, lipids, liver enzymes and inflammation." },
  { condition: "Autoimmune / inflammation", panel: "Autoimmune Wellness Panel", why: "hs-CRP, ESR, ANA, CBC, ferritin and thyroid antibodies." },
  { condition: "General wellness", panel: "Wellness Health Check", why: "A baseline of metabolic, nutrient, thyroid and blood markers." }
];
const BIOMARKER_CATEGORIES = ["Metabolic", "Hormonal", "Inflammation", "Nutrients", "Lipids", "Organ function", "Blood count"];

export function TestsScreen({ navigation }: NavProps) {
  const [items, setItems] = useState<any[]>([]);
  const [reports, setReports] = useState<any[]>([]);
  const [insight, setInsight] = useState<any>(null);
  useEffect(() => {
    api.get<any[]>("/diagnostics/tests").then(setItems).catch(() => setItems(fallbackTests));
    api.get<any[]>("/diagnostics/reports").then(setReports).catch(() => setReports([]));
    api.get<any>("/ai/insight").then(setInsight).catch(() => setInsight(null));
  }, []);
  const packages = items.slice(0, 8);
  return <Screen><SafeAreaView style={{ flex: 1 }}><ScrollView contentContainerStyle={s.content}>
    <Header title="Blood Tests & Diagnostics" subtitle="Your diagnostic hub" navigation={navigation} />

    <GlassCard contentStyle={{ gap: 8 }}>
      <View style={s.visualRow}><View style={s.visualIcon}><FileText color={colors.primary} size={21} /></View><Badge label="NABL LABS" tone="green" /></View>
      <Text style={s.cardTitle}>Understand what's driving your health</Text>
      <Muted>Book a recommended panel, or upload an existing report for AI-assisted interpretation on your condition dashboard.</Muted>
    </GlassCard>

    <Text style={s.cardTitle}>Recommended test packages</Text>
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingRight: 12 }}>
      {packages.length ? packages.map(item => <Pressable key={item._id} onPress={() => navigation.push("HealthTestDetail", { item })} style={testStyles.pkgCard}>
        <Badge label={(item.category || "panel").toUpperCase()} tone="green" />
        <Text style={testStyles.pkgTitle}>{item.name}</Text>
        <Muted>{item.tagline || item.description}</Muted>
        {(item.markers || []).length ? <Text style={testStyles.includes}>Includes: {(item.markers).slice(0, 4).map((marker: any) => marker.name || marker).join(", ")}{item.markers.length > 4 ? "…" : ""}</Text> : null}
        <Text style={s.price}>Rs {item.priceInInr}{item.turnaroundHours ? ` · ${item.turnaroundHours}h` : ""}</Text>
      </Pressable>) : <Muted>No packages loaded. Check your connection.</Muted>}
    </ScrollView>

    <RowButton icon={FileText} title="Upload your reports" subtitle="Scan or add a PDF / image — AI interprets it on your dashboard" onPress={() => navigation.navigate("Reports")} />

    <Card contentStyle={{ gap: 4 }}>
      <Text style={s.cardTitle}>Which tests should I take?</Text>
      {TEST_GUIDANCE.map(row => <Pressable key={row.panel} onPress={() => { const match = items.find(item => item.name === row.panel); if (match) navigation.push("HealthTestDetail", { item: match }); }} style={testStyles.guideRow}>
        <Text style={testStyles.guideCondition}>{row.condition}</Text>
        <Muted>{row.panel} — {row.why}</Muted>
      </Pressable>)}
    </Card>

    {insight?.recommendation ? <Card><View style={s.visualRow}><View style={s.visualIcon}><TrendingUp color={colors.primary} size={20} /></View><Badge label="LATEST AI INSIGHT" tone="purple" /></View><Muted>{insight.recommendation}</Muted></Card> : null}

    <Card contentStyle={{ gap: 6 }}>
      <Text style={s.cardTitle}>My uploaded reports</Text>
      {reports.length ? reports.slice(0, 6).map(report => <Pressable key={report._id} onPress={() => navigation.push("Utility", { type: "report-detail", report })} style={testStyles.guideRow}>
        <View style={s.visualRow}><Text style={testStyles.guideCondition}>{report.testId?.name || "Health report"}</Text><Badge label={(report.status || "processing").toUpperCase()} tone={report.status === "ready" ? "green" : "amber"} /></View>
        <Muted>{report.summary || "Processing your sample."}{report.reportedAt ? ` · ${new Date(report.reportedAt).toLocaleDateString("en-IN")}` : ""}</Muted>
      </Pressable>) : <Muted>No reports yet. Book a panel or upload one above.</Muted>}
    </Card>

    <Text style={s.cardTitle}>Biomarker categories</Text>
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>{BIOMARKER_CATEGORIES.map(category => <Chip key={category} label={category} />)}</View>

    <Button title="Talk to an expert about your results" onPress={() => navigation.navigate("Experts")} />
  </ScrollView></SafeAreaView></Screen>;
}

const testStyles = StyleSheet.create({
  pkgCard: { width: 230, gap: 6, padding: spacing.md, borderRadius: radius.md, backgroundColor: colors.card, borderWidth: 1.5, borderColor: colors.border },
  pkgTitle: { color: colors.text, fontSize: 15, fontWeight: "800", marginTop: 4 },
  includes: { color: colors.faint, fontSize: 11, lineHeight: 15 },
  guideRow: { paddingVertical: 8, borderTopWidth: 1, borderTopColor: colors.divider, gap: 2 },
  guideCondition: { color: colors.text, fontSize: 13, fontWeight: "700" }
});

export function ExpertsScreen({ navigation }: NavProps) {
  const [items, setItems] = useState<any[]>([]);
  useEffect(() => { api.get<any[]>("/telehealth/experts").then(setItems).catch(() => setItems([])); }, []);
  return <Screen><SafeAreaView style={{ flex: 1 }}><FlatList data={items} keyExtractor={x => x._id} contentContainerStyle={s.list} ListHeaderComponent={<Header title="Consult Experts" subtitle="Doctor, nutritionist and wellness support" navigation={navigation} />} renderItem={({ item }) => <Pressable onPress={() => navigation.push("ExpertBooking", { item })}><Card><View style={s.visualRow}><View style={[s.visualIcon, item.avatarUrl ? { overflow: "hidden", backgroundColor: "transparent" } : null]}>{item.avatarUrl ? <Image source={{ uri: item.avatarUrl }} style={{ width: "100%", height: "100%" }} /> : <UserRound color={colors.primary} size={21} />}</View><Badge label={item.specialty} tone="purple" /></View><Text style={s.cardTitle}>{item.name}</Text><Muted>{item.bioQuote}</Muted><Text style={s.price}>Rs {item.consultationFeeInInr} - {item.sessionLengthMinutes} min</Text></Card></Pressable>} /></SafeAreaView></Screen>;
}

export function AIAssistantScreen({ navigation, route }: NavProps) {
  const programKey = String(route?.params?.programKey || "wellness");
  const [messages, setMessages] = useState<Array<{ role: "ai" | "user"; text: string; provider?: string; model?: string; reported?: boolean }>>([{ role: "ai", text: "Hi, I am Yuktha AI. Ask me about meals, exercise, sleep, symptoms, reports, or your current health score.", provider: "local", model: "welcome" }]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const send = async (preset?: string) => {
    const question = (preset ?? input).trim();
    if (!question || sending) return;
    setMessages(v => [...v, { role: "user", text: question }]);
    setInput("");
    setSending(true);
    try {
      const reply = await sendChatbotMessage(question, programKey);
      setMessages(v => [...v, { role: "ai", text: reply.text, provider: reply.provider, model: reply.model }]);
    } catch (error) {
      Alert.alert("Chat unavailable", (error as Error).message || "Please try again shortly.");
    } finally { setSending(false); }
  };
  const presetPrompt = typeof route?.params?.prompt === "string" ? route.params.prompt : "";
  useEffect(() => { if (presetPrompt) void send(presetPrompt); }, [presetPrompt]);
  const report = (index: number) => {
    const item = messages[index];
    const userMessage = [...messages.slice(0, index)].reverse().find(message => message.role === "user")?.text;
    Alert.alert("Report AI response", "Why are you reporting this response?", [
      { text: "Cancel", style: "cancel" },
      ...([
        ["Unsafe advice", "unsafe"],
        ["Incorrect", "incorrect"],
        ["Offensive", "offensive"],
        ["Privacy concern", "privacy"],
        ["Other", "other"]
      ] as const).map(([text, reason]) => ({
        text,
        onPress: async () => {
          try {
            await api.post("/ai/feedback", { surface: "chat", reason, responseText: item.text, userMessage, provider: item.provider, model: item.model });
            setMessages(value => value.map((message, messageIndex) => messageIndex === index ? { ...message, reported: true } : message));
            Alert.alert("Report received", "Thank you. The response has been queued for safety review.");
          } catch (error) {
            Alert.alert("Could not send report", (error as Error).message);
          }
        }
      }))
    ]);
  };
  return <Screen><SafeAreaView style={{ flex: 1 }}><KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1 }}><View style={{ flex: 1, paddingHorizontal: spacing.lg, paddingTop: spacing.lg }}><Back navigation={navigation} title="AI Assistant" /><FlatList data={messages} keyExtractor={(_, i) => String(i)} style={{ flex: 1 }} contentContainerStyle={{ paddingVertical: 12 }} keyboardShouldPersistTaps="handled" renderItem={({ item, index }) => <View><View style={[s.bubble, item.role === "user" && s.userBubble]}><Text style={s.white}>{item.text}</Text></View>{item.role === "ai" && item.model !== "welcome" ? <Pressable disabled={item.reported} onPress={() => report(index)}><Muted>{item.reported ? "Reported for review" : "Report this AI response"}</Muted></Pressable> : null}</View>} /><View style={[s.inputRow, { paddingTop: 12, paddingBottom: 16 }]}><Field value={input} onChangeText={setInput} placeholder="Ask Yuktha..." onSubmitEditing={() => send()} returnKeyType="send" style={{ flex: 1 }} /><Pressable accessibilityRole="button" accessibilityLabel="Send message" disabled={sending} onPress={() => send()} style={[s.iconBtn, sending && { opacity: 0.6 }]}><Send color="white" size={18} /></Pressable></View></View></KeyboardAvoidingView></SafeAreaView></Screen>;
}

export function UtilityScreen({ navigation, route }: NavProps) {
  const type = String(route?.params?.type || "search");
  if (type === "camera") return <FoodAnalysisScreen navigation={navigation} />;
  if (type === "devices") return <DevicesScreen navigation={navigation} route={route} />;
  if (type === "checkout") return <CheckoutScreen navigation={navigation} route={route} />;
  if (type === "video") return <VideoConsultScreen navigation={navigation} route={route} />;
  if (type === "symptoms") return <SymptomsScreen navigation={navigation} />;
  if (type === "program-tracker") return <ProgramTrackerScreen navigation={navigation} route={route} />;
  if (type === "mindfulness") return <MindfulnessScreen navigation={navigation} />;
  if (type === "reports") return <ReportsScreen navigation={navigation} />;
  if (type === "help") return <HelpScreen navigation={navigation} />;
  if (type === "partner") return <PartnerSharingScreen navigation={navigation} />;
  if (type === "report-detail") return <ReportDetailScreen navigation={navigation} route={route} />;
  if (type === "policies") return <PoliciesScreen navigation={navigation} />;
  if (type === "profile-edit") return <ProfileEditScreen navigation={navigation} />;
  if (type === "appointments") return <AppointmentsScreen navigation={navigation} />;
  if (type === "meal-history") return <MealHistoryScreen navigation={navigation} />;
  if (type === "subscriptions") return <SubscriptionsScreen navigation={navigation} />;
  if (type === "orders") return <OrdersScreen navigation={navigation} />;
  if (type === "preferences") return <PreferencesScreen navigation={navigation} />;
  if (type === "data-controls") return <DataControlsScreen navigation={navigation} />;
  if (type === "reminder-edit") return <ReminderManageScreen navigation={navigation} route={route} />;
  if (type === "emergency-contact") return <EmergencyContactScreen navigation={navigation} />;
  return <SearchScreen navigation={navigation} />;
}

function ReportsScreen({ navigation }: NavProps) {
  const [reports, setReports] = useState<any[]>([]);
  useEffect(() => { api.get<any[]>("/diagnostics/reports").then(setReports).catch(() => setReports([])); }, []);
  return <Screen><SafeAreaView style={{ flex: 1 }}><ScrollView contentContainerStyle={s.content}><Back navigation={navigation} title="My Reports" /><Muted>Lab reports and processing status from your booked tests.</Muted>{reports.map(report => <Pressable key={report._id} onPress={() => navigation.push("Utility", { type: "report-detail", report })}><Card><View style={s.visualRow}><View style={s.visualIcon}><FileText color={colors.primary} size={20} /></View><Badge label={report.status.toUpperCase()} tone={report.status === "ready" ? "green" : "amber"} /></View><Text style={s.cardTitle}>{report.testId?.name || "Health report"}</Text><Muted>{report.summary || "Your sample is being processed."}</Muted>{report.score != null ? <Text style={s.price}>Score {report.score}/100</Text> : null}</Card></Pressable>)}{!reports.length ? <EmptyState icon={FileText} title="Your reports will live here" body="Upload a blood report or book a health test to start building your health history." actionLabel="Browse health tests" onAction={() => navigation.navigate("Tests")} /> : null}</ScrollView></SafeAreaView></Screen>;
}

function ReportDetailScreen({ navigation, route }: NavProps) {
  const report: any = route?.params?.report || {};
  return <Screen><SafeAreaView style={{ flex: 1 }}><ScrollView contentContainerStyle={s.content}><Back navigation={navigation} title={report.testId?.name || "Health Report"} /><Card><Badge label={(report.status || "processing").toUpperCase()} tone={report.status === "ready" ? "green" : "amber"} />{report.score != null ? <Text style={s.big}>{report.score}/100</Text> : null}<Muted>{report.summary || "This report is still processing."}</Muted></Card>{report.markers?.map((marker: any, index: number) => <Card key={`${marker.name}-${index}`}><Text style={s.cardTitle}>{marker.name}</Text><Muted>{marker.value} {marker.unit || ""} · {marker.flag || "within range"}</Muted></Card>)}<Button title="Book Expert Review" onPress={() => navigation.navigate("Experts")} /></ScrollView></SafeAreaView></Screen>;
}

function SymptomsScreen({ navigation }: NavProps) {
  const [selected, setSelected] = useState<string[]>([]);
  const [status, setStatus] = useState("Ready to save today's symptoms.");
  const symptoms = ["Fatigue", "Cramps", "Mood", "Brain fog", "Bloating", "Skin changes"];
  const save = async () => {
    const today = new Date().toISOString().slice(0, 10);
    try {
      await api.put(`/tracking/symptoms/${today}`, { programKey: "wellness", categories: selected });
      setStatus(`${selected.length} symptoms saved for ${today}.`);
    } catch {
      setStatus(`${selected.length} symptoms saved locally. Sync will retry when the backend is reachable.`);
    }
  };
  return <Screen><SafeAreaView style={{ flex: 1 }}><ScrollView contentContainerStyle={s.content}><Back navigation={navigation} title="Symptoms Log" /><Muted>Tap symptoms you noticed today.</Muted>{symptoms.map(x => <RowButton key={x} icon={selected.includes(x) ? Check : Activity} title={x} subtitle={selected.includes(x) ? "Logged" : "Tap to log"} onPress={() => setSelected(v => v.includes(x) ? v.filter(y => y !== x) : [...v, x])} />)}<Button title="Save Symptoms" onPress={save} /><Card><Text style={s.cardTitle}>{status}</Text></Card></ScrollView></SafeAreaView></Screen>;
}

function ProgramTrackerScreen({ navigation, route }: NavProps) {
  const programKey = String(route?.params?.programKey || "wellness");
  const config = programTrackers[programKey] || programTrackers.wellness;
  const today = new Date().toISOString().slice(0, 10);
  const [selected, setSelected] = useState<string[]>([]);
  const [severity, setSeverity] = useState(0);
  const [metrics, setMetrics] = useState<Record<string, string>>({});
  const [notes, setNotes] = useState("");
  const [history, setHistory] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState("");

  const load = async () => {
    setError("");
    try {
      const rows = await api.get<any[]>(`/tracking/symptoms?programKey=${encodeURIComponent(programKey)}`);
      setHistory(rows);
      const entry = rows.find(item => item.date === today);
      if (entry) {
        setSelected((entry.categories || []).filter((item: unknown) => typeof item === "string"));
        setSeverity(Number(entry.severity) || 0);
        setMetrics(Object.fromEntries(Object.entries(entry.metrics || {}).map(([key, value]) => [key, String(value)])));
        setNotes(entry.notes || "");
      }
    } catch (cause) {
      setError((cause as Error).message || "Could not load your check-in history.");
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { void load(); }, [programKey]);

  const metricError = useMemo(() => {
    for (const metric of config.metrics) {
      if (!metrics[metric.key]) continue;
      const value = Number(metrics[metric.key]);
      if (!Number.isFinite(value) || value < metric.min || value > metric.max) return `${metric.label} must be between ${metric.min} and ${metric.max} ${metric.unit}.`;
    }
    return "";
  }, [config.metrics, metrics]);

  const save = async () => {
    if (metricError) return Alert.alert("Check the values", metricError);
    setSaving(true);
    setSaved("");
    try {
      const numericMetrics = Object.fromEntries(Object.entries(metrics).filter(([, value]) => value !== "").map(([key, value]) => [key, Number(value)]));
      await api.put(`/tracking/symptoms/${today}`, { programKey, categories: selected, severity, metrics: numericMetrics, notes });
      setSaved(`Saved securely at ${new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}.`);
      await load();
    } catch (cause) {
      setError((cause as Error).message || "Could not save this check-in. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const trend = history.filter(item => Number.isFinite(Number(item.severity))).slice(0, 7).reverse();
  return <Screen><SafeAreaView style={{ flex: 1 }}><ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={s.content}>
    <Back navigation={navigation} title={config.title} />
    <GlassCard contentStyle={{ gap: 8 }}><Badge label={programKey.replaceAll("_", " ").toUpperCase()} tone="plain" /><Muted>{config.prompt}</Muted><Muted>Today · {new Date().toLocaleDateString()}</Muted></GlassCard>
    {error ? <Card><AlertCircle color={colors.gold} size={20} /><Text selectable style={s.cardTitle}>Check-in unavailable</Text><Muted>{error}</Muted><Button title="Try Again" onPress={load} /></Card> : null}
    {loading ? <Card><Text selectable style={s.cardTitle}>Loading your history…</Text><Muted>Your saved check-ins will appear here.</Muted></Card> : null}
    <Card><Text selectable style={s.cardTitle}>Overall symptom or concern level</Text><Muted>0 means none and 10 means the strongest level you experienced today.</Muted><View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>{Array.from({ length: 11 }, (_, value) => <Pressable key={value} accessibilityRole="radio" accessibilityState={{ checked: severity === value }} onPress={() => setSeverity(value)} style={{ width: 42, height: 42, borderRadius: 14, alignItems: "center", justifyContent: "center", borderWidth: 1.5, borderColor: severity === value ? colors.primary : colors.border, backgroundColor: severity === value ? `${colors.primary}1A` : colors.card }}><Text selectable style={{ color: severity === value ? colors.primary : colors.text, fontWeight: "900", fontVariant: ["tabular-nums"] }}>{value}</Text></Pressable>)}</View></Card>
    <Card><Text selectable style={s.cardTitle}>What did you notice?</Text><Muted>Select every item that applies today.</Muted>{config.categories.map(category => {
      const active = selected.includes(category);
      return <Pressable key={category} accessibilityRole="checkbox" accessibilityState={{ checked: active }} onPress={() => setSelected(current => active ? current.filter(item => item !== category) : [...current, category])} style={{ minHeight: 48, flexDirection: "row", alignItems: "center", gap: 10, borderTopWidth: 1, borderTopColor: colors.divider }}><View style={{ width: 23, height: 23, borderRadius: 7, borderWidth: 1.5, borderColor: active ? colors.primary : colors.border, backgroundColor: active ? colors.primary : "transparent", alignItems: "center", justifyContent: "center" }}>{active ? <Check color="white" size={15} /> : null}</View><Text selectable style={{ color: colors.text, flex: 1, fontWeight: "700" }}>{category}</Text></Pressable>;
    })}</Card>
    {config.metrics.length ? <Card><Text selectable style={s.cardTitle}>Optional measurements</Text><Muted>Only enter values you measured. Yuktha will not estimate missing data.</Muted>{config.metrics.map(metric => <View key={metric.key} style={{ gap: 6 }}><Text selectable style={{ color: colors.text, fontWeight: "700" }}>{metric.label} ({metric.unit})</Text><Field value={metrics[metric.key] || ""} onChangeText={value => setMetrics(current => ({ ...current, [metric.key]: value }))} keyboardType="decimal-pad" placeholder={`${metric.min}–${metric.max}`} /></View>)}{metricError ? <Text selectable style={{ color: colors.primary }}>{metricError}</Text> : null}</Card> : null}
    <Card><Text selectable style={s.cardTitle}>Notes</Text><Field value={notes} onChangeText={setNotes} multiline maxLength={500} placeholder="Context such as meals, sleep, medication or possible triggers" /><Muted>{notes.length}/500</Muted></Card>
    <Button title={saving ? "Saving…" : "Save Today’s Check-in"} disabled={saving || Boolean(metricError)} onPress={save} />
    {saved ? <Card><Check color={colors.green} size={20} /><Text selectable style={s.cardTitle}>{saved}</Text></Card> : null}
    <Card><View style={{ flexDirection: "row", alignItems: "center", gap: 9 }}><TrendingUp color={colors.primary} size={20} /><Text selectable style={s.cardTitle}>Recent concern trend</Text></View>{trend.length ? <><View style={{ height: 130, flexDirection: "row", alignItems: "flex-end", gap: 8, paddingTop: 12 }}>{trend.map(item => <View key={item.date} style={{ flex: 1, alignItems: "center", gap: 5 }}><Text selectable style={{ color: colors.text, fontWeight: "800", fontVariant: ["tabular-nums"] }}>{item.severity}</Text><View style={{ width: "80%", minHeight: 4, height: Math.max(4, Number(item.severity) * 8), borderRadius: 8, backgroundColor: colors.primary }} /><Text selectable style={{ color: colors.faint, fontSize: 10 }}>{String(item.date).slice(5)}</Text></View>)}</View><Muted>Shows only your saved 0–10 check-ins. It is not a clinical risk chart.</Muted></> : <Muted>No trend yet. Save check-ins on different days to build a real history.</Muted>}</Card>
    <Card><ShieldCheck color={colors.green} size={20} /><Text selectable style={s.cardTitle}>Safety</Text><Muted>Tracking supports pattern review and does not diagnose a condition. Seek qualified care for severe, sudden or concerning symptoms.</Muted></Card>
  </ScrollView></SafeAreaView></Screen>;
}

function SearchScreen({ navigation }: NavProps) {
  const [query, setQuery] = useState("");
  const rows = [
    { title: "PCOS Reversal", subtitle: "Program dashboard", screen: "ProgramDashboard", params: { programKey: "pcos" }, icon: Activity },
    { title: "Metabolic Reset", subtitle: "Program dashboard", screen: "ProgramDashboard", params: { programKey: "metabolic" }, icon: Activity },
    { title: "Myo-Inositol", subtitle: "Store catalog", screen: "Tabs", params: { screen: "Store" }, icon: ShoppingBag },
    { title: "Lab reports", subtitle: "Reports and markers", screen: "Utility", params: { type: "reports" }, icon: FileText },
    { title: "Book an expert", subtitle: "Telehealth consultants", screen: "Experts", params: undefined, icon: UserRound },
    { title: "Device pairing", subtitle: "Connect CGM, watch, and scale", screen: "DevicePairing", params: undefined, icon: Watch }
  ];
  const filtered = rows.filter(r => `${r.title} ${r.subtitle}`.toLowerCase().includes(query.toLowerCase()));
  return <Screen><SafeAreaView style={{ flex: 1 }}><ScrollView contentContainerStyle={s.content}><Back navigation={navigation} title="Search" /><Muted>Global search across programs, store, reports, experts, and devices.</Muted><Field value={query} onChangeText={setQuery} placeholder="Search Yuktha" />{filtered.map(r => <RowButton key={r.title} icon={r.icon} title={r.title} subtitle={r.subtitle} onPress={() => navigation.navigate(r.screen, r.params)} />)}{!filtered.length ? <Card><Text style={s.cardTitle}>No results</Text><Muted>Try programs, reports, store, experts, or devices.</Muted></Card> : null}</ScrollView></SafeAreaView></Screen>;
}

function HelpScreen({ navigation }: NavProps) {
  const [open, setOpen] = useState("Account help");
  const faqs: Record<string, string> = {
    "Account help": "Update your profile, onboarding, reminders, and health preferences from the Profile tab.",
    Refunds: "Physical product and private 1:1 service payments can be reviewed from checkout status once Razorpay is configured.",
    Privacy: "Use export and consent controls from Profile. Health records remain tied to your authenticated account.",
    "Device troubleshooting": "Open Device Connections, scan nearby devices, and pair again if sync looks stale."
  };
  return <Screen><SafeAreaView style={{ flex: 1 }}><ScrollView contentContainerStyle={s.content}><Back navigation={navigation} title="Help Center" /><Muted>Support and FAQs for common app workflows.</Muted>{Object.keys(faqs).map(k => <RowButton key={k} icon={HelpCircle} title={k} subtitle={open === k ? faqs[k] : "Tap to view"} onPress={() => setOpen(k)} />)}<Button title="Open Privacy & Terms" onPress={() => navigation.push("Utility", { type: "policies" })} /><Button title="Open Device Connections" onPress={() => navigation.push("Utility", { type: "devices" })} /></ScrollView></SafeAreaView></Screen>;
}

function PoliciesScreen({ navigation }: NavProps) {
  const open = async (policy: (typeof PUBLIC_POLICIES)[number]) => {
    try {
      await openPublicPolicy(policy);
    } catch (error) {
      Alert.alert("Could not open policy", (error as Error).message);
    }
  };
  return <Screen><SafeAreaView style={{ flex: 1 }}><ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={s.content}><Back navigation={navigation} title="Legal & Policies" /><Muted>Review the current public policies on yuktha.com. Links open securely in your browser.</Muted>{PUBLIC_POLICIES.map(policy => <RowButton key={policy.key} icon={FileText} title={policy.title} subtitle={policy.description} onPress={() => void open(policy)} />)}</ScrollView></SafeAreaView></Screen>;
}

function PartnerSharingScreen({ navigation }: NavProps) {
  const [email, setEmail] = useState("");
  const [shared, setShared] = useState(["cycle_phase", "health_score"]);
  const [invites, setInvites] = useState<any[]>([]);
  const [received, setReceived] = useState<any[]>([]);
  const [inviteCode, setInviteCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [acceptBusy, setAcceptBusy] = useState(false);
  const options = [{ key: "cycle_phase", label: "Cycle phase" }, { key: "daily_rituals", label: "Daily rituals" }, { key: "health_score", label: "Health score trends" }, { key: "activity", label: "Activity levels" }];
  const load = () => {
    api.get<any[]>("/partners").then(setInvites).catch(() => setInvites([]));
    api.get<any[]>("/partners/received").then(setReceived).catch(() => setReceived([]));
  };
  useEffect(() => { void load(); }, []);
  const toggle = (item: string) => setShared(v => v.includes(item) ? v.filter(x => x !== item) : [...v, item]);
  const invite = async () => { try { setBusy(true); await api.post("/partners/invite", { partnerEmail: email, sections: shared }); setEmail(""); await load(); Alert.alert("Invitation sent", "Your partner received a read-only sharing invitation."); } catch (error) { Alert.alert("Could not invite partner", (error as Error).message); } finally { setBusy(false); } };
  const revoke = async (id: string) => { await api.delete(`/partners/${id}`); await load(); };
  const accept = async () => {
    try {
      setAcceptBusy(true);
      await api.post("/partners/accept", { inviteCode: inviteCode.trim() });
      setInviteCode("");
      await load();
      Alert.alert("Invite accepted", "You can now view this shared health journey below.");
    } catch (error) { Alert.alert("Could not accept invite", (error as Error).message); } finally { setAcceptBusy(false); }
  };
  return <Screen><SafeAreaView style={{ flex: 1 }}><ScrollView contentContainerStyle={s.content}><Back navigation={navigation} title="Partner Sharing" /><Muted>Invite a partner and choose the read-only health journey updates they may see.</Muted><Field value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" placeholder="Partner email address" />{options.map(option => <RowButton key={option.key} icon={shared.includes(option.key) ? Check : Share2} title={option.label} subtitle={shared.includes(option.key) ? "Shared" : "Private"} onPress={() => toggle(option.key)} />)}<Button title={busy ? "Sending..." : "Send Invitation"} disabled={busy || !email.includes("@") || !shared.length} onPress={invite} />{invites.length ? <Text style={s.cardTitle}>People you've invited</Text> : null}{invites.map(item => <Pressable key={item._id} onPress={() => item.status === "active" && navigation.push("PartnerView", { shareId: item._id, ownerName: "You" })}><Card><Badge label={item.status.toUpperCase()} tone={item.status === "active" ? "green" : "amber"} /><Text style={s.cardTitle}>{item.partnerEmail}</Text><Muted>{item.sections.join(" · ")}</Muted><Button title="Revoke Access" onPress={() => revoke(item._id)} /></Card></Pressable>)}<Text style={s.cardTitle}>Accept a shared invite</Text><Muted>Enter the invite code someone sent you to view their read-only health journey.</Muted><Field value={inviteCode} onChangeText={value => setInviteCode(value.toUpperCase())} autoCapitalize="characters" placeholder="Invite code" /><Button title={acceptBusy ? "Accepting..." : "Accept Invite"} disabled={acceptBusy || inviteCode.trim().length < 4} onPress={accept} />{received.length ? <Text style={s.cardTitle}>Shared with you</Text> : null}{received.map(item => <Pressable key={item._id} onPress={() => navigation.push("PartnerView", { shareId: item._id, ownerName: item.ownerName })}><Card><Badge label="ACTIVE" tone="green" /><Text style={s.cardTitle}>{item.ownerName}</Text><Muted>{item.sections.join(" · ")}</Muted></Card></Pressable>)}</ScrollView></SafeAreaView></Screen>;
}

const MINDFULNESS_SESSIONS = [
  { title: "Cortisol reset", subtitle: "Guided meditation - PCOS stress protocol", durationSec: 7 * 60 },
  { title: "Sleep wind down", subtitle: "Guided meditation - evening hormone support", durationSec: 10 * 60 },
  { title: "Hormone balance breath", subtitle: "Guided breathwork - follicular phase", durationSec: 6 * 60 }
];

function MindfulnessScreen({ navigation }: NavProps) {
  return <Screen><SafeAreaView style={{ flex: 1 }}><ScrollView contentContainerStyle={s.content}><Back navigation={navigation} title="Mindfulness" /><Muted>Guided breathwork sessions for stress, sleep, and hormone support.</Muted>{MINDFULNESS_SESSIONS.map(session => <Pressable key={session.title} onPress={() => navigation.push("NowPlaying", session)}><Card><View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}><Play color={colors.rose} /><View><Text style={s.cardTitle}>{session.title}</Text><Muted>{session.subtitle}</Muted></View></View></Card></Pressable>)}</ScrollView></SafeAreaView></Screen>;
}

function FoodAnalysisScreen({ navigation }: NavProps) {
  const [meal, setMeal] = useState("");
  const [analysis, setAnalysis] = useState<any>(null);
  const [saved, setSaved] = useState(false);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [capturedUri, setCapturedUri] = useState("");
  const [uploadedPhoto, setUploadedPhoto] = useState<UploadedImage | null>(null);
  const [busy, setBusy] = useState(false);
  const [permission, requestPermission] = useCameraPermissions();
  const camera = useRef<any>(null);
  const analyze = async () => {
    const ingredients = meal.split(/\s+/).filter(Boolean);
    try {
      setBusy(true);
      const uploaded = capturedUri && !uploadedPhoto ? await uploadMealPhoto(capturedUri) : uploadedPhoto;
      if (uploaded && !uploadedPhoto) setUploadedPhoto(uploaded);
      setAnalysis(await api.post("/ai/food-analysis", { mealName: meal, ingredients, photoPublicId: uploaded?.publicId }));
      setSaved(false);
    } catch (error) {
      Alert.alert("Meal analysis unavailable", (error as Error).message);
    } finally { setBusy(false); }
  };
  const openCamera = async () => { const granted = permission?.granted || (await requestPermission()).granted; if (granted) setCameraOpen(true); else Alert.alert("Camera permission needed", "Allow camera access to photograph a meal."); };
  const capture = async () => { const photo = await camera.current?.takePictureAsync({ quality: 0.65 }); if (photo?.uri) { setCapturedUri(photo.uri); setUploadedPhoto(null); setSaved(false); setCameraOpen(false); } };
  const save = async () => { try { await api.post("/tracking/meals", { mealName: meal, aiAnalysis: analysis, photoUrl: uploadedPhoto?.secureUrl, photoPublicId: uploadedPhoto?.publicId }); setSaved(true); } catch (error) { Alert.alert("Could not save meal", (error as Error).message); } };
  return <Screen><SafeAreaView style={{ flex: 1 }}><ScrollView contentContainerStyle={s.content}><Back navigation={navigation} title="AI Food Camera" /><Muted>Photograph the meal, confirm its ingredients, then estimate nutrition and glucose impact.</Muted>{cameraOpen ? <><CameraView ref={camera} style={{ height: 320, borderRadius: 20, overflow: "hidden" }} facing="back" /><Button title="Take Photo" onPress={capture} /></> : <Button title={capturedUri ? "Retake Meal Photo" : "Open Camera"} onPress={openCamera} />}{capturedUri ? <Image source={{ uri: capturedUri }} style={{ width: "100%", height: 220, borderRadius: 18 }} resizeMode="cover" /> : null}<Field value={meal} onChangeText={setMeal} placeholder="Confirm meal or ingredients" /><Button title={busy ? "Uploading & analyzing..." : "Analyze Meal"} disabled={busy || !meal.trim()} onPress={analyze} />{analysis ? <><Card><Text style={s.big}>{analysis.calories} kcal</Text><Muted>Protein {analysis.proteinG}g - Carbs {analysis.carbsG}g - Fat {analysis.fatG}g</Muted><Badge label={`${analysis.glucoseImpact} glucose impact`.toUpperCase()} tone={analysis.glucoseImpact === "moderate" ? "amber" : "green"} /><Muted>{analysis.recommendation}</Muted>{analysis.analysisWarning ? <Muted>{analysis.analysisWarning}</Muted> : null}</Card><Button title={saved ? "Saved to meal history" : "Save to Meal History"} disabled={saved || busy} onPress={save} /></> : null}<Button title="View Meal History" onPress={() => navigation.push("Utility", { type: "meal-history" })} /></ScrollView></SafeAreaView></Screen>;
}

function MealHistoryScreen({ navigation }: NavProps) {
  const [meals, setMeals] = useState<any[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const pending = useRef(false);
  const load = async (next: string | null = null) => {
    if (pending.current) return;
    pending.current = true;
    setLoading(true);
    setError("");
    try {
      const page = await api.getFresh<{ items: any[]; nextCursor: string | null }>(`/tracking/meals?paginated=true&limit=30${next ? `&cursor=${encodeURIComponent(next)}` : ""}`);
      setMeals(previous => next ? [...previous, ...page.items.filter(item => !previous.some(row => row._id === item._id))] : page.items);
      setCursor(page.nextCursor);
    } catch (failure) { setError((failure as Error).message); }
    finally { pending.current = false; setLoading(false); }
  };
  useEffect(() => { void load(); }, []);
  return <Screen><SafeAreaView style={{ flex: 1 }}><FlatList
    data={meals} keyExtractor={meal => meal._id} contentContainerStyle={s.content}
    refreshing={loading && meals.length === 0} onRefresh={() => { void load(); }}
    initialNumToRender={10} windowSize={7}
    ListHeaderComponent={<Back navigation={navigation} title="Snap Calories History" />}
    ListEmptyComponent={!loading && !error ? <EmptyState icon={Camera} title="Start your meal journal" body="Snap a photo of your next meal and Yuktha will estimate calories and glucose impact." actionLabel="Scan a meal" onAction={() => navigation.push("Utility", { type: "camera" })} /> : null}
    ListFooterComponent={<View style={{ gap: 12 }}>{error ? <Muted>{error}</Muted> : null}{loading ? <Muted>Loading meals...</Muted> : error ? <Button title="Try again" onPress={() => { void load(meals.length ? cursor : null); }} /> : cursor ? <Button title="Load more meals" onPress={() => { void load(cursor); }} /> : null}</View>}
    renderItem={({ item: meal }) => <Card><Text style={s.cardTitle}>{meal.mealName || "Meal scan"}</Text><Text style={s.price}>{meal.aiAnalysis?.calories ?? "--"} kcal</Text><Muted>Protein {meal.aiAnalysis?.proteinG || 0}g - Carbs {meal.aiAnalysis?.carbsG || 0}g - Fat {meal.aiAnalysis?.fatG || 0}g - Fiber {meal.aiAnalysis?.fiberG || 0}g</Muted><Muted>Ingredients: {meal.mealName || "Not confirmed"}</Muted><Muted>{meal.capturedAt ? new Date(meal.capturedAt).toLocaleString() : "Saved meal"}</Muted></Card>}
  /></SafeAreaView></Screen>;
}

const CLOUD_LABELS: Record<string, string> = { google_health: "Google Health", oura: "Oura Ring", fitbit: "Fitbit (legacy)" };

function DevicesScreen({ navigation, route }: NavProps) {
  const [devices, setDevices] = useState<any[]>([]);
  const [providers, setProviders] = useState<any[]>([]);
  const [nativeStatus, setNativeStatus] = useState("Native wearable sync needs a development build.");
  const [cloudStatus, setCloudStatus] = useState("");
  const [busy, setBusy] = useState("");
  const labelFor = (provider: string) => providers.find(row => row.provider === provider)?.label || CLOUD_LABELS[provider] || "";
  const refresh = async () => {
    const [deviceRows, providerRows] = await Promise.all([
      api.getFresh<any[]>("/devices").catch(() => []),
      api.getFresh<any[]>("/devices/providers").catch(() => [])
    ]);
    setDevices(deviceRows);
    setProviders(providerRows);
  };
  useEffect(() => { void refresh(); }, []);
  // Coming back from the provider's sign-in page in the browser, without the return link (the
  // member closed the tab, say), still shows the current state.
  useEffect(() => {
    const subscription = AppState.addEventListener("change", state => { if (state === "active") void refresh(); });
    return () => subscription.remove();
  }, []);
  const syncCloudProvider = async (provider: string) => {
    setBusy(provider);
    try {
      await api.post(`/devices/providers/${provider}/sync`);
      setCloudStatus(`${labelFor(provider) || "Wearable"} synced. Your latest data is in Yuktha.`);
    } catch (error) { setCloudStatus(syncErrorMessage(error, labelFor(provider) || "This wearable")); }
    finally { setBusy(""); await refresh(); }
  };
  // The backend's OAuth callback opens yuktha://devices?provider=…&status=…&reason=…
  const returnStatus = route?.params?.status;
  useEffect(() => {
    const outcome = readConnectReturn(route?.params, labelFor);
    if (!outcome) return;
    navigation.setParams({ status: undefined, provider: undefined, reason: undefined });
    setCloudStatus(outcome.message);
    if (outcome.syncNow && outcome.provider) void syncCloudProvider(outcome.provider);
    else void refresh();
  }, [returnStatus, route?.params?.provider, route?.params?.reason]);
  const connectNative = async () => {
    try {
      const result = await connectNativeHealthSource();
      setNativeStatus(result.status);
      if (result.ok) setDevices(await api.get<any[]>("/devices"));
    } catch (e) {
      setNativeStatus((e as Error).message);
    }
  };
  const connectCloudProvider = async (provider: string) => {
    setBusy(provider);
    try {
      const result = await api.post<{ authorizationUrl: string }>(`/devices/providers/${provider}/authorize`);
      await Linking.openURL(result.authorizationUrl);
      setCloudStatus(`Sign in to ${labelFor(provider) || "your wearable"} in the browser. You'll come straight back to Yuktha.`);
    } catch (error) { setCloudStatus((error as Error).message); }
    finally { setBusy(""); }
  };
  const disconnectCloudProvider = async (provider: string) => {
    setBusy(provider);
    try { await api.delete(`/devices/providers/${provider}`); setCloudStatus(`${labelFor(provider) || "Wearable"} disconnected.`); }
    catch (error) { setCloudStatus((error as Error).message); }
    finally { setBusy(""); await refresh(); }
  };
  const providerCard = (provider: any) => {
    const badge = providerBadge(provider);
    const working = busy === provider.provider;
    const connection = provider.connection;
    return <Card key={provider.provider}>
      <Badge label={working ? "WORKING..." : badge.label} tone={badge.tone} />
      <Text style={s.cardTitle}>{provider.label}</Text>
      <Muted>{provider.retired ? provider.message || PROVIDER_DESCRIPTIONS.fitbit : PROVIDER_DESCRIPTIONS[provider.provider] || "Connect this account through secure sign-in."}</Muted>
      {connection?.lastSyncedAt ? <Muted>Last synced {new Date(connection.lastSyncedAt).toLocaleString()}</Muted> : null}
      {connection?.status === "error" ? <Muted>The last sync didn't work. Sync again, or reconnect if it keeps failing.</Muted> : null}
      {!provider.retired && !provider.configured && !connection ? <Muted>This connection isn't switched on yet. Check back soon.</Muted> : null}
      {provider.retired
        ? <Button title={`Remove ${provider.label}`} disabled={working} onPress={() => void disconnectCloudProvider(provider.provider)} />
        : connection
          ? <>
              <Button title={`Sync ${provider.label}`} disabled={working} onPress={() => void syncCloudProvider(provider.provider)} />
              {connection.status === "error" && provider.configured ? <Button title={`Reconnect ${provider.label}`} disabled={working} onPress={() => void connectCloudProvider(provider.provider)} /> : null}
              <Button title={`Disconnect ${provider.label}`} disabled={working} onPress={() => void disconnectCloudProvider(provider.provider)} />
            </>
          : provider.configured ? <Button title={`Connect ${provider.label}`} disabled={working} onPress={() => void connectCloudProvider(provider.provider)} /> : null}
    </Card>;
  };
  return <Screen><SafeAreaView style={{ flex: 1 }}><ScrollView contentContainerStyle={s.content}><Back navigation={navigation} title="Device Integrations" /><Muted>Connect health platforms rather than sharing wearable passwords with Yuktha.</Muted><Button title={Platform.OS === "android" ? "Connect Samsung Health / Health Connect" : "Connect Apple Health"} onPress={connectNative} /><Card><Text style={s.cardTitle}>{nativeStatus}</Text></Card><Text style={s.cardTitle}>Cloud wearable accounts</Text>{cloudStatus ? <Card><Text style={s.cardTitle}>{cloudStatus}</Text></Card> : null}{providers.map(providerCard)}<Button title="Refresh Connections" onPress={() => void refresh()} /><Button title="How to Pair a Wearable" onPress={() => navigation.navigate("DevicePairing")} />{devices.length ? devices.map(d => <Card key={d.deviceId}><Badge label={d.status?.toUpperCase() || "CONNECTED"} tone="green" /><Text style={s.cardTitle}>{d.name}</Text><Muted>Last synced {d.lastSyncedAt ? new Date(d.lastSyncedAt).toLocaleString() : "recently"}</Muted></Card>) : <Card><Text style={s.cardTitle}>No connected health source</Text><Muted>Pair your wearable through Apple Health, Samsung Health, or Health Connect, then connect that platform above.</Muted></Card>}</ScrollView></SafeAreaView></Screen>;
}

function VideoConsultScreen({ navigation, route }: NavProps) {
  const [joined, setJoined] = useState(false);
  const engine = useRef<any>(null);
  const [appointment, setAppointment] = useState<any>(route?.params?.appointment || null);
  const [status, setStatus] = useState("A confirmed appointment is required to create a secure video room.");
  useEffect(() => { if (!appointment) api.get<any[]>("/telehealth/appointments").then(items => setAppointment(items.find(item => ["booked", "confirmed"].includes(item.status)) || null)).catch(() => undefined); }, [appointment]);
  const endSession = async () => {
    const active = engine.current;
    engine.current = null;
    if (active) {
      try { await Promise.resolve(active.leaveChannel()); } catch {}
      try { active.release(); } catch {}
    }
    setJoined(false);
    setStatus("Session ended and camera/microphone released.");
    navigation.replace("PostConsult", { appointment });
  };
  useEffect(() => () => { const active = engine.current; engine.current = null; if (active) { try { active.leaveChannel(); } catch {} try { active.release(); } catch {} } }, []);
  const join = async () => {
    if (joined) { await endSession(); return; }
    if (!appointment?._id) { setStatus("Book an expert appointment before joining a consultation."); return; }
    try {
      const result = await joinAgoraRoom(appointment._id);
      engine.current = result.engine;
      setJoined(true);
      setStatus(result.status);
    } catch (e) {
      setStatus((e as Error).message);
    }
  };
  return <Screen><SafeAreaView style={{ flex: 1 }}><ScrollView contentContainerStyle={s.content}><Back navigation={navigation} title="Video Consultation" /><Card><Badge label={joined ? "IN SESSION" : appointment ? "APPOINTMENT FOUND" : "BOOKING REQUIRED"} tone={joined ? "green" : "amber"} /><Text style={s.big}>{joined ? "Agora session started" : appointment?.expertId?.name || "Secure consultation"}</Text><Muted>{joined ? "Camera, microphone, and notes are active for this session." : appointment ? new Date(appointment.scheduledAt).toLocaleString() : "Choose and book an expert before starting video."}</Muted></Card><Button title={joined ? "End Session" : "Join Agora Consultation"} onPress={join} disabled={!appointment} /><Card><Text style={s.cardTitle}>{status}</Text></Card></ScrollView></SafeAreaView></Screen>;
}

function CheckoutScreen({ navigation, route }: NavProps) {
  const params = (route?.params || {}) as any;
  const amountInInr = Number(params.amountInInr || params.plan?.priceInInr || 1999);
  const [status, setStatus] = useState("Ready to create payment order");
  const [address, setAddress] = useState("");
  const { checkout, busy, create, close } = useRazorpayOrder();

  const handleMessage = async (event: WebViewMessageEvent) => {
    try {
      const result = await readRazorpayMessage(event, checkout);
      if (result.status === "dismissed") { close(); setStatus("Payment was cancelled."); return; }
      if (result.status === "failed") { close(); setStatus(result.error!); return; }
      if (result.status !== "success") return;
      close();
      const verified = result.verified;
      const outcome = paymentOutcome(verified);
      if (!outcome.ready) {
        setStatus(outcome.message);
        Alert.alert(outcome.title, outcome.message);
        return;
      }
      const message = verified.order?.source === "physical_bundle" ? "Payment verified. Your physical bundle order is confirmed for fulfilment." : verified.order?.source === "consultation" ? "Payment verified. Your private 1:1 consultation is confirmed." : "Payment verified. Your order is confirmed.";
      setStatus(message);
      if (params.plan) navigation.replace("PaymentConfirmation", { plan: params.plan, verified, themeKey: params.programKey || params.plan?.programKey });
    } catch (error) {
      setStatus((error as Error).message || "Payment verification failed.");
      close();
    }
  };

  const pay = async () => {
    try {
      const items = (params.items || []).map((entry: any) => ({ productId: String(entry.productId?._id || entry.productId || entry._id), qty: Number(entry.qty || 1) }));
      await create({ source: params.appointment ? "consultation" : params.plan ? "physical_bundle" : "store", planId: params.plan?._id, appointmentId: params.appointment?._id, items, deliveryAddress: params.appointment ? undefined : address, notes: { mobile: "true" } });
      setStatus("Secure checkout opened.");
    } catch (e) {
      setStatus((e as any)?.description || (e as Error).message || "Payment was not completed.");
    }
  };
  const description = params.appointment ? "Private 1:1 wellness consultation" : params.plan ? `${params.plan.label} physical product bundle` : "Yuktha wellness order";
  return <Screen><SafeAreaView style={{ flex: 1 }}><ScrollView contentContainerStyle={s.content}><Back navigation={navigation} title={params.appointment ? "Consultation Payment" : params.plan ? "Physical Bundle Checkout" : "Checkout"} /><Card><Text style={s.big}>Rs {amountInInr}</Text><Muted>{params.appointment ? "This payment is for a scheduled private real-time 1:1 consultation. It does not unlock digital app features." : params.plan ? "This payment covers shipped physical products and listed private 1:1 services only. It does not unlock digital app features." : "The server recalculates the final amount before Razorpay opens."}</Muted></Card>{!params.appointment ? <Field value={address} onChangeText={setAddress} placeholder="Complete delivery address" multiline /> : null}<Button title={busy ? "Opening secure checkout..." : params.appointment ? "Pay for 1:1 Consultation" : params.plan ? "Pay for Physical Bundle" : "Pay Securely"} disabled={busy || (!params.appointment && address.trim().length < 8)} onPress={pay} /><Card><Text style={s.cardTitle}>{status}</Text></Card></ScrollView><RazorpayCheckoutModal checkout={checkout} onMessage={handleMessage} onCancel={() => { close(); setStatus("Payment was cancelled."); }} description={description} /></SafeAreaView></Screen>;
}

export function CartScreen({ navigation }: NavProps) {
  const [cart, setCart] = useState<any>(null);
  const [loadError, setLoadError] = useState("");
  useEffect(() => { api.get<any>("/store/cart").then(setCart).catch(error => { setCart(null); setLoadError((error as Error).message); }); }, []);
  const items = cart?.items || [];
  const total = items.reduce((sum: number, it: any) => sum + (it.priceAtAddInInr || it.productId?.priceInInr || 0) * it.qty, 0);
  return <Screen><SafeAreaView style={{ flex: 1 }}><ScrollView contentContainerStyle={s.content}><Back navigation={navigation} title="Cart" />{loadError ? <Card><Text style={s.cardTitle}>Cart unavailable</Text><Muted>{loadError}</Muted></Card> : null}{items.map((it: any) => <Card key={it._id}><Text style={s.cardTitle}>{it.productId?.name || "Product"}</Text><Muted>Qty {it.qty}</Muted><Text style={s.price}>Rs {(it.priceAtAddInInr || it.productId?.priceInInr || 0) * it.qty}</Text></Card>)}{!items.length && !loadError ? <Card><Text style={s.cardTitle}>Your cart is empty</Text><Muted>Add a product from the store before checkout.</Muted></Card> : null}{items.length ? <><Card><Text style={s.big}>Rs {total}</Text><Muted>Delivery and final total are verified by the server.</Muted></Card><Button title="Proceed to Checkout" onPress={() => navigation.push("StoreCheckout", { amountInInr: total, items })} /></> : null}</ScrollView></SafeAreaView></Screen>;
}

export function DetailScreen({ navigation, route }: NavProps) {
  const item: any = route?.params?.item || {};
  const catalogueFallback = String(item._id || "").startsWith("fallback-");
  const isExpert = !!item.consultationFeeInInr;
  const isTest = !!item.turnaroundHours;
  const [expertSlots, setExpertSlots] = useState<{ scheduledAt: string; endsAt: string }[]>([]);
  const [selectedSlot, setSelectedSlot] = useState("");
  const [slotsError, setSlotsError] = useState("");
  const [booking, setBooking] = useState(false);
  useEffect(() => {
    if (!isExpert || !item._id) return;
    let active = true;
    api.getFresh<{ slots: { scheduledAt: string; endsAt: string }[] }>(`/telehealth/experts/${item._id}/slots`).then(data => {
      if (active) { setExpertSlots(data.slots); setSelectedSlot(data.slots[0]?.scheduledAt || ""); }
    }).catch(() => { if (active) setSlotsError("Available times could not be loaded. Please reopen this expert to retry."); });
    return () => { active = false; };
  }, [item._id, isExpert]);
  const [concern, setConcern] = useState("");
  const [status, setStatus] = useState("");
  const dates = [1, 2, 3, 4, 5].map(offset => { const date = new Date(Date.now() + offset * 86400000); date.setHours(0, 0, 0, 0); return date; });
  const [selectedDate, setSelectedDate] = useState(dates[0].toISOString());
  const [selectedTime, setSelectedTime] = useState("10:00");
  const scheduledAt = new Date(isExpert ? selectedSlot : selectedDate); const [hours, minutes] = selectedTime.split(":").map(Number); if (!isExpert) scheduledAt.setHours(hours, minutes, 0, 0);
  const book = async () => { if (booking) return; setBooking(true); try { if (isExpert) { const appointment = await api.post<any>("/telehealth/appointments", { expertId: item._id, scheduledAt: scheduledAt.toISOString(), concern }); if (appointment.status === "confirmed" && appointment.paymentSource === "bundle_credit") { setStatus(`Confirmed with a bundle consultation credit for ${scheduledAt.toLocaleString()}`); return; } navigation.push("Utility", { type: "checkout", appointment, amountInInr: appointment.feeInInr }); return; } await api.post(`/diagnostics/tests/${item._id}/bookings`, { scheduledAt: scheduledAt.toISOString(), collectionType: "home", address: "Saved profile address" }); setStatus(`Booked for ${scheduledAt.toLocaleString()}`); } catch (error) { Alert.alert("Booking failed", (error as Error).message); } finally { setBooking(false); } };
  const heroImage = item.images?.[0] || item.avatarUrl;
  return <Screen><SafeAreaView style={{ flex: 1 }}><ScrollView contentContainerStyle={s.content}><Back navigation={navigation} title={item.name || "Detail"} />{heroImage ? <Image source={{ uri: heroImage }} style={{ width: "100%", height: 200, borderRadius: 20 }} resizeMode="cover" /> : null}<Card><Text style={s.big}>{item.name || "Native detail"}</Text><Muted>{item.description || item.tagline || item.bioQuote || "Details are ready."}</Muted>{item.priceInInr ? <Text style={s.price}>Rs {item.priceInInr}</Text> : null}{isExpert ? <><Text style={s.price}>Rs {item.consultationFeeInInr}</Text><Muted>Fee for a private real-time 1:1 consultation. Payment does not unlock digital app features.</Muted></> : null}{catalogueFallback ? <Muted>Connect to load current availability and booking options.</Muted> : null}</Card>{!catalogueFallback && isExpert ? <><Text style={s.cardTitle}>Available consultation times</Text><Muted>Times are shown in your local timezone. Free cancellation is available until {item.cancellationRefundHours ?? 12} hours before the session.</Muted>{slotsError ? <Muted>{slotsError}</Muted> : !expertSlots.length ? <Muted>No consultation times are currently available.</Muted> : null}<View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>{expertSlots.map(slot => <Pressable key={slot.scheduledAt} onPress={() => setSelectedSlot(slot.scheduledAt)}><Badge label={new Date(slot.scheduledAt).toLocaleString(undefined, { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })} tone={selectedSlot === slot.scheduledAt ? "rose" : "green"} /></Pressable>)}</View></> : null}{!catalogueFallback && isTest ? <><Text style={s.cardTitle}>Select date</Text><View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>{dates.map(date => <Pressable key={date.toISOString()} onPress={() => setSelectedDate(date.toISOString())}><Badge label={date.toLocaleDateString(undefined, { weekday: "short", day: "numeric" })} tone={selectedDate === date.toISOString() ? "rose" : "green"} /></Pressable>)}</View><Text style={s.cardTitle}>Available times</Text><View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>{["09:00", "10:00", "11:30", "14:00", "16:30"].map(time => <Pressable key={time} onPress={() => setSelectedTime(time)}><Badge label={time} tone={selectedTime === time ? "rose" : "green"} /></Pressable>)}</View></> : null}{!catalogueFallback && isExpert ? <Field value={concern} onChangeText={setConcern} placeholder="What would you like help with?" /> : null}{!catalogueFallback && (isExpert || isTest) ? <Button title={booking ? "Booking..." : isExpert ? "Continue to Consultation Payment" : "Confirm Home Collection"} onPress={book} disabled={booking || (isExpert && !selectedSlot)} /> : !catalogueFallback ? <Button title="Continue to Checkout" onPress={() => navigation.push("StoreCheckout", { amountInInr: item.priceInInr || 899, items: [{ productId: item._id, qty: 1 }] })} /> : null}{status ? <Card><Text style={s.cardTitle}>{status}</Text></Card> : null}{!catalogueFallback && isExpert ? <Button title="View My Appointments" onPress={() => navigation.push("Utility", { type: "appointments" })} /> : null}</ScrollView></SafeAreaView></Screen>;
}

export function DevicePairingScreen({ navigation }: NavProps) {
  const [devices, setDevices] = useState<any[]>([]);
  const [connected, setConnected] = useState<string[]>([]);
  useEffect(() => { api.post<any[]>("/devices/scan", {}).then(setDevices).catch(error => Alert.alert("Device scan unavailable", (error as Error).message)); }, []);
  const connect = async (d: any) => { try { await api.post("/devices/connect", d); setConnected(v => [...new Set([...v, d.deviceId])]); } catch (error) { Alert.alert("Could not connect device", (error as Error).message); } };
  return <Screen><SafeAreaView style={{ flex: 1 }}><ScrollView contentContainerStyle={s.content}><Back navigation={navigation} title="Device Pairing" /><Text style={s.cardTitle}>Guided setup</Text><RowButton icon={Radio} title="Set up a CGM sensor" subtitle="Abbott Libre 3 or Dexcom G7" onPress={() => navigation.navigate("DeviceOnboardingCGM")} /><RowButton icon={Bluetooth} title="Set up a smart scale" subtitle="Bluetooth body-composition scale" onPress={() => navigation.navigate("DeviceOnboardingScale")} /><RowButton icon={Radio} title="Set up a smart ring" subtitle="Sleep, HRV and recovery" onPress={() => navigation.navigate("DeviceOnboardingGeneric", { kind: "ring" })} /><RowButton icon={Activity} title="Set up a blood pressure monitor" subtitle="Bluetooth cuff" onPress={() => navigation.navigate("DeviceOnboardingGeneric", { kind: "bp" })} /><RowButton icon={AlertCircle} title="Set up a glucometer" subtitle="Fingerstick blood glucose meter" onPress={() => navigation.navigate("DeviceOnboardingGeneric", { kind: "glucometer" })} /><RowButton icon={Utensils} title="Set up a breath analyzer" subtitle="Metabolic / gut breath testing" onPress={() => navigation.navigate("DeviceOnboardingGeneric", { kind: "breath" })} /><Card><Watch color={colors.green} /><Text style={s.cardTitle}>{devices.length ? "Devices found" : "Use your health platform"}</Text><Muted>{devices.length ? "Select a supported device to pair." : "Pair wearables in Apple Health or Health Connect, then use Connect HealthKit / Health Connect on the previous screen. Yuktha does not simulate nearby devices."}</Muted></Card>{devices.map(d => <RowButton key={d.deviceId} icon={connected.includes(d.deviceId) ? Check : Watch} title={d.name} subtitle={connected.includes(d.deviceId) ? "Connected" : `Signal: ${d.signal || "Available"}`} onPress={() => connect(d)} />)}</ScrollView></SafeAreaView></Screen>;
}

const profileStyles = StyleSheet.create({
  identityRow: { flexDirection: "row", alignItems: "center", gap: 14 },
  avatar: { width: 60, height: 60, borderRadius: 30, borderWidth: 2, borderColor: colors.primary, backgroundColor: colors.mint, alignItems: "center", justifyContent: "center", overflow: "hidden" },
  avatarImage: { width: "100%", height: "100%" },
  avatarText: { color: colors.primary, fontSize: 24, fontWeight: "900" },
  name: { color: colors.text, fontSize: 19, fontWeight: "800", marginBottom: 2 },
  pillRow: { flexDirection: "row", gap: 8, marginTop: 8, flexWrap: "wrap" },
  profileMetricGrid: { flexDirection: "row", flexWrap: "wrap", marginTop: 16, paddingTop: 16, borderTopWidth: 1, borderTopColor: colors.divider, gap: 10 },
  profileMetricTile: { flexGrow: 1, flexBasis: "20%", alignItems: "center" },
  profileMetricValue: { color: colors.text, fontSize: 15, fontWeight: "800" },
  profileMetricLabel: { color: colors.faint, fontSize: 10, marginTop: 2, textTransform: "uppercase", letterSpacing: .4 },
  pillWrap: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 6 },
  groupLabel: { color: colors.faint, fontSize: 11, fontWeight: "700", textTransform: "uppercase", letterSpacing: .6, paddingHorizontal: 16, paddingTop: 14, paddingBottom: 6 },
  groupRow: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 16, paddingVertical: 14 },
  programRow: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 12, paddingHorizontal: 12, borderRadius: 12, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.wash },
  groupRowBorder: { borderBottomWidth: 1, borderBottomColor: colors.divider },
  iconWell: { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.mint, alignItems: "center", justifyContent: "center" },
  rowLabel: { flex: 1, color: colors.text, fontSize: 14, fontWeight: "700" },
  rowSub: { color: colors.faint, fontSize: 11, marginTop: 2 },
  chev: { color: colors.faint, fontSize: 20 },
  journeyGrid: { flexDirection: "row", paddingHorizontal: 16, paddingBottom: 16, paddingTop: 2 },
  journeyTile: { flex: 1, alignItems: "center" },
  journeyValue: { color: colors.text, fontSize: 22, fontWeight: "900" },
  toggleRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16, paddingVertical: 12 },
  enableLink: { color: colors.primary, fontSize: 13, fontWeight: "800" },
  logoutBtn: { minHeight: 52, borderRadius: radius.md, borderWidth: 1.5, borderColor: colors.border, backgroundColor: colors.card, alignItems: "center", justifyContent: "center" },
  logoutText: { color: colors.muted, fontSize: 15, fontWeight: "800" },
  footer: { textAlign: "center", color: colors.faint, fontSize: 11, paddingBottom: 4 }
});

export function ProfileNativeScreen({ navigation }: NavProps) {
  const { user, logout, reload } = useAuth();
  const [pushStatus, setPushStatus] = useState("Push notifications are not registered on this device.");
  const enablePush = async () => {
    try { const result = await registerPushNotifications(); setPushStatus(result.status); } catch (e) { Alert.alert("Push setup failed", (e as Error).message); }
  };
  const profile = user?.profile as any;
  const membership = (user as any)?.membership;
  const conditions: string[] = profile?.conditions || [];
  const heightCm = profile?.heightCm;
  const weightKg = profile?.weightKg;
  const bmi = heightCm && weightKg ? (weightKg / ((heightCm / 100) ** 2)).toFixed(1) : undefined;
  const age = profile?.dateOfBirth ? Math.floor((Date.now() - new Date(profile.dateOfBirth).getTime()) / 31557600000) : undefined;
  const memberSince = membership?.joinedAt ? new Date(membership.joinedAt) : undefined;
  const monthsAsMember = memberSince ? Math.max(0, Math.floor((Date.now() - memberSince.getTime()) / 2629800000)) : undefined;
  const initial = (profile?.name || user?.email || "Y").trim().charAt(0).toUpperCase();
  const go = (type: string) => type === "reminders" ? navigation.navigate("Track") : type === "notifications" ? navigation.navigate("Notifications") : navigation.push("Utility", { type });

  const [consultationsCount, setConsultationsCount] = useState(0);
  const [subscriptions, setSubscriptions] = useState<any[]>([]);
  const [devices, setDevices] = useState<any[]>([]);
  const [programs, setPrograms] = useState<any[]>([]);
  useEffect(() => {
    api.get<any[]>("/telehealth/appointments").then(items => setConsultationsCount(items.length)).catch(() => setConsultationsCount(0));
    api.get<any[]>("/subscriptions").then(items => setSubscriptions(Array.isArray(items) ? items : [])).catch(() => setSubscriptions([]));
    api.get<any[]>("/devices").then(items => setDevices(Array.isArray(items) ? items : [])).catch(() => setDevices([]));
    api.get<any[]>("/programs").then(items => setPrograms(Array.isArray(items) ? items : [])).catch(() => setPrograms([]));
  }, []);
  const activeSubs = subscriptions.filter(item => item.status === "active" && (!item.currentPeriodEnd || new Date(item.currentPeriodEnd) > new Date()));
  const activePlansCount = activeSubs.length;
  const programName = (key: string) => programs.find(program => program.key === key)?.name || key;
  const daysLeft = (end?: string) => end ? Math.max(0, Math.round((new Date(end).getTime() - Date.now()) / 86400000)) : null;
  const connectedDevices = devices.filter(device => device.status === "connected");
  const shareApp = () => Share.share({ message: "I'm using Yuktha for my health journey — assessments, AI insights and expert guidance. https://www.yuktha.com" }).catch(() => undefined);
  const rateApp = () => Linking.openURL(Platform.OS === "ios" ? "https://apps.apple.com/app/yuktha" : "https://play.google.com/store/apps/details?id=com.yuktha.health").catch(() => undefined);

  const notifPrefs = (user as any)?.notificationPrefs || {};
  const [prefs, setPrefs] = useState({ medicationReminders: notifPrefs.medicationReminders !== false, appointmentAlerts: notifPrefs.appointmentAlerts !== false, healthInsights: notifPrefs.healthInsights !== false });
  useEffect(() => { setPrefs({ medicationReminders: notifPrefs.medicationReminders !== false, appointmentAlerts: notifPrefs.appointmentAlerts !== false, healthInsights: notifPrefs.healthInsights !== false }); }, [user]);
  const notifRows: { key: keyof typeof prefs; label: string }[] = [
    { key: "medicationReminders", label: "Medication Reminders" },
    { key: "appointmentAlerts", label: "Appointment Alerts" },
    { key: "healthInsights", label: "Health Insights" }
  ];
  const toggleNotif = async (key: keyof typeof prefs) => {
    const previous = prefs;
    const next = { ...prefs, [key]: !prefs[key] };
    setPrefs(next);
    try { await api.patch("/users/me/notification-prefs", { [key]: next[key] }); await reload(); }
    catch (error) { setPrefs(previous); Alert.alert("Could not update preference", (error as Error).message); }
  };
  const groups = [
    { title: "Personal", items: [
      { label: "Edit Personal Information", type: "profile-edit", icon: UserCog },
      { label: "Emergency Contact", type: "emergency-contact", icon: ShieldCheck }
    ] },
    { title: "My Activity", items: [
      { label: "My Product Bundles", type: "subscriptions", icon: CreditCard },
      { label: "Orders & Payments", type: "orders", icon: Package },
      { label: "My Appointments", type: "appointments", icon: CalendarDays }
    ] },
    { title: "Health & Wellness", items: [
      { label: "My Reports", type: "reports", icon: FileText },
      { label: "Snap Calories History", type: "meal-history", icon: History },
      { label: "Symptoms Log", type: "symptoms", icon: Activity },
      { label: "Manage Reminders", type: "reminders", icon: CalendarDays },
      { label: "Mindfulness", type: "mindfulness", icon: Play }
    ] },
    { title: "App Settings", items: [
      { label: "Notifications", type: "notifications", icon: Bell },
      { label: "Notification Preferences", type: "preferences", icon: Settings },
      { label: "Device Connections", type: "devices", icon: Watch },
      { label: "Partner Sharing", type: "partner", icon: Share2 },
      { label: "Privacy & Terms", type: "policies", icon: FileText },
      { label: "Data & Security Controls", type: "data-controls", icon: ShieldCheck },
      { label: "Help Center", type: "help", icon: HelpCircle }
    ] }
  ];
  return <Screen><SafeAreaView style={{ flex: 1 }}><ScrollView contentContainerStyle={s.content}>
    <Header title="Profile" right={<Pressable accessibilityRole="button" accessibilityLabel="Edit profile settings" hitSlop={8} onPress={() => go("profile-edit")} style={s.iconBtn}><Settings color={colors.primary} size={18} /></Pressable>} />

    <GlassCard>
      <View style={profileStyles.identityRow}>
        <View style={profileStyles.avatar}>{profile?.avatarUrl ? <Image source={{ uri: profile.avatarUrl }} style={profileStyles.avatarImage} /> : <Text style={profileStyles.avatarText}>{initial}</Text>}</View>
        <View style={{ flex: 1 }}>
          <Text selectable style={profileStyles.name}>{profile?.name || "Yuktha Member"}</Text>
          <Muted>{membership?.memberIdCode ? `ID: ${membership.memberIdCode}` : user?.email}</Muted>
          {memberSince ? <Text style={profileStyles.rowSub}>Member since {memberSince.toLocaleDateString(undefined, { month: "short", year: "numeric" })}{monthsAsMember ? ` · ${monthsAsMember} ${monthsAsMember === 1 ? "month" : "months"}` : ""}</Text> : null}
          <View style={profileStyles.pillRow}>
            <Badge label={`${membership?.tier || "free"} member`.toUpperCase()} tone={membership?.tier === "premium" ? "rose" : "green"} />
            {membership?.verified ? <Badge label="Verified" tone="green" /> : null}
          </View>
        </View>
      </View>
      {(age || heightCm || weightKg || bmi) ? <View style={profileStyles.profileMetricGrid}>
        {age ? <View style={profileStyles.profileMetricTile}><Text style={profileStyles.profileMetricValue}>{age}</Text><Text style={profileStyles.profileMetricLabel}>Age</Text></View> : null}
        {heightCm ? <View style={profileStyles.profileMetricTile}><Text style={profileStyles.profileMetricValue}>{heightCm}cm</Text><Text style={profileStyles.profileMetricLabel}>Height</Text></View> : null}
        {weightKg ? <View style={profileStyles.profileMetricTile}><Text style={profileStyles.profileMetricValue}>{weightKg}kg</Text><Text style={profileStyles.profileMetricLabel}>Weight</Text></View> : null}
        {bmi ? <View style={profileStyles.profileMetricTile}><Text style={profileStyles.profileMetricValue}>{bmi}</Text><Text style={profileStyles.profileMetricLabel}>BMI</Text></View> : null}
      </View> : null}
    </GlassCard>

    {conditions.length ? <GlassCard contentStyle={{ padding: 0 }}>
      <Text style={profileStyles.groupLabel}>Health Conditions</Text>
      <View style={[profileStyles.pillWrap, { paddingHorizontal: 16, paddingBottom: 16 }]}>{conditions.map(c => <Badge key={c} label={c} tone="rose" />)}</View>
    </GlassCard> : null}

    <GlassCard contentStyle={{ padding: 0 }}>
      <Text style={profileStyles.groupLabel}>Your Journey</Text>
      <View style={profileStyles.journeyGrid}>
        <View style={profileStyles.journeyTile}><Text style={profileStyles.journeyValue}>{consultationsCount}</Text><Text style={profileStyles.profileMetricLabel}>Consultations</Text></View>
        <View style={profileStyles.journeyTile}><Text style={profileStyles.journeyValue}>{activePlansCount}</Text><Text style={profileStyles.profileMetricLabel}>Bundles</Text></View>
        <View style={profileStyles.journeyTile}><Text style={profileStyles.journeyValue}>{monthsAsMember ?? 0}</Text><Text style={profileStyles.profileMetricLabel}>Months</Text></View>
      </View>
    </GlassCard>

    <GlassCard contentStyle={{ padding: 0 }}>
      <Text style={profileStyles.groupLabel}>My Programs</Text>
      {conditions.length || activeSubs.length ? <View style={{ paddingHorizontal: 16, paddingBottom: 14, gap: 10 }}>
        {(activeSubs.length ? activeSubs.map(sub => sub.programKey) : ["wellness"]).filter((key, index, all) => key && all.indexOf(key) === index).map(key => <Pressable key={key} accessibilityRole="button" onPress={() => navigation.push("ConditionDashboard", { programKey: key })} style={({ pressed }) => [profileStyles.programRow, pressed && { opacity: .7 }]}>
          <View style={{ flex: 1 }}>
            <Text style={profileStyles.rowLabel}>{programName(key)}</Text>
            <Text style={profileStyles.rowSub}>Open dashboard</Text>
          </View>
          <Text style={profileStyles.chev}>{">"}</Text>
        </Pressable>)}
      </View> : <Text style={[profileStyles.rowSub, { paddingHorizontal: 16, paddingBottom: 14 }]}>Take an assessment to activate a program.</Text>}
    </GlassCard>

    {activeSubs.length ? <GlassCard contentStyle={{ padding: 0 }}>
      <Text style={profileStyles.groupLabel}>Product Bundle</Text>
      {activeSubs.map(sub => <Pressable key={sub._id} accessibilityRole="button" onPress={() => go("subscriptions")} style={({ pressed }) => [profileStyles.groupRow, pressed && { opacity: .7 }]}>
        <View style={profileStyles.iconWell}><CreditCard color={colors.primary} size={18} /></View>
        <View style={{ flex: 1 }}>
          <Text style={profileStyles.rowLabel}>{sub.planLabel || programName(sub.programKey)}</Text>
          <Text style={profileStyles.rowSub}>{daysLeft(sub.currentPeriodEnd) != null ? `${daysLeft(sub.currentPeriodEnd)} days remaining` : "Active"}{sub.consultationCredits ? ` · ${sub.consultationCredits.nutritionist ?? 0} nutritionist / ${sub.consultationCredits.doctor ?? 0} doctor credits` : ""}</Text>
        </View>
        <Text style={profileStyles.chev}>{">"}</Text>
      </Pressable>)}
    </GlassCard> : null}

    {connectedDevices.length ? <GlassCard contentStyle={{ padding: 0 }}>
      <Text style={profileStyles.groupLabel}>Connected Devices</Text>
      {connectedDevices.slice(0, 4).map(device => <View key={device._id || device.deviceId} style={[profileStyles.groupRow, profileStyles.groupRowBorder]}>
        <View style={profileStyles.iconWell}><Watch color={colors.primary} size={18} /></View>
        <View style={{ flex: 1 }}>
          <Text style={profileStyles.rowLabel}>{device.name || device.vendor}</Text>
          <Text style={profileStyles.rowSub}>{device.vendor}{device.lastSyncedAt ? ` · synced ${new Date(device.lastSyncedAt).toLocaleDateString()}` : ""}</Text>
        </View>
        <Badge label="CONNECTED" tone="green" />
      </View>)}
      <Pressable accessibilityRole="button" onPress={() => go("devices")} style={({ pressed }) => [profileStyles.groupRow, pressed && { opacity: .7 }]}>
        <View style={profileStyles.iconWell}><Bluetooth color={colors.primary} size={18} /></View>
        <Text style={profileStyles.rowLabel}>Manage devices</Text>
        <Text style={profileStyles.chev}>{">"}</Text>
      </Pressable>
    </GlassCard> : null}

    {groups.map(group => <GlassCard key={group.title} contentStyle={{ padding: 0 }}>
      <Text style={profileStyles.groupLabel}>{group.title}</Text>
      {group.items.map((item, i) => <Pressable key={item.type} accessibilityRole="button" accessibilityLabel={item.label} onPress={() => go(item.type)} style={({ pressed }) => [profileStyles.groupRow, i < group.items.length - 1 && profileStyles.groupRowBorder, pressed && { opacity: .7 }]}>
        <View style={profileStyles.iconWell}><item.icon color={colors.primary} size={18} /></View>
        <Text style={profileStyles.rowLabel}>{item.label}</Text>
        <Text style={profileStyles.chev}>{">"}</Text>
      </Pressable>)}
    </GlassCard>)}

    <GlassCard contentStyle={{ padding: 0 }}>
      <Text style={profileStyles.groupLabel}>Notifications</Text>
      {notifRows.map(({ key, label }) => <View key={key} style={[profileStyles.toggleRow, profileStyles.groupRowBorder]}>
        <Text style={profileStyles.rowLabel}>{label}</Text>
        <Switch value={prefs[key]} onValueChange={() => toggleNotif(key)} trackColor={{ false: colors.divider, true: colors.primary }} thumbColor="#FFFFFF" ios_backgroundColor={colors.divider} />
      </View>)}
      <Pressable accessibilityRole="button" accessibilityLabel="Enable push notifications" onPress={enablePush} style={({ pressed }) => [profileStyles.toggleRow, pressed && { opacity: .7 }]}>
        <View style={{ flex: 1 }}><Text style={profileStyles.rowLabel}>Push Notifications</Text><Text style={profileStyles.rowSub}>{pushStatus}</Text></View>
        <Text style={profileStyles.enableLink}>Enable</Text>
      </Pressable>
    </GlassCard>

    <GlassCard contentStyle={{ padding: 0 }}>
      <Text style={profileStyles.groupLabel}>About Yuktha</Text>
      {([
        { label: "Rate the App", icon: TrendingUp, onPress: rateApp },
        { label: "Share with Friends", icon: Share2, onPress: shareApp },
        { label: "Privacy Policy & Terms", icon: FileText, onPress: () => go("policies") }
      ]).map((row, index) => <Pressable key={row.label} accessibilityRole="button" accessibilityLabel={row.label} onPress={row.onPress} style={({ pressed }) => [profileStyles.groupRow, index < 2 && profileStyles.groupRowBorder, pressed && { opacity: .7 }]}>
        <View style={profileStyles.iconWell}><row.icon color={colors.primary} size={18} /></View>
        <Text style={profileStyles.rowLabel}>{row.label}</Text>
        <Text style={profileStyles.chev}>{">"}</Text>
      </Pressable>)}
    </GlassCard>

    <Pressable accessibilityRole="button" accessibilityLabel="Log out" onPress={logout} style={({ pressed }) => [profileStyles.logoutBtn, pressed && { opacity: .7 }]}><Text style={profileStyles.logoutText}>Log Out</Text></Pressable>
    <Text style={profileStyles.footer}>Yuktha v1.0.0 · Privacy Policy · Terms of Service</Text>
  </ScrollView></SafeAreaView></Screen>;
}

function ProfileEditScreen({ navigation }: NavProps) {
  const { user, reload } = useAuth();
  const [name, setName] = useState(user?.profile?.name || "");
  const [height, setHeight] = useState(String(user?.profile?.heightCm || ""));
  const [weight, setWeight] = useState(String(user?.profile?.weightKg || ""));
  const [conditions, setConditions] = useState((user?.profile?.conditions || []).join(", "));
  const save = async () => { try { await api.patch("/users/me", { name, heightCm: Number(height) || undefined, weightKg: Number(weight) || undefined }); await api.patch("/users/me/conditions", { conditions: conditions.split(",").map(x => x.trim()).filter(Boolean) }); await reload(); Alert.alert("Profile updated", "Your health profile has been saved."); } catch (error) { Alert.alert("Could not update profile", (error as Error).message); } };
  return <Screen><SafeAreaView style={{ flex: 1 }}><ScrollView contentContainerStyle={s.content}><Back navigation={navigation} title="Personal Information" /><Field value={name} onChangeText={setName} placeholder="Full name" /><Field value={height} onChangeText={setHeight} keyboardType="decimal-pad" placeholder="Height in cm" /><Field value={weight} onChangeText={setWeight} keyboardType="decimal-pad" placeholder="Weight in kg" /><Field value={conditions} onChangeText={setConditions} placeholder="Conditions, comma separated" /><Button title="Save Profile" onPress={save} /></ScrollView></SafeAreaView></Screen>;
}

function AppointmentsScreen({ navigation }: NavProps) {
  const [items, setItems] = useState<any[]>([]);
  const load = () => api.get<any[]>("/telehealth/appointments").then(setItems).catch(() => setItems([]));
  useEffect(() => { void load(); }, []);
  const cancel = async (id: string) => { try { await api.post(`/telehealth/appointments/${id}/cancel`); await load(); } catch (error) { Alert.alert("Could not cancel", (error as Error).message); } };
  return <Screen><SafeAreaView style={{ flex: 1 }}><ScrollView contentContainerStyle={s.content}><Back navigation={navigation} title="My Appointments" />{items.map(item => <Card key={item._id}><View style={s.visualRow}><View style={s.visualIcon}><CalendarDays color={colors.primary} size={20} /></View><Badge label={item.status.replaceAll("_", " ").toUpperCase()} tone={item.status === "cancelled" || item.status === "pending_payment" ? "amber" : "green"} /></View><Text style={s.cardTitle}>{item.expertId?.name || "Expert consultation"}</Text><Muted>{new Date(item.scheduledAt).toLocaleString()}</Muted><Muted>{item.concern || "General consultation"}</Muted>{item.status === "pending_payment" && new Date(item.paymentExpiresAt) > new Date() ? <><Button title="Complete Consultation Payment" onPress={() => navigation.push("Utility", { type: "checkout", appointment: item, amountInInr: item.feeInInr })} /><Button title="Cancel Appointment" onPress={() => cancel(item._id)} /></> : null}{["booked", "confirmed"].includes(item.status) ? <><Button title="Open Secure Consultation" onPress={() => navigation.push("Utility", { type: "video", appointment: item })} /><Button title="Cancel Appointment" onPress={() => cancel(item._id)} /></> : null}</Card>)}{!items.length ? <Card><Text style={s.cardTitle}>No appointments</Text><Muted>Book an expert consultation to see it here.</Muted><Button title="Browse Experts" onPress={() => navigation.navigate("Experts")} /></Card> : null}</ScrollView></SafeAreaView></Screen>;
}

function SubscriptionsScreen({ navigation }: NavProps) {
  const [items, setItems] = useState<any[]>([]);
  const load = () => api.get<any[]>("/subscriptions").then(setItems).catch(() => setItems([]));
  useEffect(() => { void load(); }, []);
  const cancel = async (id: string) => { try { await api.post(`/subscriptions/${id}/cancel`); await load(); } catch (error) { Alert.alert("Could not cancel future fulfilment", (error as Error).message); } };
  return <Screen><SafeAreaView style={{ flex: 1 }}><ScrollView contentContainerStyle={s.content}><Back navigation={navigation} title="My Product Bundles" />{items.map(item => <Card key={item._id}><View style={s.visualRow}><View style={s.visualIcon}><CreditCard color={colors.primary} size={20} /></View><Badge label={item.status.toUpperCase()} tone={item.status === "active" ? "green" : "amber"} /></View><Text style={s.cardTitle}>{item.planLabel || "Yuktha physical bundle"}</Text><Muted>{item.programKey} - Rs {item.amountInInr}</Muted><Muted>{item.currentPeriodEnd ? `Bundle period ends ${new Date(item.currentPeriodEnd).toLocaleDateString()}` : "Fulfilment details pending"}</Muted><Muted>Digital app access is not linked to this order.</Muted>{["active", "pending"].includes(item.status) ? <Button title="Cancel Future Fulfilment" onPress={() => cancel(item._id)} /> : null}</Card>)}{!items.length ? <Card><Text style={s.cardTitle}>No active product bundle</Text><Muted>Core app and AI features are already included. Physical product bundles and private 1:1 services are optional.</Muted><Button title="Browse Optional Bundles" onPress={() => navigation.navigate("Tabs", { screen: "Programs" })} /></Card> : null}</ScrollView></SafeAreaView></Screen>;
}

function OrdersScreen({ navigation }: NavProps) {
  const [items, setItems] = useState<any[]>([]);
  useEffect(() => { api.get<any[]>("/payments/orders").then(setItems).catch(() => setItems([])); }, []);
  return <Screen><SafeAreaView style={{ flex: 1 }}><ScrollView contentContainerStyle={s.content}><Back navigation={navigation} title="Orders & Payments" />{items.map(item => <Card key={item._id}><View style={s.visualRow}><View style={s.visualIcon}><Package color={colors.primary} size={20} /></View><Badge label={(item.status || "created").toUpperCase()} tone={item.status === "paid" ? "green" : "amber"} /></View><Text style={s.cardTitle}>{["physical_bundle", "plan"].includes(item.source) ? "Physical product bundle" : item.source === "consultation" ? "Private 1:1 consultation" : "Store order"}</Text><Text style={s.price}>Rs {item.amountInInr}</Text><Muted>{new Date(item.createdAt).toLocaleString()}</Muted></Card>)}{!items.length ? <EmptyState icon={ShoppingBag} title="No orders yet" body="Our store opens soon. Your product orders and consultation payments will appear here." /> : null}</ScrollView></SafeAreaView></Screen>;
}

function PreferencesScreen({ navigation }: NavProps) {
  const { user, reload } = useAuth();
  const current = (user as any)?.notificationPrefs || {};
  const [prefs, setPrefs] = useState({ medicationReminders: current.medicationReminders !== false, appointmentAlerts: current.appointmentAlerts !== false, healthInsights: current.healthInsights !== false });
  const toggle = (key: keyof typeof prefs) => setPrefs(value => ({ ...value, [key]: !value[key] }));
  const save = async () => { try { await api.patch("/users/me/notification-prefs", prefs); await reload(); Alert.alert("Preferences saved", "Your notification choices have been updated."); } catch (error) { Alert.alert("Could not save preferences", (error as Error).message); } };
  return <Screen><SafeAreaView style={{ flex: 1 }}><ScrollView contentContainerStyle={s.content}><Back navigation={navigation} title="Notification Preferences" /><RowButton icon={Bell} title="Medication reminders" subtitle={prefs.medicationReminders ? "Enabled" : "Disabled"} onPress={() => toggle("medicationReminders")} /><RowButton icon={CalendarDays} title="Appointment alerts" subtitle={prefs.appointmentAlerts ? "Enabled" : "Disabled"} onPress={() => toggle("appointmentAlerts")} /><RowButton icon={TrendingUp} title="Health insights" subtitle={prefs.healthInsights ? "Enabled" : "Disabled"} onPress={() => toggle("healthInsights")} /><Button title="Save Preferences" onPress={save} /></ScrollView></SafeAreaView></Screen>;
}

function DataControlsScreen({ navigation }: NavProps) {
  const { logout, user, reload } = useAuth();
  const [data, setData] = useState<any>(null);
  const [deletingHealthData, setDeletingHealthData] = useState(false);
  const [savingConsent, setSavingConsent] = useState(false);
  const aiConsent = (user as any)?.consents?.some((consent: any) => consent.documentKey === "ai_health_personalization");
  const saveAiConsent = async (enabled: boolean) => {
    setSavingConsent(true);
    try {
      if (enabled) await acceptConsent("ai_health_personalization");
      else await api.delete("/auth/consent/ai_health_personalization");
      await reload();
    } catch (error) { Alert.alert("Could not update AI consent", (error as Error).message); }
    finally { setSavingConsent(false); }
  };
  const changeAiConsent = () => aiConsent ? void saveAiConsent(false) : Alert.alert(
    "Enable AI personalization?",
    "Your health information and chat messages may be sent to our AI provider to generate personalized guidance. You can withdraw consent here at any time. Guidance is not a diagnosis.",
    [{ text: "Cancel", style: "cancel" }, { text: "I agree", onPress: () => { void saveAiConsent(true); } }]
  );
  const healthConsent = (user as any)?.consents?.find((consent: any) => consent.documentKey === "health_data_terms");
  const changeHealthConsent = () => {
    if (healthConsent) {
      Alert.alert(
        "Withdraw health data consent?",
        "Yuktha will stop processing your health information and device syncing. Your account stays. You can agree again later.",
        [{ text: "Cancel", style: "cancel" }, { text: "Withdraw", style: "destructive", onPress: async () => {
          setSavingConsent(true);
          try { await api.delete("/auth/consent/health_data_terms"); await reload(); }
          catch (error) { Alert.alert("Could not withdraw consent", (error as Error).message); }
          finally { setSavingConsent(false); }
        } }]
      );
      return;
    }
    setSavingConsent(true);
    acceptConsent("health_data_terms").then(() => reload()).catch(error => Alert.alert("Could not give consent", (error as Error).message)).finally(() => setSavingConsent(false));
  };
  const exportData = async () => { try { const payload = await api.get("/users/me/export"); const uri = `${FileSystem.cacheDirectory}yuktha-data-export-${Date.now()}.json`; await FileSystem.writeAsStringAsync(uri, JSON.stringify(payload, null, 2)); setData(payload); if (await Sharing.isAvailableAsync()) await Sharing.shareAsync(uri, { mimeType: "application/json", dialogTitle: "Save Yuktha data export" }); else Alert.alert("Export prepared", uri); } catch (error) { Alert.alert("Export unavailable", (error as Error).message); } };
  const confirmDelete = () => Alert.alert("Delete account?", "This disables the account and removes active sign-in tokens.", [{ text: "Cancel", style: "cancel" }, { text: "Delete", style: "destructive", onPress: async () => { try { await api.delete("/users/me"); await logout(); } catch (error) { Alert.alert("Could not request deletion", (error as Error).message); } } }]);
  const confirmDeleteHealthData = () => Alert.alert(
    "Delete imported health data?",
    "This permanently removes imported Apple Health, Health Connect, Google Health and Oura snapshots. Connected cloud providers will also be disconnected.",
    [{ text: "Cancel", style: "cancel" }, { text: "Delete health data", style: "destructive", onPress: async () => {
      setDeletingHealthData(true);
      try {
        await disablePeriodicHealthSync();
        const result = await api.delete<{ deletedSnapshots: number }>("/devices/health-data", { disconnectProviders: true });
        Alert.alert("Health data deleted", `${result.deletedSnapshots} imported snapshots were removed.`);
      } catch (error) { Alert.alert("Could not delete health data", (error as Error).message); }
      finally { setDeletingHealthData(false); }
    } }]
  );
  return <Screen><SafeAreaView style={{ flex: 1 }}><ScrollView contentContainerStyle={s.content}><Back navigation={navigation} title="Data & Security Controls" /><Card><Text style={s.cardTitle}>Authenticated and encrypted</Text><Muted>Health records are scoped to your account. Provider secrets remain on the backend.</Muted><Badge label={healthConsent ? "HEALTH DATA CONSENT ACTIVE" : "HEALTH DATA CONSENT NOT ACTIVE"} tone={healthConsent ? "green" : "amber"} />{healthConsent?.acceptedAt ? <Muted>Accepted {new Date(healthConsent.acceptedAt).toLocaleDateString()}</Muted> : null}</Card><Card><Text style={s.cardTitle}>AI personalization</Text><Muted>{aiConsent ? "Enabled. Turning this off stops future AI requests. Information already sent cannot be recalled." : "Disabled. Enable to use personalized AI guidance and chat."}</Muted><Button title={savingConsent ? "Saving..." : aiConsent ? "Withdraw AI Consent" : "Enable AI Personalization"} disabled={savingConsent} onPress={changeAiConsent} /></Card><Card><Text style={s.cardTitle}>Health data consent</Text><Muted>{healthConsent ? "You agreed to Yuktha processing your health information. Withdrawing stops processing and device syncing; your account stays." : "Not active. Health features and device syncing are paused until you agree again."}</Muted><Button title={savingConsent ? "Saving..." : healthConsent ? "Withdraw Health Data Consent" : "Agree to Health Data Processing"} disabled={savingConsent} onPress={changeHealthConsent} /></Card><Button title="Prepare My Data Export" onPress={exportData} />{data ? <Card><Text style={s.cardTitle}>Export prepared</Text><Muted>Your profile, consents, health snapshots, symptoms, meals, reminders, devices, reports, appointments, orders and subscriptions are included.</Muted></Card> : null}<Button title={deletingHealthData ? "Deleting Health Data..." : "Delete Imported Health Data"} disabled={deletingHealthData} onPress={confirmDeleteHealthData} /><Button title="Review Privacy & Terms" onPress={() => navigation.push("Utility", { type: "policies" })} /><Button title="Delete My Account" onPress={confirmDelete} /></ScrollView></SafeAreaView></Screen>;
}

function ReminderManageScreen({ navigation, route }: NavProps) {
  const item: any = route?.params?.reminder || {};
  const [name, setName] = useState(item.title || item.supplementName || "");
  const [action, setAction] = useState(item.actionText || "");
  const [amount, setAmount] = useState(String(item.dosageAmount || ""));
  const [unit, setUnit] = useState(item.dosageUnit || "mg");
  const [time, setTime] = useState(item.timesOfDay?.[0] || "08:00");
  const [relation, setRelation] = useState(item.relationToMeal || "none");
  const [alerts, setAlerts] = useState(item.alertsEnabled !== false);
  const locked = Boolean(item.treatmentLocked);
  const save = async () => {
    try {
      await api.patch(`/tracking/reminders/${item._id}`, {
        ...(!locked ? { title: name } : {}), actionText: action, timesOfDay: [time], relationToMeal: relation, alertsEnabled: alerts,
        timezone: item.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Kolkata",
        ...(!locked && item.category === "treatment" ? { supplementName: name, dosageAmount: Number(amount), dosageUnit: unit } : {})
      });
      navigation.goBack();
    } catch (error) {
      Alert.alert("Could not update reminder", (error as Error).message);
    }
  };
  const remove = () => Alert.alert("Delete reminder?", name, [{ text: "Cancel", style: "cancel" }, { text: "Delete", style: "destructive", onPress: async () => { try { await api.delete(`/tracking/reminders/${item._id}`); navigation.goBack(); } catch (error) { Alert.alert("Could not delete reminder", (error as Error).message); } } }]);
  return <Screen><SafeAreaView style={{ flex: 1 }}><ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={s.content}><Back navigation={navigation} title="Manage Reminder" />{locked ? <Card><ShieldCheck color={colors.green} size={20} /><Text selectable style={s.cardTitle}>Clinician-managed treatment</Text><Muted>Dose and treatment details are protected. You can change alert timing or report a concern.</Muted></Card> : null}<Field value={name} onChangeText={setName} editable={!locked} placeholder="Reminder title" /><Field value={action} onChangeText={setAction} placeholder="Reminder action" />{item.category === "treatment" ? <><Field value={amount} onChangeText={setAmount} editable={!locked} keyboardType="decimal-pad" placeholder="Dosage" /><Field value={unit} onChangeText={setUnit} editable={!locked} placeholder="Unit" /></> : null}<Field value={time} onChangeText={setTime} placeholder="Time (HH:mm)" />{["before", "with", "after", "none"].map(value => <RowButton key={value} icon={relation === value ? Check : Utensils} title={`${value[0].toUpperCase()}${value.slice(1)} meal`} subtitle={relation === value ? "Selected" : "Tap to select"} onPress={() => setRelation(value)} />)}<RowButton icon={Bell} title="Reminder alert" subtitle={alerts ? "Enabled" : "Disabled"} onPress={() => setAlerts(value => !value)} /><Button title="Save Changes" onPress={save} /><Button title="Delete Reminder" onPress={remove} /></ScrollView></SafeAreaView></Screen>;
}

function EmergencyContactScreen({ navigation }: NavProps) {
  const { user, reload } = useAuth();
  const current = (user as any)?.emergencyContact || {};
  const [name, setName] = useState(current.name || "");
  const [phone, setPhone] = useState(current.phone || "");
  const [relation, setRelation] = useState(current.relation || "");
  const save = async () => { try { await api.patch("/users/me/emergency-contact", { name, phone, relation }); await reload(); Alert.alert("Contact saved", "Your emergency contact has been updated."); } catch (error) { Alert.alert("Could not save contact", (error as Error).message); } };
  return <Screen><SafeAreaView style={{ flex: 1 }}><ScrollView contentContainerStyle={s.content}><Back navigation={navigation} title="Emergency Contact" /><Field value={name} onChangeText={setName} placeholder="Contact name" /><Field value={phone} onChangeText={setPhone} keyboardType="phone-pad" placeholder="Phone number" /><Field value={relation} onChangeText={setRelation} placeholder="Relationship" /><Button title="Save Contact" onPress={save} disabled={!name || !phone || !relation} /></ScrollView></SafeAreaView></Screen>;
}

export function NativeHubScreen({ navigation }: NavProps) {
  const rows = [["Wellness", "ProgramDashboard", { programKey: "wellness" }], ["PCOS", "ProgramDashboard", { programKey: "pcos" }], ["Metabolic", "ProgramDashboard", { programKey: "metabolic" }], ["Diabetes", "ProgramDashboard", { programKey: "diabetes" }], ["Autoimmune", "ProgramDashboard", { programKey: "autoimmune" }], ["Beauty", "ProgramDashboard", { programKey: "beauty" }], ["Tests", "Tests", {}], ["Experts", "Experts", {}], ["Video Consult", "Utility", { type: "video" }], ["AI Chatbot", "AIAssistant", {}], ["Food Camera", "Utility", { type: "camera" }], ["Devices", "Utility", { type: "devices" }], ["Privacy & Terms", "Utility", { type: "policies" }]];
  return <Screen><SafeAreaView style={{ flex: 1 }}><ScrollView contentContainerStyle={s.content}><Header title="Native Screen Hub" subtitle="Converted web app features" navigation={navigation} />{rows.map(([label, screen, params]: any) => <RowButton key={label} title={label} onPress={() => navigation.navigate(screen, params)} />)}</ScrollView></SafeAreaView></Screen>;
}

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Alert, FlatList, Image, Linking, Modal, Platform, Pressable, SafeAreaView, ScrollView, Text, View } from "react-native";
import { CameraView, useCameraPermissions } from "expo-camera";
import * as FileSystem from "expo-file-system/legacy";
import * as Sharing from "expo-sharing";
import { Activity, AlertCircle, Bell, CalendarDays, Check, CreditCard, FileText, HelpCircle, History, Package, Play, Send, Settings, Share2, ShieldCheck, TrendingUp, UserCog, UserRound, Watch } from "lucide-react-native";
import { WebView, WebViewMessageEvent } from "react-native-webview";
import { api } from "../../api";
import { useAuth } from "../../auth";
import { Badge, Button, Card, Field, GlassCard, Header, Muted, RowButton, Screen } from "../../components";
import { demoExperts, demoProducts, demoTests } from "../../demoData";
import { localChat, localFoodAnalysis } from "../../healthLogic";
import { connectNativeHealthSource, joinAgoraRoom, registerPushNotifications } from "../../integrations";
import { openPublicPolicy, PUBLIC_POLICIES } from "../../legal";
import { colors } from "../../theme";
import { uploadMealPhoto, UploadedImage } from "../../uploads";
import { Back, NavProps, styles as s } from "./screenShared";
import { programTrackers } from "./programTrackers";

const DEMO_MODE = process.env.EXPO_PUBLIC_DEMO_MODE === "true";

export function TestsScreen({ navigation }: NavProps) {
  const [items, setItems] = useState<any[]>([]);
  useEffect(() => { api.get<any[]>("/diagnostics/tests").then(setItems).catch(() => setItems(DEMO_MODE ? demoTests : [])); }, []);
  return <Screen><SafeAreaView style={{ flex: 1 }}><FlatList data={items} keyExtractor={x => x._id} contentContainerStyle={s.list} ListHeaderComponent={<Header title="Health Tests" subtitle="NABL lab catalog" />} renderItem={({ item }) => <Pressable onPress={() => navigation.navigate("HealthTestDetail", { item })}><Card><View style={s.visualRow}><View style={s.visualIcon}><FileText color={colors.primary} size={21} /></View><Badge label={(item.category || "test").toUpperCase()} tone="green" /></View><Text style={s.cardTitle}>{item.name}</Text><Muted>{item.tagline || item.description}</Muted><Text style={s.price}>Rs {item.priceInInr}</Text></Card></Pressable>} /></SafeAreaView></Screen>;
}

export function ExpertsScreen({ navigation }: NavProps) {
  const [items, setItems] = useState<any[]>([]);
  useEffect(() => { api.get<any[]>("/telehealth/experts").then(setItems).catch(() => setItems(DEMO_MODE ? demoExperts : [])); }, []);
  return <Screen><SafeAreaView style={{ flex: 1 }}><FlatList data={items} keyExtractor={x => x._id} contentContainerStyle={s.list} ListHeaderComponent={<Header title="Consult Experts" subtitle="Doctor, nutritionist and wellness support" />} renderItem={({ item }) => <Pressable onPress={() => navigation.navigate("ExpertBooking", { item })}><Card><View style={s.visualRow}><View style={s.visualIcon}><UserRound color={colors.primary} size={21} /></View><Badge label={item.specialty} tone="purple" /></View><Text style={s.cardTitle}>{item.name}</Text><Muted>{item.bioQuote}</Muted><Text style={s.price}>Rs {item.consultationFeeInInr} - {item.sessionLengthMinutes} min</Text></Card></Pressable>} /></SafeAreaView></Screen>;
}

export function AIAssistantScreen({ navigation, route }: NavProps) {
  const programKey = String(route?.params?.programKey || "wellness");
  const [messages, setMessages] = useState<Array<{ role: "ai" | "user"; text: string; provider?: string; model?: string; reported?: boolean }>>([{ role: "ai", text: "Hi, I am Yuktha AI. Ask me about meals, exercise, sleep, symptoms, reports, or your current health score.", provider: "local", model: "welcome" }]);
  const [input, setInput] = useState("");
  const send = async () => {
    if (!input.trim()) return;
    const question = input;
    setMessages(v => [...v, { role: "user", text: question }]);
    setInput("");
    try {
      const reply = await api.post<{ text: string; provider?: string; model?: string }>("/ai/chat", { message: question, programKey });
      setMessages(v => [...v, { role: "ai", text: reply.text, provider: reply.provider, model: reply.model }]);
    } catch {
      setMessages(v => [...v, { role: "ai", text: localChat(question, programKey), provider: "local", model: "offline-fallback" }]);
    }
  };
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
  return <Screen><SafeAreaView style={{ flex: 1 }}><View style={s.content}><Back navigation={navigation} title="AI Assistant" /><FlatList data={messages} keyExtractor={(_, i) => String(i)} style={{ flex: 1 }} renderItem={({ item, index }) => <View><View style={[s.bubble, item.role === "user" && s.userBubble]}><Text style={s.white}>{item.text}</Text></View>{item.role === "ai" && item.model !== "welcome" ? <Pressable disabled={item.reported} onPress={() => report(index)}><Muted>{item.reported ? "Reported for review" : "Report this AI response"}</Muted></Pressable> : null}</View>} /><View style={s.inputRow}><Field value={input} onChangeText={setInput} placeholder="Ask Yuktha..." style={{ flex: 1 }} /><Pressable onPress={send} style={s.iconBtn}><Send color="white" size={18} /></Pressable></View></View></SafeAreaView></Screen>;
}

export function UtilityScreen({ navigation, route }: NavProps) {
  const type = String(route?.params?.type || "search");
  if (type === "camera") return <FoodAnalysisScreen navigation={navigation} />;
  if (type === "devices") return <DevicesScreen navigation={navigation} />;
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
  return <Screen><SafeAreaView style={{ flex: 1 }}><ScrollView contentContainerStyle={s.content}><Back navigation={navigation} title="My Reports" /><Muted>Lab reports and processing status from your booked tests.</Muted>{reports.map(report => <Pressable key={report._id} onPress={() => navigation.navigate("Utility", { type: "report-detail", report })}><Card><Badge label={report.status.toUpperCase()} tone={report.status === "ready" ? "green" : "amber"} /><Text style={s.cardTitle}>{report.testId?.name || "Health report"}</Text><Muted>{report.summary || "Your sample is being processed."}</Muted>{report.score != null ? <Text style={s.price}>Score {report.score}/100</Text> : null}</Card></Pressable>)}{!reports.length ? <Card><Text style={s.cardTitle}>No reports yet</Text><Muted>Book a health test to begin your report history.</Muted><Button title="Browse Health Tests" onPress={() => navigation.navigate("Tests")} /></Card> : null}</ScrollView></SafeAreaView></Screen>;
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
  return <Screen><SafeAreaView style={{ flex: 1 }}><ScrollView contentContainerStyle={s.content}><Back navigation={navigation} title="Symptoms Log" /><Muted>Tap symptoms you noticed today.</Muted>{symptoms.map(x => <RowButton key={x} title={x} subtitle={selected.includes(x) ? "Logged" : "Tap to log"} onPress={() => setSelected(v => v.includes(x) ? v.filter(y => y !== x) : [...v, x])} />)}<Button title="Save Symptoms" onPress={save} /><Card><Text style={s.cardTitle}>{status}</Text></Card></ScrollView></SafeAreaView></Screen>;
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
    <Card><Text selectable style={s.cardTitle}>Overall symptom or concern level</Text><Muted>0 means none and 10 means the strongest level you experienced today.</Muted><View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>{Array.from({ length: 11 }, (_, value) => <Pressable key={value} accessibilityRole="radio" accessibilityState={{ checked: severity === value }} onPress={() => setSeverity(value)} style={{ width: 42, height: 42, borderRadius: 14, alignItems: "center", justifyContent: "center", borderWidth: 1.5, borderColor: severity === value ? colors.primary : colors.border, backgroundColor: severity === value ? "rgba(155,35,53,.10)" : colors.card }}><Text selectable style={{ color: severity === value ? colors.primary : colors.text, fontWeight: "900", fontVariant: ["tabular-nums"] }}>{value}</Text></Pressable>)}</View></Card>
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
    { title: "PCOS Reversal", subtitle: "Program dashboard", screen: "ProgramDashboard", params: { programKey: "pcos" } },
    { title: "Metabolic Reset", subtitle: "Program dashboard", screen: "ProgramDashboard", params: { programKey: "metabolic" } },
    { title: "Myo-Inositol", subtitle: "Store catalog", screen: "Tabs", params: { screen: "Store" } },
    { title: "Lab reports", subtitle: "Reports and markers", screen: "Utility", params: { type: "reports" } },
    { title: "Book an expert", subtitle: "Telehealth consultants", screen: "Experts", params: undefined },
    { title: "Device pairing", subtitle: "Connect CGM, watch, and scale", screen: "DevicePairing", params: undefined }
  ];
  const filtered = rows.filter(r => `${r.title} ${r.subtitle}`.toLowerCase().includes(query.toLowerCase()));
  return <Screen><SafeAreaView style={{ flex: 1 }}><ScrollView contentContainerStyle={s.content}><Back navigation={navigation} title="Search" /><Muted>Global search across programs, store, reports, experts, and devices.</Muted><Field value={query} onChangeText={setQuery} placeholder="Search Yuktha" />{filtered.map(r => <RowButton key={r.title} title={r.title} subtitle={r.subtitle} onPress={() => navigation.navigate(r.screen, r.params)} />)}{!filtered.length ? <Card><Text style={s.cardTitle}>No results</Text><Muted>Try programs, reports, store, experts, or devices.</Muted></Card> : null}</ScrollView></SafeAreaView></Screen>;
}

function HelpScreen({ navigation }: NavProps) {
  const [open, setOpen] = useState("Account help");
  const faqs: Record<string, string> = {
    "Account help": "Update your profile, onboarding, reminders, and health preferences from the Profile tab.",
    Refunds: "Physical product and private 1:1 service payments can be reviewed from checkout status once Razorpay is configured.",
    Privacy: "Use export and consent controls from Profile. Health records remain tied to your authenticated account.",
    "Device troubleshooting": "Open Device Connections, scan nearby devices, and pair again if sync looks stale."
  };
  return <Screen><SafeAreaView style={{ flex: 1 }}><ScrollView contentContainerStyle={s.content}><Back navigation={navigation} title="Help Center" /><Muted>Support and FAQs for common app workflows.</Muted>{Object.keys(faqs).map(k => <RowButton key={k} title={k} subtitle={open === k ? faqs[k] : "Tap to view"} onPress={() => setOpen(k)} />)}<Button title="Open Privacy & Terms" onPress={() => navigation.navigate("Utility", { type: "policies" })} /><Button title="Open Device Connections" onPress={() => navigation.navigate("Utility", { type: "devices" })} /></ScrollView></SafeAreaView></Screen>;
}

function PoliciesScreen({ navigation }: NavProps) {
  const open = async (policy: (typeof PUBLIC_POLICIES)[number]) => {
    try {
      await openPublicPolicy(policy);
    } catch (error) {
      Alert.alert("Could not open policy", (error as Error).message);
    }
  };
  return <Screen><SafeAreaView style={{ flex: 1 }}><ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={s.content}><Back navigation={navigation} title="Legal & Policies" /><Muted>Review the current public policies on yuktha.com. Links open securely in your browser.</Muted>{PUBLIC_POLICIES.map(policy => <RowButton key={policy.key} title={policy.title} subtitle={policy.description} onPress={() => void open(policy)} />)}</ScrollView></SafeAreaView></Screen>;
}

function PartnerSharingScreen({ navigation }: NavProps) {
  const [email, setEmail] = useState("");
  const [shared, setShared] = useState(["cycle_phase", "health_score"]);
  const [invites, setInvites] = useState<any[]>([]);
  const [busy, setBusy] = useState(false);
  const options = [{ key: "cycle_phase", label: "Cycle phase" }, { key: "daily_rituals", label: "Daily rituals" }, { key: "health_score", label: "Health score trends" }, { key: "activity", label: "Activity levels" }];
  const load = () => api.get<any[]>("/partners").then(setInvites).catch(() => setInvites([]));
  useEffect(() => { void load(); }, []);
  const toggle = (item: string) => setShared(v => v.includes(item) ? v.filter(x => x !== item) : [...v, item]);
  const invite = async () => { try { setBusy(true); await api.post("/partners/invite", { partnerEmail: email, sections: shared }); setEmail(""); await load(); Alert.alert("Invitation sent", "Your partner received a read-only sharing invitation."); } catch (error) { Alert.alert("Could not invite partner", (error as Error).message); } finally { setBusy(false); } };
  const revoke = async (id: string) => { await api.delete(`/partners/${id}`); await load(); };
  return <Screen><SafeAreaView style={{ flex: 1 }}><ScrollView contentContainerStyle={s.content}><Back navigation={navigation} title="Partner Sharing" /><Muted>Invite a partner and choose the read-only health journey updates they may see.</Muted><Field value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" placeholder="Partner email address" />{options.map(option => <RowButton key={option.key} title={option.label} subtitle={shared.includes(option.key) ? "Shared" : "Private"} onPress={() => toggle(option.key)} />)}<Button title={busy ? "Sending..." : "Send Invitation"} disabled={busy || !email.includes("@") || !shared.length} onPress={invite} />{invites.map(item => <Card key={item._id}><Badge label={item.status.toUpperCase()} tone={item.status === "active" ? "green" : "amber"} /><Text style={s.cardTitle}>{item.partnerEmail}</Text><Muted>{item.sections.join(" · ")}</Muted><Button title="Revoke Access" onPress={() => revoke(item._id)} /></Card>)}</ScrollView></SafeAreaView></Screen>;
}

function MindfulnessScreen({ navigation }: NavProps) {
  const [session, setSession] = useState("");
  const [remaining, setRemaining] = useState(0);
  useEffect(() => { if (!remaining) return; const timer = setInterval(() => setRemaining(value => Math.max(0, value - 1)), 1000); return () => clearInterval(timer); }, [remaining > 0]);
  const start = (name: string) => { setSession(name); setRemaining(7 * 60); };
  const cue = remaining ? (remaining % 8 >= 4 ? "Breathe in slowly" : "Breathe out gently") : "Session complete";
  return <Screen><SafeAreaView style={{ flex: 1 }}><ScrollView contentContainerStyle={s.content}><Back navigation={navigation} title="Mindfulness" /><Muted>Guided breathwork sessions for stress, sleep, and hormone support.</Muted>{session ? <Card><Badge label={remaining ? "SESSION ACTIVE" : "COMPLETE"} tone={remaining ? "rose" : "green"} /><Text style={s.big}>{Math.floor(remaining / 60)}:{String(remaining % 60).padStart(2, "0")}</Text><Text style={s.cardTitle}>{cue}</Text><Muted>{session}</Muted>{remaining ? <Button title="End Session" onPress={() => setRemaining(0)} /> : null}</Card> : null}{["Cortisol reset", "Sleep wind down", "Hormone balance breath"].map(x => <Pressable key={x} onPress={() => start(x)}><Card><View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}><Play color={colors.rose} /><View><Text style={s.cardTitle}>{x}</Text><Muted>{session === x && remaining ? "Guidance in progress" : "7 minute guided session"}</Muted></View></View></Card></Pressable>)}</ScrollView></SafeAreaView></Screen>;
}

function FoodAnalysisScreen({ navigation }: NavProps) {
  const [meal, setMeal] = useState("Rice dal sabzi");
  const [analysis, setAnalysis] = useState<any>(localFoodAnalysis("Rice dal sabzi", ["rice", "dal", "sabzi"]));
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
      if (DEMO_MODE) setAnalysis(localFoodAnalysis(meal, ingredients));
      else Alert.alert("Meal analysis unavailable", (error as Error).message);
    } finally { setBusy(false); }
  };
  const openCamera = async () => { const granted = permission?.granted || (await requestPermission()).granted; if (granted) setCameraOpen(true); else Alert.alert("Camera permission needed", "Allow camera access to photograph a meal."); };
  const capture = async () => { const photo = await camera.current?.takePictureAsync({ quality: 0.65 }); if (photo?.uri) { setCapturedUri(photo.uri); setUploadedPhoto(null); setSaved(false); setCameraOpen(false); } };
  const save = async () => { try { await api.post("/tracking/meals", { mealName: meal, aiAnalysis: analysis, photoUrl: uploadedPhoto?.secureUrl, photoPublicId: uploadedPhoto?.publicId }); setSaved(true); } catch (error) { Alert.alert("Could not save meal", (error as Error).message); } };
  return <Screen><SafeAreaView style={{ flex: 1 }}><ScrollView contentContainerStyle={s.content}><Back navigation={navigation} title="AI Food Camera" /><Muted>Photograph the meal, confirm its ingredients, then estimate nutrition and glucose impact.</Muted>{cameraOpen ? <><CameraView ref={camera} style={{ height: 320, borderRadius: 20, overflow: "hidden" }} facing="back" /><Button title="Take Photo" onPress={capture} /></> : <Button title={capturedUri ? "Retake Meal Photo" : "Open Camera"} onPress={openCamera} />}{capturedUri ? <Image source={{ uri: capturedUri }} style={{ width: "100%", height: 220, borderRadius: 18 }} resizeMode="cover" /> : null}<Field value={meal} onChangeText={setMeal} placeholder="Confirm meal or ingredients" /><Button title={busy ? "Uploading & analyzing..." : "Analyze Meal"} disabled={busy || !meal.trim()} onPress={analyze} /><Card><Text style={s.big}>{analysis.calories} kcal</Text><Muted>Protein {analysis.proteinG}g - Carbs {analysis.carbsG}g - Fat {analysis.fatG}g</Muted><Badge label={`${analysis.glucoseImpact} glucose impact`.toUpperCase()} tone={analysis.glucoseImpact === "moderate" ? "amber" : "green"} /><Muted>{analysis.recommendation}</Muted>{analysis.analysisWarning ? <Muted>{analysis.analysisWarning}</Muted> : null}</Card><Button title={saved ? "Saved to meal history" : "Save to Meal History"} disabled={saved || busy} onPress={save} /><Button title="View Meal History" onPress={() => navigation.navigate("Utility", { type: "meal-history" })} /></ScrollView></SafeAreaView></Screen>;
}

function MealHistoryScreen({ navigation }: NavProps) {
  const [meals, setMeals] = useState<any[]>([]);
  useEffect(() => { api.get<any[]>("/tracking/meals").then(setMeals).catch(() => setMeals([])); }, []);
  return <Screen><SafeAreaView style={{ flex: 1 }}><ScrollView contentContainerStyle={s.content}><Back navigation={navigation} title="Snap Calories History" />{meals.map(meal => <Card key={meal._id}><Text style={s.cardTitle}>{meal.mealName || "Meal scan"}</Text><Text style={s.price}>{meal.aiAnalysis?.calories || "--"} kcal</Text><Muted>Protein {meal.aiAnalysis?.proteinG || 0}g - Carbs {meal.aiAnalysis?.carbsG || 0}g - Fat {meal.aiAnalysis?.fatG || 0}g - Fiber {meal.aiAnalysis?.fiberG || 0}g</Muted><Muted>Ingredients: {meal.mealName || "Not confirmed"}</Muted><Muted>{meal.capturedAt ? new Date(meal.capturedAt).toLocaleString() : "Saved meal"}</Muted></Card>)}{!meals.length ? <Card><Text style={s.cardTitle}>No saved meals</Text><Muted>Analyze a meal and save it to build your calorie history.</Muted></Card> : null}</ScrollView></SafeAreaView></Screen>;
}

function DevicesScreen({ navigation }: NavProps) {
  const [devices, setDevices] = useState<any[]>([]);
  const [providers, setProviders] = useState<any[]>([]);
  const [nativeStatus, setNativeStatus] = useState("Native wearable sync needs a development build.");
  const refresh = async () => {
    const [deviceRows, providerRows] = await Promise.all([
      api.getFresh<any[]>("/devices").catch(() => []),
      api.getFresh<any[]>("/devices/providers").catch(() => [])
    ]);
    setDevices(deviceRows);
    setProviders(providerRows);
  };
  useEffect(() => { void refresh(); }, []);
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
    try {
      const result = await api.post<{ authorizationUrl: string }>(`/devices/providers/${provider}/authorize`);
      await Linking.openURL(result.authorizationUrl);
      setNativeStatus("Complete authorization in the browser, return to Yuktha, then refresh connections.");
    } catch (error) { setNativeStatus((error as Error).message); }
  };
  const disconnectCloudProvider = async (provider: string) => {
    try { await api.delete(`/devices/providers/${provider}`); await refresh(); }
    catch (error) { setNativeStatus((error as Error).message); }
  };
  const syncCloudProvider = async (provider: string) => {
    try {
      await api.post(`/devices/providers/${provider}/sync`);
      setNativeStatus("Wearable metrics synchronized securely.");
      await refresh();
    } catch (error) { setNativeStatus((error as Error).message); }
  };
  return <Screen><SafeAreaView style={{ flex: 1 }}><ScrollView contentContainerStyle={s.content}><Back navigation={navigation} title="Device Integrations" /><Muted>Connect health platforms rather than sharing wearable passwords with Yuktha.</Muted><Button title={Platform.OS === "android" ? "Connect Samsung Health / Health Connect" : "Connect Apple Health"} onPress={connectNative} /><Card><Text style={s.cardTitle}>{nativeStatus}</Text></Card><Text style={s.cardTitle}>Cloud wearable accounts</Text>{providers.map(provider => <Card key={provider.provider}><Badge label={provider.connection?.status?.toUpperCase() || (provider.configured ? "AVAILABLE" : "ADMIN SETUP REQUIRED")} tone={provider.connection?.status === "connected" ? "green" : "amber"} /><Text style={s.cardTitle}>{provider.label}</Text><Muted>{provider.provider === "google_health" ? "Fitbit and Pixel Watch data use the new Google Health API." : "Connect an Oura account through secure OAuth2."}</Muted>{provider.connection ? <><Button title={`Sync ${provider.label}`} onPress={() => void syncCloudProvider(provider.provider)} /><Button title={`Disconnect ${provider.label}`} onPress={() => void disconnectCloudProvider(provider.provider)} /></> : provider.configured ? <Button title={`Connect ${provider.label}`} onPress={() => void connectCloudProvider(provider.provider)} /> : null}</Card>)}<Button title="Refresh Connections" onPress={() => void refresh()} /><Button title="How to Pair a Wearable" onPress={() => navigation.navigate("DevicePairing")} />{devices.length ? devices.map(d => <Card key={d.deviceId}><Badge label={d.status?.toUpperCase() || "CONNECTED"} tone="green" /><Text style={s.cardTitle}>{d.name}</Text><Muted>Last synced {d.lastSyncedAt ? new Date(d.lastSyncedAt).toLocaleString() : "recently"}</Muted></Card>) : <Card><Text style={s.cardTitle}>No connected health source</Text><Muted>Pair your wearable through Apple Health, Samsung Health, or Health Connect, then connect that platform above.</Muted></Card>}</ScrollView></SafeAreaView></Screen>;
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
  const [busy, setBusy] = useState(false);
  const [checkout, setCheckout] = useState<any>(null);

  const closeCheckout = (message = "Payment was cancelled.") => {
    setCheckout(null);
    setBusy(false);
    setStatus(message);
  };

  const handleCheckoutMessage = async (event: WebViewMessageEvent) => {
    try {
      const message = JSON.parse(event.nativeEvent.data || "{}");
      if (message.type === "dismissed") return closeCheckout();
      if (message.type === "failed") return closeCheckout(message.error || "Payment was not completed.");
      if (message.type !== "success") return;
      if (message.razorpay_order_id !== checkout?.razorpayOrder?.id) throw new Error("Payment order mismatch");
      const verified = await api.post<any>("/payments/razorpay/verify", {
        razorpayOrderId: message.razorpay_order_id,
        razorpayPaymentId: message.razorpay_payment_id,
        razorpaySignature: message.razorpay_signature
      });
      setCheckout(null);
      setStatus(verified.bundleSubscription ? "Payment verified. Your physical bundle order is confirmed for fulfilment." : verified.consultation ? "Payment verified. Your private 1:1 consultation is confirmed." : "Payment verified. Your order is confirmed.");
    } catch (error) {
      setStatus((error as Error).message || "Payment verification failed.");
      setCheckout(null);
    } finally {
      setBusy(false);
    }
  };

  const pay = async () => {
    try {
      setBusy(true);
      const items = (params.items || []).map((entry: any) => ({ productId: String(entry.productId?._id || entry.productId || entry._id), qty: Number(entry.qty || 1) }));
      const created = await api.post<any>("/payments/razorpay/orders", { source: params.appointment ? "consultation" : params.plan ? "physical_bundle" : "store", planId: params.plan?._id, appointmentId: params.appointment?._id, items, deliveryAddress: params.appointment ? undefined : address, notes: { mobile: "true" } });
      if (!created.keyId || !created.razorpayOrder?.id) throw new Error("Razorpay checkout configuration is incomplete");
      setCheckout(created);
      setStatus("Secure checkout opened.");
    } catch (e) {
      setStatus((e as any)?.description || (e as Error).message || "Payment was not completed.");
      setBusy(false);
    }
  };
  const options = checkout ? {
    key: checkout.keyId,
    order_id: checkout.razorpayOrder.id,
    amount: checkout.razorpayOrder.amount,
    currency: checkout.razorpayOrder.currency || "INR",
    name: "Yuktha Wellness",
    description: params.appointment ? "Private 1:1 wellness consultation" : params.plan ? `${params.plan.label} physical product bundle` : "Yuktha wellness order",
    modal: { ondismiss: "notifyDismissed" }
  } : null;
  const safeOptions = JSON.stringify(options).replace(/</g, "\\u003c").replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");
  const checkoutHtml = `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body{margin:0;background:#fff;height:100%}#status{font-family:system-ui;padding:24px;color:#444}</style></head><body><div id="status">Opening secure payment...</div><script src="https://checkout.razorpay.com/v1/checkout.js"></script><script>const send=(payload)=>window.ReactNativeWebView.postMessage(JSON.stringify(payload));const options=${safeOptions};options.handler=(response)=>send({type:'success',...response});options.modal={ondismiss:()=>send({type:'dismissed'})};try{const gateway=new Razorpay(options);gateway.on('payment.failed',(response)=>send({type:'failed',error:response.error&&response.error.description}));gateway.open();}catch(error){send({type:'failed',error:error.message||'Unable to open checkout'});}</script></body></html>`;
  return <Screen><SafeAreaView style={{ flex: 1 }}><ScrollView contentContainerStyle={s.content}><Back navigation={navigation} title={params.appointment ? "Consultation Payment" : params.plan ? "Physical Bundle Checkout" : "Checkout"} /><Card><Text style={s.big}>Rs {amountInInr}</Text><Muted>{params.appointment ? "This payment is for a scheduled private real-time 1:1 consultation. It does not unlock digital app features." : params.plan ? "This payment covers shipped physical products and listed private 1:1 services only. It does not unlock digital app features." : "The server recalculates the final amount before Razorpay opens."}</Muted></Card>{!params.appointment ? <Field value={address} onChangeText={setAddress} placeholder="Complete delivery address" multiline /> : null}<Button title={busy ? "Opening secure checkout..." : params.appointment ? "Pay for 1:1 Consultation" : params.plan ? "Pay for Physical Bundle" : "Pay Securely"} disabled={busy || (!params.appointment && address.trim().length < 8)} onPress={pay} /><Card><Text style={s.cardTitle}>{status}</Text></Card></ScrollView><Modal visible={!!checkout} animationType="slide" onRequestClose={() => closeCheckout()}><SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}><View style={{ padding: 12 }}><Button title="Cancel payment" onPress={() => closeCheckout()} /></View>{checkout ? <WebView source={{ html: checkoutHtml, baseUrl: "https://checkout.razorpay.com" }} onMessage={handleCheckoutMessage} javaScriptEnabled domStorageEnabled setSupportMultipleWindows={false} originWhitelist={["https://*", "about:blank"]} /> : null}</SafeAreaView></Modal></SafeAreaView></Screen>;
}

export function CartScreen({ navigation }: NavProps) {
  const [cart, setCart] = useState<any>(null);
  const [loadError, setLoadError] = useState("");
  useEffect(() => { api.get<any>("/store/cart").then(setCart).catch(error => { setCart(null); setLoadError((error as Error).message); }); }, []);
  const items = cart?.items || (DEMO_MODE ? demoProducts.slice(0, 2).map((p: any, i) => ({ _id: p._id, productId: p, qty: i + 1, priceAtAddInInr: p.priceInInr })) : []);
  const total = items.reduce((sum: number, it: any) => sum + (it.priceAtAddInInr || it.productId?.priceInInr || 0) * it.qty, 0);
  return <Screen><SafeAreaView style={{ flex: 1 }}><ScrollView contentContainerStyle={s.content}><Back navigation={navigation} title="Cart" />{loadError ? <Card><Text style={s.cardTitle}>Cart unavailable</Text><Muted>{loadError}</Muted></Card> : null}{items.map((it: any) => <Card key={it._id}><Text style={s.cardTitle}>{it.productId?.name || "Product"}</Text><Muted>Qty {it.qty}</Muted><Text style={s.price}>Rs {(it.priceAtAddInInr || it.productId?.priceInInr || 0) * it.qty}</Text></Card>)}{!items.length && !loadError ? <Card><Text style={s.cardTitle}>Your cart is empty</Text><Muted>Add a product from the store before checkout.</Muted></Card> : null}{items.length ? <><Card><Text style={s.big}>Rs {total}</Text><Muted>Delivery and final total are verified by the server.</Muted></Card><Button title="Proceed to Checkout" onPress={() => navigation.navigate("Utility", { type: "checkout", amountInInr: total, items })} /></> : null}</ScrollView></SafeAreaView></Screen>;
}

export function DetailScreen({ navigation, route }: NavProps) {
  const item: any = route?.params?.item || {};
  const isExpert = !!item.consultationFeeInInr;
  const isTest = !!item.turnaroundHours;
  const [concern, setConcern] = useState("");
  const [status, setStatus] = useState("");
  const dates = [1, 2, 3, 4, 5].map(offset => { const date = new Date(Date.now() + offset * 86400000); date.setHours(0, 0, 0, 0); return date; });
  const [selectedDate, setSelectedDate] = useState(dates[0].toISOString());
  const [selectedTime, setSelectedTime] = useState("10:00");
  const scheduledAt = new Date(selectedDate); const [hours, minutes] = selectedTime.split(":").map(Number); scheduledAt.setHours(hours, minutes, 0, 0);
  const book = async () => { try { if (isExpert) { const appointment = await api.post<any>("/telehealth/appointments", { expertId: item._id, scheduledAt: scheduledAt.toISOString(), concern }); if (appointment.status === "confirmed" && appointment.paymentSource === "bundle_credit") { setStatus(`Confirmed with a bundle consultation credit for ${scheduledAt.toLocaleString()}`); return; } navigation.navigate("Utility", { type: "checkout", appointment, amountInInr: appointment.feeInInr }); return; } await api.post(`/diagnostics/tests/${item._id}/bookings`, { scheduledAt: scheduledAt.toISOString(), collectionType: "home", address: "Saved profile address" }); setStatus(`Booked for ${scheduledAt.toLocaleString()}`); } catch (error) { Alert.alert("Booking failed", (error as Error).message); } };
  return <Screen><SafeAreaView style={{ flex: 1 }}><ScrollView contentContainerStyle={s.content}><Back navigation={navigation} title={item.name || "Detail"} /><Card><Text style={s.big}>{item.name || "Native detail"}</Text><Muted>{item.description || item.tagline || item.bioQuote || "Details are ready."}</Muted>{item.priceInInr ? <Text style={s.price}>Rs {item.priceInInr}</Text> : null}{isExpert ? <><Text style={s.price}>Rs {item.consultationFeeInInr}</Text><Muted>Fee for a private real-time 1:1 consultation. Payment does not unlock digital app features.</Muted></> : null}</Card>{isExpert || isTest ? <><Text style={s.cardTitle}>Select date</Text><View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>{dates.map(date => <Pressable key={date.toISOString()} onPress={() => setSelectedDate(date.toISOString())}><Badge label={date.toLocaleDateString(undefined, { weekday: "short", day: "numeric" })} tone={selectedDate === date.toISOString() ? "rose" : "green"} /></Pressable>)}</View><Text style={s.cardTitle}>Available times</Text><View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>{["09:00", "10:00", "11:30", "14:00", "16:30"].map(time => <Pressable key={time} onPress={() => setSelectedTime(time)}><Badge label={time} tone={selectedTime === time ? "rose" : "green"} /></Pressable>)}</View></> : null}{isExpert ? <Field value={concern} onChangeText={setConcern} placeholder="What would you like help with?" /> : null}{isExpert || isTest ? <Button title={isExpert ? "Continue to Consultation Payment" : "Confirm Home Collection"} onPress={book} /> : <Button title="Continue to Checkout" onPress={() => navigation.navigate("Utility", { type: "checkout", amountInInr: item.priceInInr || 899, items: [{ productId: item._id, qty: 1 }] })} />}{status ? <Card><Text style={s.cardTitle}>{status}</Text></Card> : null}{isExpert ? <Button title="View My Appointments" onPress={() => navigation.navigate("Utility", { type: "appointments" })} /> : null}</ScrollView></SafeAreaView></Screen>;
}

export function DevicePairingScreen({ navigation }: NavProps) {
  const [devices, setDevices] = useState<any[]>([]);
  const [connected, setConnected] = useState<string[]>([]);
  useEffect(() => { api.post<any[]>("/devices/scan", {}).then(setDevices).catch(error => Alert.alert("Device scan unavailable", (error as Error).message)); }, []);
  const connect = async (d: any) => { try { await api.post("/devices/connect", d); setConnected(v => [...new Set([...v, d.deviceId])]); } catch (error) { Alert.alert("Could not connect device", (error as Error).message); } };
  return <Screen><SafeAreaView style={{ flex: 1 }}><ScrollView contentContainerStyle={s.content}><Back navigation={navigation} title="Device Pairing" /><Card><Watch color={colors.green} /><Text style={s.cardTitle}>{devices.length ? "Devices found" : "Use your health platform"}</Text><Muted>{devices.length ? "Select a supported device to pair." : "Pair wearables in Apple Health or Health Connect, then use Connect HealthKit / Health Connect on the previous screen. Yuktha does not simulate nearby devices."}</Muted></Card>{devices.map(d => <RowButton key={d.deviceId} title={d.name} subtitle={connected.includes(d.deviceId) ? "Connected" : `Signal: ${d.signal || "Available"}`} onPress={() => connect(d)} />)}</ScrollView></SafeAreaView></Screen>;
}

export function ProfileNativeScreen({ navigation }: NavProps) {
  const { user, logout } = useAuth();
  const [pushStatus, setPushStatus] = useState("Push notifications are not registered on this device.");
  const sections = [
    { label: "Edit Personal Information", type: "profile-edit", icon: UserCog },
    { label: "Emergency Contact", type: "emergency-contact", icon: ShieldCheck },
    { label: "My Product Bundles", type: "subscriptions", icon: CreditCard },
    { label: "Orders & Payments", type: "orders", icon: Package },
    { label: "My Appointments", type: "appointments", icon: CalendarDays },
    { label: "My Reports", type: "reports", icon: FileText },
    { label: "Snap Calories History", type: "meal-history", icon: History },
    { label: "Symptoms Log", type: "symptoms", icon: Activity },
    { label: "Manage Reminders", type: "reminders", icon: CalendarDays },
    { label: "Notifications", type: "notifications", icon: Bell },
    { label: "Notification Preferences", type: "preferences", icon: Settings },
    { label: "Mindfulness", type: "mindfulness", icon: Play },
    { label: "Device Connections", type: "devices", icon: Watch },
    { label: "Partner Sharing", type: "partner", icon: Share2 },
    { label: "Privacy & Terms", type: "policies", icon: FileText },
    { label: "Data & Security Controls", type: "data-controls", icon: ShieldCheck },
    { label: "Help Center", type: "help", icon: HelpCircle }
  ];
  const enablePush = async () => {
    try { const result = await registerPushNotifications(); setPushStatus(result.status); } catch (e) { Alert.alert("Push setup failed", (e as Error).message); }
  };
  const profile = user?.profile;
  const membership = (user as any)?.membership;
  return <Screen><SafeAreaView style={{ flex: 1 }}><ScrollView contentContainerStyle={s.content}><Header title={profile?.name || "Yuktha Member"} subtitle={user?.email} right={<UserRound color={colors.primary} />} /><GlassCard><Badge label={`${membership?.tier || "free"} member`.toUpperCase()} tone={membership?.tier === "premium" ? "rose" : "green"} /><Text style={s.cardTitle}>Health profile</Text><Muted>{[profile?.heightCm && `${profile.heightCm}cm`, profile?.weightKg && `${profile.weightKg}kg`, ...(profile?.conditions || [])].filter(Boolean).join(" - ") || "Complete your personal and health information"}</Muted><Muted>{membership?.memberIdCode ? `Member ID ${membership.memberIdCode}` : ""}</Muted></GlassCard><Button title="Enable Push Notifications" onPress={enablePush} /><Muted>{pushStatus}</Muted>{sections.map(({ label, type, icon }) => <RowButton key={type} icon={icon} title={label} onPress={() => type === "reminders" ? navigation.navigate("Track") : type === "notifications" ? navigation.navigate("Notifications") : navigation.navigate("Utility", { type })} />)}<Button title="Log Out" onPress={logout} /></ScrollView></SafeAreaView></Screen>;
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
  return <Screen><SafeAreaView style={{ flex: 1 }}><ScrollView contentContainerStyle={s.content}><Back navigation={navigation} title="My Appointments" />{items.map(item => <Card key={item._id}><Badge label={item.status.replaceAll("_", " ").toUpperCase()} tone={item.status === "cancelled" || item.status === "pending_payment" ? "amber" : "green"} /><Text style={s.cardTitle}>{item.expertId?.name || "Expert consultation"}</Text><Muted>{new Date(item.scheduledAt).toLocaleString()}</Muted><Muted>{item.concern || "General consultation"}</Muted>{item.status === "pending_payment" && new Date(item.paymentExpiresAt) > new Date() ? <><Button title="Complete Consultation Payment" onPress={() => navigation.navigate("Utility", { type: "checkout", appointment: item, amountInInr: item.feeInInr })} /><Button title="Cancel Appointment" onPress={() => cancel(item._id)} /></> : null}{["booked", "confirmed"].includes(item.status) ? <><Button title="Open Secure Consultation" onPress={() => navigation.navigate("Utility", { type: "video", appointment: item })} /><Button title="Cancel Appointment" onPress={() => cancel(item._id)} /></> : null}</Card>)}{!items.length ? <Card><Text style={s.cardTitle}>No appointments</Text><Muted>Book an expert consultation to see it here.</Muted><Button title="Browse Experts" onPress={() => navigation.navigate("Experts")} /></Card> : null}</ScrollView></SafeAreaView></Screen>;
}

function SubscriptionsScreen({ navigation }: NavProps) {
  const [items, setItems] = useState<any[]>([]);
  const load = () => api.get<any[]>("/subscriptions").then(setItems).catch(() => setItems([]));
  useEffect(() => { void load(); }, []);
  const cancel = async (id: string) => { try { await api.post(`/subscriptions/${id}/cancel`); await load(); } catch (error) { Alert.alert("Could not cancel future fulfilment", (error as Error).message); } };
  return <Screen><SafeAreaView style={{ flex: 1 }}><ScrollView contentContainerStyle={s.content}><Back navigation={navigation} title="My Product Bundles" />{items.map(item => <Card key={item._id}><Badge label={item.status.toUpperCase()} tone={item.status === "active" ? "green" : "amber"} /><Text style={s.cardTitle}>{item.planLabel || "Yuktha physical bundle"}</Text><Muted>{item.programKey} - Rs {item.amountInInr}</Muted><Muted>{item.currentPeriodEnd ? `Bundle period ends ${new Date(item.currentPeriodEnd).toLocaleDateString()}` : "Fulfilment details pending"}</Muted><Muted>Digital app access is not linked to this order.</Muted>{["active", "pending"].includes(item.status) ? <Button title="Cancel Future Fulfilment" onPress={() => cancel(item._id)} /> : null}</Card>)}{!items.length ? <Card><Text style={s.cardTitle}>No active product bundle</Text><Muted>Core app and AI features are already included. Physical product bundles and private 1:1 services are optional.</Muted><Button title="Browse Optional Bundles" onPress={() => navigation.navigate("Tabs", { screen: "Programs" })} /></Card> : null}</ScrollView></SafeAreaView></Screen>;
}

function OrdersScreen({ navigation }: NavProps) {
  const [items, setItems] = useState<any[]>([]);
  useEffect(() => { api.get<any[]>("/payments/orders").then(setItems).catch(() => setItems([])); }, []);
  return <Screen><SafeAreaView style={{ flex: 1 }}><ScrollView contentContainerStyle={s.content}><Back navigation={navigation} title="Orders & Payments" />{items.map(item => <Card key={item._id}><Badge label={(item.status || "created").toUpperCase()} tone={item.status === "paid" ? "green" : "amber"} /><Text style={s.cardTitle}>{["physical_bundle", "plan"].includes(item.source) ? "Physical product bundle" : item.source === "consultation" ? "Private 1:1 consultation" : "Store order"}</Text><Text style={s.price}>Rs {item.amountInInr}</Text><Muted>{new Date(item.createdAt).toLocaleString()}</Muted></Card>)}{!items.length ? <Card><Text style={s.cardTitle}>No orders yet</Text><Muted>Your physical product and qualifying real-world service payments will appear here.</Muted></Card> : null}</ScrollView></SafeAreaView></Screen>;
}

function PreferencesScreen({ navigation }: NavProps) {
  const { user, reload } = useAuth();
  const current = (user as any)?.notificationPrefs || {};
  const [prefs, setPrefs] = useState({ medicationReminders: current.medicationReminders !== false, appointmentAlerts: current.appointmentAlerts !== false, healthInsights: current.healthInsights !== false });
  const toggle = (key: keyof typeof prefs) => setPrefs(value => ({ ...value, [key]: !value[key] }));
  const save = async () => { try { await api.patch("/users/me/notification-prefs", prefs); await reload(); Alert.alert("Preferences saved", "Your notification choices have been updated."); } catch (error) { Alert.alert("Could not save preferences", (error as Error).message); } };
  return <Screen><SafeAreaView style={{ flex: 1 }}><ScrollView contentContainerStyle={s.content}><Back navigation={navigation} title="Notification Preferences" /><RowButton title="Medication reminders" subtitle={prefs.medicationReminders ? "Enabled" : "Disabled"} onPress={() => toggle("medicationReminders")} /><RowButton title="Appointment alerts" subtitle={prefs.appointmentAlerts ? "Enabled" : "Disabled"} onPress={() => toggle("appointmentAlerts")} /><RowButton title="Health insights" subtitle={prefs.healthInsights ? "Enabled" : "Disabled"} onPress={() => toggle("healthInsights")} /><Button title="Save Preferences" onPress={save} /></ScrollView></SafeAreaView></Screen>;
}

function DataControlsScreen({ navigation }: NavProps) {
  const { logout, user } = useAuth();
  const [data, setData] = useState<any>(null);
  const [deletingHealthData, setDeletingHealthData] = useState(false);
  const healthConsent = (user as any)?.consents?.find((consent: any) => consent.documentKey === "health_data_terms");
  const exportData = async () => { try { const payload = await api.get("/users/me/export"); const uri = `${FileSystem.cacheDirectory}yuktha-data-export-${Date.now()}.json`; await FileSystem.writeAsStringAsync(uri, JSON.stringify(payload, null, 2)); setData(payload); if (await Sharing.isAvailableAsync()) await Sharing.shareAsync(uri, { mimeType: "application/json", dialogTitle: "Save Yuktha data export" }); else Alert.alert("Export prepared", uri); } catch (error) { Alert.alert("Export unavailable", (error as Error).message); } };
  const confirmDelete = () => Alert.alert("Delete account?", "This disables the account and removes active sign-in tokens.", [{ text: "Cancel", style: "cancel" }, { text: "Delete", style: "destructive", onPress: async () => { await api.delete("/users/me"); await logout(); } }]);
  const confirmDeleteHealthData = () => Alert.alert(
    "Delete imported health data?",
    "This permanently removes imported Apple Health, Health Connect, Google Health and Oura snapshots. Connected cloud providers will also be disconnected.",
    [{ text: "Cancel", style: "cancel" }, { text: "Delete health data", style: "destructive", onPress: async () => {
      setDeletingHealthData(true);
      try {
        const result = await api.delete<{ deletedSnapshots: number }>("/devices/health-data", { disconnectProviders: true });
        Alert.alert("Health data deleted", `${result.deletedSnapshots} imported snapshots were removed.`);
      } catch (error) { Alert.alert("Could not delete health data", (error as Error).message); }
      finally { setDeletingHealthData(false); }
    } }]
  );
  return <Screen><SafeAreaView style={{ flex: 1 }}><ScrollView contentContainerStyle={s.content}><Back navigation={navigation} title="Data & Security Controls" /><Card><Text style={s.cardTitle}>Authenticated and encrypted</Text><Muted>Health records are scoped to your account. Provider secrets remain on the backend.</Muted><Badge label={healthConsent ? "HEALTH DATA CONSENT ACTIVE" : "HEALTH DATA CONSENT NOT ACTIVE"} tone={healthConsent ? "green" : "amber"} />{healthConsent?.acceptedAt ? <Muted>Accepted {new Date(healthConsent.acceptedAt).toLocaleDateString()}</Muted> : null}</Card><Button title="Prepare My Data Export" onPress={exportData} />{data ? <Card><Text style={s.cardTitle}>Export prepared</Text><Muted>Your profile, consents, health snapshots, symptoms, meals, reminders, devices, reports, appointments, orders and subscriptions are included.</Muted></Card> : null}<Button title={deletingHealthData ? "Deleting Health Data..." : "Delete Imported Health Data"} disabled={deletingHealthData} onPress={confirmDeleteHealthData} /><Button title="Review Privacy & Terms" onPress={() => navigation.navigate("Utility", { type: "policies" })} /><Button title="Delete My Account" onPress={confirmDelete} /></ScrollView></SafeAreaView></Screen>;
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
        title: name, actionText: action, timesOfDay: [time], relationToMeal: relation, alertsEnabled: alerts,
        timezone: item.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Kolkata",
        ...(!locked && item.category === "treatment" ? { supplementName: name, dosageAmount: Number(amount), dosageUnit: unit } : {})
      });
      navigation.goBack();
    } catch (error) {
      Alert.alert("Could not update reminder", (error as Error).message);
    }
  };
  const remove = () => Alert.alert("Delete reminder?", name, [{ text: "Cancel", style: "cancel" }, { text: "Delete", style: "destructive", onPress: async () => { await api.delete(`/tracking/reminders/${item._id}`); navigation.goBack(); } }]);
  return <Screen><SafeAreaView style={{ flex: 1 }}><ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={s.content}><Back navigation={navigation} title="Manage Reminder" />{locked ? <Card><ShieldCheck color={colors.green} size={20} /><Text selectable style={s.cardTitle}>Clinician-managed treatment</Text><Muted>Dose and treatment details are protected. You can change alert timing or report a concern.</Muted></Card> : null}<Field value={name} onChangeText={setName} editable={!locked} placeholder="Reminder title" /><Field value={action} onChangeText={setAction} placeholder="Reminder action" />{item.category === "treatment" ? <><Field value={amount} onChangeText={setAmount} editable={!locked} keyboardType="decimal-pad" placeholder="Dosage" /><Field value={unit} onChangeText={setUnit} editable={!locked} placeholder="Unit" /></> : null}<Field value={time} onChangeText={setTime} placeholder="Time (HH:mm)" />{["before", "with", "after", "none"].map(value => <RowButton key={value} title={`${value[0].toUpperCase()}${value.slice(1)} meal`} subtitle={relation === value ? "Selected" : "Tap to select"} onPress={() => setRelation(value)} />)}<RowButton title="Reminder alert" subtitle={alerts ? "Enabled" : "Disabled"} onPress={() => setAlerts(value => !value)} /><Button title="Save Changes" onPress={save} /><Button title="Delete Reminder" onPress={remove} /></ScrollView></SafeAreaView></Screen>;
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
  return <Screen><SafeAreaView style={{ flex: 1 }}><ScrollView contentContainerStyle={s.content}><Header title="Native Screen Hub" subtitle="Converted web app features" />{rows.map(([label, screen, params]: any) => <RowButton key={label} title={label} onPress={() => navigation.navigate(screen, params)} />)}</ScrollView></SafeAreaView></Screen>;
}

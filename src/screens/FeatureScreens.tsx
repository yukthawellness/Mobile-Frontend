import React, { useEffect, useMemo, useState } from "react";
import { Alert, FlatList, Pressable, SafeAreaView, ScrollView, StyleSheet, Text, View } from "react-native";
import { Bell, Camera, Check, ChevronLeft, HeartPulse, Lock, Plus, Shield, Sparkles } from "lucide-react-native";
import { api } from "../api";
import { useAuth } from "../auth";
import { Badge, Button, Card, Field, GlassCard, Header, Muted, Screen, Title } from "../components";
import { demoNotifications, demoPrograms } from "../demoData";
import { colors, spacing } from "../theme";
import { openPublicPolicy, PUBLIC_POLICIES } from "../legal";

const DEMO_MODE = process.env.EXPO_PUBLIC_DEMO_MODE === "true";

const initialProfile = {
  name: "", age: "28", gender: "Female", height: "163", weight: "79",
  goals: [] as string[], activity: "", sleep: "", conditions: [] as string[],
  onMedication: null as null | boolean, medications: [] as string[],
  water: "", stress: "", diet: "", cycleRegularity: ""
};

const stepMeta = [
  ["Privacy", "Your privacy, our promise."],
  ["Welcome", "Let's build your personal health profile."],
  ["Name", "What should we call you?"],
  ["Age", "How old are you?"],
  ["Gender", "Which best describes you?"],
  ["Height", "How tall are you?"],
  ["Weight", "What is your current weight?"],
  ["Goals", "What are your top goals?"],
  ["Activity", "How active are you?"],
  ["Sleep", "How much do you sleep?"],
  ["Conditions", "Select health conditions."],
  ["Medication", "Any current medication?"],
  ["Water", "Daily water intake."],
  ["Stress", "Stress level."],
  ["Diet", "Preferred diet."],
  ["Women's Health", "Cycle health context."],
  ["Analysis", "Creating your AI health profile."]
];

export function OnboardingScreen() {
  const { user, reload } = useAuth();
  const [step, setStep] = useState(0);
  const [form, setForm] = useState({ ...initialProfile, name: user?.profile?.name || "" });
  const [accepted, setAccepted] = useState(false);
  const [aiAccepted, setAiAccepted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [analysisStep, setAnalysisStep] = useState(0);
  const total = stepMeta.length;

  useEffect(() => {
    if (step !== total - 1) return;
    const t = setInterval(() => setAnalysisStep(v => Math.min(v + 1, 6)), 650);
    return () => clearInterval(t);
  }, [step, total]);

  const save = async () => {
    try {
      setBusy(true);
      await api.patch("/users/me", {
        name: form.name,
        gender: form.gender.toLowerCase() === "female" ? "female" : form.gender.toLowerCase() === "male" ? "male" : "other",
        heightCm: Number(form.height),
        weightKg: Number(form.weight),
        goals: form.goals,
        onboarding: {
          completed: true,
          age: Number(form.age),
          activity: form.activity,
          sleepHours: Number(form.sleep.replace(/[^\d.]/g, "")) || undefined,
          conditions: form.conditions,
          onMedication: form.onMedication,
          medications: form.medications,
          waterLitres: form.water,
          stressLevel: form.stress,
          diet: form.diet,
          cycleRegularity: form.cycleRegularity,
          aiAlgorithms: "local-health-engine-v1"
        }
      });
      await api.patch("/users/me/conditions", { conditions: form.conditions });
      await api.post("/auth/consent", { documentKey: "privacy_policy", version: "2026-07-10" });
      await api.post("/auth/consent", { documentKey: "health_data_terms", version: "2026-07-10" });
      if (aiAccepted) await api.post("/auth/consent", { documentKey: "ai_health_personalization", version: "2026-07-10" });
      await reload();
    } catch (e) {
      Alert.alert("Could not save profile", (e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const next = () => {
    if (step === total - 1) return save();
    setStep(s => s + 1);
  };
  const back = () => setStep(s => Math.max(0, s - 1));
  const valid = useMemo(() => {
    if (step === 0) return accepted;
    if (step === 2) return form.name.trim().length > 1;
    if (step === 3) return Number(form.age) >= 13;
    if (step === 4) return !!form.gender;
    if (step === 5) return Number(form.height) > 80;
    if (step === 6) return Number(form.weight) > 20;
    if (step === 7) return form.goals.length > 0;
    if (step === 8) return !!form.activity;
    if (step === 9) return !!form.sleep;
    if (step === 10) return form.conditions.length > 0;
    if (step === 11) return form.onMedication !== null;
    if (step === 12) return !!form.water;
    if (step === 13) return !!form.stress;
    if (step === 14) return !!form.diet;
    if (step === 15) return form.gender !== "Female" || !!form.cycleRegularity;
    return true;
  }, [accepted, form, step]);

  return <Screen><SafeAreaView style={{ flex: 1 }}><View style={s.wrap}>
    <View>
      <View style={s.progressRow}>{stepMeta.map((_, i) => <View key={i} style={[s.dot, i <= step && s.dotActive]} />)}</View>
      <Muted>STEP {step + 1} OF {total}</Muted>
    </View>
    <ScrollView contentContainerStyle={s.stepBody}>{renderStep(step, form, setForm, accepted, setAccepted, aiAccepted, setAiAccepted, analysisStep)}</ScrollView>
    <View style={s.actions}>{step > 0 ? <Pressable onPress={back} style={s.back}><ChevronLeft color={colors.text} size={18} /><Text style={s.white}>Back</Text></Pressable> : null}<View style={{ flex: 1 }}><Button title={busy ? "Saving..." : step === total - 1 ? "View My Dashboard" : "Continue"} disabled={!valid || busy || (step === total - 1 && analysisStep < 6)} onPress={next} /></View></View>
  </View></SafeAreaView></Screen>;
}

function renderStep(step: number, form: typeof initialProfile, setForm: React.Dispatch<React.SetStateAction<typeof initialProfile>>, accepted: boolean, setAccepted: (v: boolean) => void, aiAccepted: boolean, setAiAccepted: (v: boolean) => void, analysisStep: number) {
  const set = (patch: Partial<typeof form>) => setForm(f => ({ ...f, ...patch }));
  const toggleArray = (key: "goals" | "conditions" | "medications", value: string) => setForm(f => ({ ...f, [key]: f[key].includes(value) ? f[key].filter(x => x !== value) : [...f[key], value] }));
  if (step === 0) return <><Shield color={colors.green} size={44} /><Title>Your privacy, our promise.</Title><Muted>Health data stays encrypted and controlled by you. When enabled, minimized health context may be sent to the configured AI provider for personalized wellness guidance.</Muted>{["Direct identifiers excluded from AI requests", "Deterministic safety rules remain in control", "AI is not diagnosis or emergency monitoring", "Complete data control"].map(x => <Checklist key={x} label={x} />)}<View style={{ gap: 8 }}>{PUBLIC_POLICIES.map(policy => <Pressable key={policy.key} accessibilityRole="link" onPress={() => void openPublicPolicy(policy).catch(error => Alert.alert("Could not open policy", error.message))}><Text selectable style={{ color: colors.primary, fontWeight: "800" }}>Review {policy.title}</Text></Pressable>)}</View><Choice label="Required: I agree to the Privacy Policy and Terms of Use" selected={accepted} onPress={() => setAccepted(!accepted)} /><Choice label="Optional: AI health personalization" selected={aiAccepted} onPress={() => setAiAccepted(!aiAccepted)} /></>;
  if (step === 1) return <><Sparkles color={colors.purple} size={44} /><Title>Let's build your personal health profile</Title><Muted>Answer a few quick questions so Yuktha can create a personalised health journey.</Muted><Card><Text style={s.cardTitle}>Includes</Text><Muted>Profile, lifestyle, symptoms, medication, water, stress, diet, women's health and AI analysis.</Muted></Card></>;
  if (step === 2) return <><Title>What should we call you?</Title><Field value={form.name} onChangeText={name => set({ name })} placeholder="Full name" />{form.name.trim().length > 1 ? <Card><Text style={s.cardTitle}>Nice to meet you, {form.name.trim().split(" ")[0]}.</Text></Card> : null}</>;
  if (step === 3) return <><Title>How old are you?</Title><Field value={form.age} onChangeText={age => set({ age })} keyboardType="number-pad" placeholder="Age" /><OptionGrid items={["18", "24", "29", "35", "42", "50"]} selected={form.age} onPress={age => set({ age })} /></>;
  if (step === 4) return <><Title>Which best describes you?</Title><OptionGrid items={["Female", "Male", "Non-binary", "Prefer not to say"]} selected={form.gender} onPress={gender => set({ gender })} /></>;
  if (step === 5) return <><Title>How tall are you?</Title><Field value={form.height} onChangeText={height => set({ height })} keyboardType="decimal-pad" placeholder="Height in cm" /><MetricPreview label="Height" value={`${form.height || "--"} cm`} /></>;
  if (step === 6) return <><Title>What is your current weight?</Title><Field value={form.weight} onChangeText={weight => set({ weight })} keyboardType="decimal-pad" placeholder="Weight in kg" /><MetricPreview label="BMI estimate" value={bmi(form.height, form.weight)} /></>;
  if (step === 7) return <><Title>What are your top goals?</Title><Muted>Select up to 5 goals that matter most to you.</Muted><OptionGrid multi items={["Reverse my PCOS", "Control blood sugar", "Lose body fat", "Improve skin", "Reduce inflammation", "General wellness"]} selected={form.goals} onPress={x => toggleArray("goals", x)} /></>;
  if (step === 8) return <><Title>How active are you?</Title><OptionGrid items={["Sedentary", "Light", "Moderate", "Active"]} selected={form.activity} onPress={activity => set({ activity })} /></>;
  if (step === 9) return <><Title>Average sleep?</Title><OptionGrid items={["Less than 5h", "5-6 hours", "6-7 hours", "7-8 hours", "8+ hours"]} selected={form.sleep} onPress={sleep => set({ sleep })} /></>;
  if (step === 10) return <><Title>Select health conditions</Title><Muted>Select all that apply.</Muted><OptionGrid multi items={["Diabetes Type 2", "PCOS", "Prediabetes", "Autoimmune", "Thyroid", "None", "Other"]} selected={form.conditions} onPress={x => toggleArray("conditions", x)} /></>;
  if (step === 11) return <><Title>Any current medication?</Title><OptionGrid items={["Yes", "No"]} selected={form.onMedication === null ? "" : form.onMedication ? "Yes" : "No"} onPress={x => set({ onMedication: x === "Yes" })} />{form.onMedication ? <OptionGrid multi items={["Metformin", "Thyroxine", "Vitamin D", "Inositol", "Magnesium"]} selected={form.medications} onPress={x => toggleArray("medications", x)} /> : null}</>;
  if (step === 12) return <><Title>Daily water intake?</Title><OptionGrid items={["Less than 1L", "1-2L", "2-3L", "More than 3L"]} selected={form.water} onPress={water => set({ water })} /></>;
  if (step === 13) return <><Title>How stressed do you usually feel?</Title><OptionGrid items={["Very calm", "Mostly calm", "Moderate stress", "Often stressed", "Very stressed"]} selected={form.stress} onPress={stress => set({ stress })} /></>;
  if (step === 14) return <><Title>Preferred diet?</Title><OptionGrid items={["Vegetarian", "Non-Vegetarian", "Eggetarian", "Vegan", "Mixed Diet"]} selected={form.diet} onPress={diet => set({ diet })} /></>;
  if (step === 15) return <><Title>How regular are your cycles?</Title><OptionGrid items={["Regular", "Occasionally Irregular", "Very Irregular", "Currently Pregnant", "Post-Menopause", "Prefer not to answer"]} selected={form.cycleRegularity} onPress={cycleRegularity => set({ cycleRegularity })} /></>;
  const tasks = ["Calculating BMI", "Analysing lifestyle", "Understanding health risks", "Personalising nutrition", "Building digital twin", "Generating health score", "Preparing recommendations"];
  return <><HeartPulse color={colors.rose} size={48} /><Title>Creating your AI health profile</Title><Badge label="LOCAL HEALTH ENGINE" tone="purple" />{tasks.map((x, i) => <Checklist key={x} label={x} done={i <= analysisStep} />)}</>;
}

function OptionGrid({ items, selected, onPress, multi = false }: { items: string[]; selected: string | string[]; onPress: (x: string) => void; multi?: boolean }) {
  const selectedCount = Array.isArray(selected) ? selected.length : 0;
  return <View style={{ gap: 10 }}>{multi ? <Text style={s.selectionCount}>{selectedCount} selected</Text> : null}<View style={s.optionGrid}>{items.map(x => {
    const active = Array.isArray(selected) ? selected.includes(x) : selected === x;
    return <Pressable key={x} accessibilityRole={multi ? "checkbox" : "radio"} accessibilityState={{ checked: active }} onPress={() => onPress(x)} style={({ pressed }) => [s.option, active && s.optionActive, pressed && s.pressedOption]}><View style={[s.checkbox, active && s.checkboxActive]}>{active ? <Check color="white" size={16} /> : null}</View><Text style={s.optionLabel}>{x}</Text></Pressable>;
  })}</View></View>;
}

function Choice({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  return <Pressable onPress={onPress}><Card style={[s.choice, selected && s.optionActive]}><Text style={s.white}>{label}</Text>{selected ? <Check color={colors.rose} /> : null}</Card></Pressable>;
}

function Checklist({ label, done = true }: { label: string; done?: boolean }) {
  return <View style={s.check}><View style={[s.checkDot, !done && { backgroundColor: colors.disabledBg }]}>{done ? <Check color="white" size={12} /> : null}</View><Text style={[s.white, !done && { color: colors.muted }]}>{label}</Text></View>;
}

function MetricPreview({ label, value }: { label: string; value: string }) {
  return <GlassCard><Muted>{label}</Muted><Text style={s.metric}>{value}</Text></GlassCard>;
}

function bmi(height: string, weight: string) {
  const h = Number(height) / 100, w = Number(weight);
  if (!h || !w) return "--";
  return (w / (h * h)).toFixed(1);
}

export function ProgramsScreen() {
  const [items, setItems] = useState<any[]>([]);
  useEffect(() => { api.get<any[]>("/programs").then(setItems).catch(() => setItems(DEMO_MODE ? demoPrograms : [])); }, []);
  return <Screen><SafeAreaView style={{ flex: 1 }}><FlatList data={items} keyExtractor={x => x._id} contentContainerStyle={s.list} ListHeaderComponent={<Header title="Health Programs" subtitle="Structured journeys tailored to your goals" />} ListEmptyComponent={<Card><HeartPulse color={colors.rose} /><Text style={s.cardTitle}>No programs loaded</Text><Muted>Run npm run seed in the backend directory.</Muted></Card>} renderItem={({ item }) => <Card><View style={s.iconTitle}><HeartPulse color={colors.primary} size={20} /><Muted>{item.badgeType?.replaceAll("_", " ").toUpperCase()}</Muted></View><Text style={s.cardTitle}>{item.name}</Text><Muted>{item.tagline || item.description}</Muted><Text style={s.status}>{item.status === "waitlist" ? "Join waitlist" : "Available"}</Text></Card>} /></SafeAreaView></Screen>;
}

export function AddReminderScreen({ navigation }: any) {
  const [category, setCategory] = useState<"lifestyle" | "nutrition" | "treatment" | "monitoring">("lifestyle");
  const [habitType, setHabitType] = useState("sleep");
  const [name, setName] = useState(""), [action, setAction] = useState(""), [amount, setAmount] = useState(""), [unit, setUnit] = useState("mg"), [time, setTime] = useState("21:30"), [busy, setBusy] = useState(false);
  const [minimum, setMinimum] = useState(""), [target, setTarget] = useState(""), [stretch, setStretch] = useState(""), [prescriber, setPrescriber] = useState("");
  const [relation, setRelation] = useState("none"), [alerts, setAlerts] = useState(true);
  const templates: Record<string, { title: string; action: string; time: string; minimum?: string; target?: string; stretch?: string }> = {
    sleep: { title: "Evening wind-down", action: "Begin your evening wind-down.", time: "21:30", minimum: "Dim screens for 10 minutes.", target: "Complete a 20-minute wind-down.", stretch: "Complete a 30-minute wind-down." },
    stress: { title: "Stress reset", action: "Take a comfortable recovery pause.", time: "16:00", minimum: "Pause for 60 seconds.", target: "Use five minutes of guided breathing.", stretch: "Complete a 10-minute recovery session." },
    movement: { title: "Post-meal movement", action: "Take a comfortable walk, if it feels safe today.", time: "14:00", minimum: "Walk for 5 minutes.", target: "Walk for 10 minutes.", stretch: "Walk for 20 minutes." },
    meal: { title: "Build a balanced meal", action: "Build the most balanced meal available to you.", time: "12:45", minimum: "Add one protein or fibre source.", target: "Include protein, vegetables and a high-fibre carbohydrate.", stretch: "Prepare an extra balanced portion for later." },
    medication: { title: "", action: "Follow the instructions from your clinician.", time: "08:00" },
    measurement: { title: "Health check-in", action: "Record the measurement requested in your care plan.", time: "09:00" }
  };
  const habits: Record<typeof category, string[]> = {
    lifestyle: ["sleep", "stress", "movement", "hydration"],
    nutrition: ["meal", "nutrient"],
    treatment: ["medication", "nutrient"],
    monitoring: ["measurement", "other"]
  };
  const chooseHabit = (value: string) => {
    setHabitType(value);
    const template = templates[value];
    if (template) {
      setName(template.title); setAction(template.action); setTime(template.time);
      setMinimum(template.minimum || ""); setTarget(template.target || ""); setStretch(template.stretch || "");
    }
  };
  const chooseCategory = (value: typeof category) => { setCategory(value); chooseHabit(habits[value][0]); };
  const validTime = /^([01]\d|2[0-3]):[0-5]\d$/.test(time);
  const treatmentValid = category !== "treatment" || (Number(amount) > 0 && Boolean(prescriber.trim()));
  const save = async () => {
    try {
      setBusy(true);
      await api.post("/tracking/reminders", {
        title: name.trim(), category, habitType, actionText: action.trim(),
        ...(minimum && { actionMinimum: minimum.trim() }),
        ...(target && { actionTarget: target.trim() }),
        ...(stretch && { actionStretch: stretch.trim() }),
        ...(category === "treatment" && {
          supplementName: name.trim(), dosageAmount: Number(amount), dosageUnit: unit,
          prescriber: prescriber.trim(), reasonForUse: "Recorded from the user’s care plan",
          safetyNote: "Do not change the dose without clinician advice."
        }),
        source: "user", frequency: "daily", timesOfDay: [time], relationToMeal: relation,
        alertsEnabled: alerts, timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Kolkata",
        nutrientStatus: "not_applicable"
      });
      navigation.goBack();
    } catch (e) {
      Alert.alert("Could not save reminder", (e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return <Screen><SafeAreaView style={{ flex: 1 }}><ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={s.wrap}>
    <Title>Add reminder</Title><Muted>Create one small, realistic action. Treatment reminders must match a clinician’s instructions.</Muted>
    <Muted>REMINDER TYPE</Muted><View style={s.chips}>{(["lifestyle", "nutrition", "treatment", "monitoring"] as const).map(value => <Pressable accessibilityRole="button" key={value} onPress={() => chooseCategory(value)}><Text style={[s.pill, category === value && s.pillActive]}>{value}</Text></Pressable>)}</View>
    <Muted>HABIT</Muted><View style={s.chips}>{habits[category].map(value => <Pressable accessibilityRole="button" key={value} onPress={() => chooseHabit(value)}><Text style={[s.pill, habitType === value && s.pillActive]}>{value}</Text></Pressable>)}</View>
    <Field value={name} onChangeText={setName} placeholder="Reminder title" />
    <Field value={action} onChangeText={setAction} placeholder="One small action" />
    {(category === "lifestyle" || category === "nutrition") ? <Card><Text selectable style={s.cardTitle}>Flexible effort levels</Text><Muted>Minimum keeps the habit alive; stretch is always optional.</Muted><Field value={minimum} onChangeText={setMinimum} placeholder="Minimum action" /><Field value={target} onChangeText={setTarget} placeholder="Target action" /><Field value={stretch} onChangeText={setStretch} placeholder="Stretch action" /></Card> : null}
    {category === "treatment" ? <Card><Text selectable style={s.cardTitle}>Clinician-directed treatment</Text><Field value={amount} onChangeText={setAmount} keyboardType="decimal-pad" placeholder="Dosage amount" /><View style={s.chips}>{["mg", "g", "IU", "ml", "tablet"].map(value => <Pressable accessibilityRole="button" key={value} onPress={() => setUnit(value)}><Text style={[s.pill, unit === value && s.pillActive]}>{value}</Text></Pressable>)}</View><Field value={prescriber} onChangeText={setPrescriber} placeholder="Clinician or prescriber" /><Muted>Do not change a prescribed dose without clinician advice.</Muted></Card> : null}
    <Field value={time} onChangeText={setTime} placeholder="Time (HH:mm)" />
    <Muted>RELATION TO MEAL</Muted><View style={s.chips}>{["before", "with", "after", "none"].map(value => <Pressable accessibilityRole="button" key={value} onPress={() => setRelation(value)}><Text style={[s.pill, relation === value && s.pillActive]}>{value}</Text></Pressable>)}</View>
    <Choice label="Enable reminder alerts" selected={alerts} onPress={() => setAlerts(!alerts)} />
    <Button title={busy ? "Saving..." : "Save reminder"} onPress={save} disabled={busy || !name.trim() || !action.trim() || !validTime || !treatmentValid} />
  </ScrollView></SafeAreaView></Screen>;
}

export function NotificationsScreen() {
  const [items, setItems] = useState<any[]>([]);
  const load = () => api.get<any[]>("/notifications").then(setItems).catch(() => setItems(DEMO_MODE ? demoNotifications : []));
  useEffect(() => { load(); }, []);
  const read = async (id: string) => { await api.patch(`/notifications/${id}/read`, {}); load(); };
  return <Screen><SafeAreaView style={{ flex: 1 }}><FlatList data={items} keyExtractor={x => x._id} contentContainerStyle={s.list} ListHeaderComponent={<Header title="Notifications" subtitle="Reminders, appointments and health insights" />} ListEmptyComponent={<Card><Bell color={colors.rose} /><Text style={s.cardTitle}>You are all caught up</Text></Card>} renderItem={({ item }) => <Pressable onPress={() => read(item._id)}><Card style={!item.isRead ? s.unread : undefined}><View style={s.iconTitle}><Bell color={item.isRead ? colors.muted : colors.primary} size={19} /><Text style={s.cardTitle}>{item.title}</Text></View><Muted>{item.body}</Muted></Card></Pressable>} /></SafeAreaView></Screen>;
}

const s = StyleSheet.create({
  wrap: { flex: 1, padding: spacing.lg, gap: 16 },
  stepBody: { flexGrow: 1, gap: 16, justifyContent: "center", paddingBottom: 18 },
  progressRow: { flexDirection: "row", gap: 4, marginBottom: 10 },
  dot: { flex: 1, height: 4, borderRadius: 3, backgroundColor: colors.divider },
  dotActive: { backgroundColor: colors.primary },
  actions: { flexDirection: "row", gap: 12, alignItems: "center" },
  back: { flexDirection: "row", alignItems: "center", padding: 12 },
  white: { color: colors.text, fontWeight: "700" },
  cardTitle: { color: colors.text, fontSize: 18, fontWeight: "800", marginVertical: 7 },
  metric: { color: colors.text, fontSize: 34, fontWeight: "900", marginTop: 8 },
  optionGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  option: { width: "100%", minHeight: 64, borderRadius: 16, borderWidth: 1.5, borderColor: colors.border, backgroundColor: colors.card, paddingHorizontal: 16, paddingVertical: 12, flexDirection: "row", alignItems: "center", gap: 14 },
  optionLabel: { flex: 1, color: colors.text, fontSize: 16, lineHeight: 22, fontWeight: "700" },
  checkbox: { width: 28, height: 28, borderRadius: 8, borderWidth: 1.5, borderColor: colors.faint, alignItems: "center", justifyContent: "center", flexShrink: 0 },
  checkboxActive: { backgroundColor: "#239B99", borderColor: "#239B99" },
  pressedOption: { opacity: .76, transform: [{ scale: .99 }] },
  selectionCount: { color: "#239B99", fontSize: 16, fontWeight: "800" },
  optionActive: { borderColor: colors.primary, backgroundColor: "rgba(155,35,53,.09)" },
  choice: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  check: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 7 },
  checkDot: { width: 22, height: 22, borderRadius: 11, backgroundColor: colors.primary, alignItems: "center", justifyContent: "center" },
  list: { padding: spacing.lg, gap: 12, paddingBottom: 100 },
  status: { color: colors.green, fontWeight: "700", marginTop: 12 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  pill: { color: colors.muted, paddingHorizontal: 13, paddingVertical: 9, borderRadius: 16, backgroundColor: "rgba(234,246,243,.85)", borderWidth: 1, borderColor: "rgba(100,180,170,.30)" },
  pillActive: { color: colors.primary, backgroundColor: "rgba(155,35,53,.09)", borderColor: colors.primary },
  unread: { borderColor: colors.primary }
  ,iconTitle: { flexDirection: "row", alignItems: "center", gap: 9 }
});

import React, { useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, Alert, FlatList, Pressable, SafeAreaView, ScrollView, StyleSheet, View } from "react-native";
import { Text } from "../components/Typography";
import { Bell, Camera, Check, ChevronLeft, Droplets, HeartPulse, Lock, Minus, Plus, Shield, Sparkles, Trash2 } from "lucide-react-native";
import { api } from "../api";
import { useAuth } from "../auth";
import { Badge, Button, Card, EmptyState, Field, GlassCard, Header, Muted, Screen, Title } from "../components";
import { RingGauge } from "../components/dataViz";
import { colors, spacing } from "../theme";
import { openPublicPolicy, PUBLIC_POLICIES } from "../legal";
import { acceptConsent, ageFromDateOfBirth, MINIMUM_AGE } from "../consent";

const initialProfile = {
  name: "", dateOfBirth: "", age: "", gender: "", height: "", weight: "",
  goals: [] as string[], activity: "", sleep: "", conditions: [] as string[],
  onMedication: null as null | boolean, medications: [] as string[],
  water: "", stress: "", diet: "", cycleRegularity: "",
  mealsPerDay: "", allergies: [] as string[], dietHabits: [] as string[],
  lastPeriodDate: "", cycleLength: "", flowIntensity: "", cycleSymptoms: [] as string[]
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
  ["Diet", "Preferred diet and eating pattern."],
  ["Women's Health", "Cycle health context."],
  ["Analysis", "Creating your AI health profile."]
];

export function OnboardingScreen() {
  const { user, reload } = useAuth();
  const [step, setStep] = useState(0);
  const [form, setForm] = useState({ ...initialProfile, name: user?.profile?.name || "" });
  const [accepted, setAccepted] = useState(false);
  const [aiAccepted, setAiAccepted] = useState(false);
  const [healthAccepted, setHealthAccepted] = useState(false);
  const [busy, setBusy] = useState(false);
  const dobAge = ageFromDateOfBirth(form.dateOfBirth);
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
        dateOfBirth: form.dateOfBirth,
        gender: form.gender.toLowerCase() === "female" ? "female" : form.gender.toLowerCase() === "male" ? "male" : "other",
        heightCm: Number(form.height),
        weightKg: Number(form.weight),
        goals: form.goals,
        onboarding: {
          completed: true,
          age: dobAge,
          activity: form.activity,
          sleepHours: Number(form.sleep.replace(/[^\d.]/g, "")) || undefined,
          conditions: form.conditions,
          onMedication: form.onMedication,
          medications: form.medications,
          waterLitres: form.water,
          stressLevel: form.stress,
          diet: form.diet,
          mealsPerDay: form.mealsPerDay,
          allergies: form.allergies,
          dietHabitsToImprove: form.dietHabits,
          cycleRegularity: form.cycleRegularity,
          lastPeriodDate: form.lastPeriodDate || undefined,
          cycleLength: form.cycleLength,
          flowIntensity: form.flowIntensity,
          cycleSymptoms: form.cycleSymptoms,
          aiAlgorithms: "local-health-engine-v1"
        }
      });
      await api.patch("/users/me/conditions", { conditions: form.conditions });
      await acceptConsent("privacy_policy");
      await acceptConsent("health_data_terms");
      if (aiAccepted) await acceptConsent("ai_health_personalization");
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
    if (step === 0) return accepted && healthAccepted;
    if (step === 2) return form.name.trim().length > 1;
    if (step === 3) return dobAge !== undefined && dobAge >= MINIMUM_AGE;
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
  }, [accepted, healthAccepted, dobAge, form, step]);

  return <Screen><SafeAreaView style={{ flex: 1 }}><View style={s.wrap}>
    <View>
      <View style={s.progressRow}>{stepMeta.map((_, i) => <View key={i} style={[s.dot, i <= step && s.dotActive]} />)}</View>
      <Muted>STEP {step + 1} OF {total}</Muted>
    </View>
    <ScrollView contentContainerStyle={s.stepBody}>{renderStep(step, form, setForm, accepted, setAccepted, aiAccepted, setAiAccepted, analysisStep, healthAccepted, setHealthAccepted)}</ScrollView>
    <View style={s.actions}>{step > 0 ? <Pressable onPress={back} style={s.back}><ChevronLeft color={colors.text} size={18} /><Text style={s.white}>Back</Text></Pressable> : null}<View style={{ flex: 1 }}><Button title={busy ? "Saving..." : step === total - 1 ? "View My Dashboard" : "Continue"} disabled={!valid || busy || (step === total - 1 && analysisStep < 6)} onPress={next} /></View></View>
  </View></SafeAreaView></Screen>;
}

function renderStep(step: number, form: typeof initialProfile, setForm: React.Dispatch<React.SetStateAction<typeof initialProfile>>, accepted: boolean, setAccepted: (v: boolean) => void, aiAccepted: boolean, setAiAccepted: (v: boolean) => void, analysisStep: number, healthAccepted: boolean, setHealthAccepted: (v: boolean) => void) {
  const set = (patch: Partial<typeof form>) => setForm(f => ({ ...f, ...patch }));
  const toggleArray = (key: "goals" | "conditions" | "medications" | "allergies" | "dietHabits" | "cycleSymptoms", value: string) => setForm(f => ({ ...f, [key]: f[key].includes(value) ? f[key].filter(x => x !== value) : [...f[key], value] }));
  if (step === 0) return <><Shield color={colors.green} size={44} /><Title>Your privacy, our promise.</Title><Muted>Health data is stored encrypted, and you control it. When enabled, minimized health context may be sent to the configured AI provider for personalized wellness guidance.</Muted>{["Direct identifiers excluded from AI requests", "Deterministic safety rules remain in control", "AI is not diagnosis or emergency monitoring", "Complete data control"].map(x => <Checklist key={x} label={x} />)}<View style={{ gap: 8 }}>{PUBLIC_POLICIES.map(policy => <Pressable key={policy.key} accessibilityRole="link" onPress={() => void openPublicPolicy(policy).catch(error => Alert.alert("Could not open policy", error.message))}><Text selectable style={{ color: colors.primary, fontWeight: "800" }}>Review {policy.title}</Text></Pressable>)}</View><Choice label="Required: I agree to the Privacy Policy and Terms of Use" selected={accepted} onPress={() => setAccepted(!accepted)} /><Choice label="Required: I agree to Yuktha processing my health information to provide the app" selected={healthAccepted} onPress={() => setHealthAccepted(!healthAccepted)} /><Choice label="Optional: AI health personalization" selected={aiAccepted} onPress={() => setAiAccepted(!aiAccepted)} /></>;
  if (step === 1) return <><Sparkles color={colors.purple} size={44} /><Title>Let's build your personal health profile</Title><Muted>Answer a few quick questions so Yuktha can create a personalised health journey.</Muted><Card><Text style={s.cardTitle}>Includes</Text><Muted>Profile, lifestyle, symptoms, medication, water, stress, diet, women's health and AI analysis.</Muted></Card><View style={s.statsRow}><Text style={s.statChip}>⏱ 2-3 min</Text><Text style={s.statChip}>📊 0% done</Text><Text style={s.statChip}>🔒 Private</Text></View></>;
  if (step === 2) return <><Title>What should we call you?</Title><Field value={form.name} onChangeText={name => set({ name })} placeholder="Full name" />{form.name.trim().length > 1 ? <Card><Text style={s.cardTitle}>Nice to meet you, {form.name.trim().split(" ")[0]}.</Text></Card> : null}</>;
  if (step === 3) {
    const age = ageFromDateOfBirth(form.dateOfBirth);
    return <><Title>What is your date of birth?</Title><Muted>We use it to confirm you are 18 or over. Enter it as YYYY-MM-DD. You cannot change it in the app later.</Muted><Field value={form.dateOfBirth} onChangeText={dateOfBirth => set({ dateOfBirth: dateOfBirth.trim() })} placeholder="YYYY-MM-DD" keyboardType="numbers-and-punctuation" autoCapitalize="none" maxLength={10} accessibilityLabel="Date of birth" />{age !== undefined && age < MINIMUM_AGE ? <Muted>Yuktha is available to members aged 18 and over.</Muted> : null}</>;
  }
  if (step === 4) return <><Title>Which best describes you?</Title><OptionGrid items={["Female", "Male", "Non-binary", "Prefer not to say"]} icons={{ Female: "♀️", Male: "♂️", "Non-binary": "⚧", "Prefer not to say": "🤍" }} selected={form.gender} onPress={gender => set({ gender })} /></>;
  if (step === 5) return <><Title>How tall are you?</Title><Stepper value={Number(form.height) || 163} min={120} max={210} onChange={value => set({ height: String(value) })} unit="cm" /><MetricPreview label="Height" value={`${form.height || "--"} cm`} /></>;
  if (step === 6) return <><Title>What is your current weight?</Title><Stepper value={Number(form.weight) || 79} min={30} max={180} step={0.5} onChange={value => set({ weight: String(value) })} unit="kg" formatValue={v => v.toFixed(1)} /><GlassCard contentStyle={{ alignItems: "center", gap: 6 }}><RingGauge value={Math.min(40, Math.max(0, Number(bmi(form.height, form.weight)) || 0))} max={40} centerLabel={bmi(form.height, form.weight)} caption={bmiLabel(form.height, form.weight)} /></GlassCard></>;
  if (step === 7) return <><Title>What are your top goals?</Title><Muted>Select every goal that matters to you.</Muted><OptionGrid multi items={["Reverse my PCOS", "Control blood sugar", "Lose body fat", "Improve skin", "Reduce inflammation", "General wellness", "Better sleep", "Manage thyroid", "Reduce stress", "Build muscle"]} icons={{ "Reverse my PCOS": "🌸", "Control blood sugar": "🩸", "Lose body fat": "⚖️", "Improve skin": "✨", "Reduce inflammation": "🛡️", "General wellness": "💚", "Better sleep": "🌙", "Manage thyroid": "🦋", "Reduce stress": "🧘", "Build muscle": "💪" }} selected={form.goals} onPress={x => toggleArray("goals", x)} /></>;
  if (step === 8) return <><Title>How active are you?</Title><OptionGrid items={["Sedentary", "Light", "Moderate", "Active"]} descriptions={{ Sedentary: "Mostly sitting, little planned exercise", Light: "Light exercise 1-2 days a week", Moderate: "Moderate exercise 3-4 days a week", Active: "Intense exercise 5+ days a week" }} selected={form.activity} onPress={activity => set({ activity })} /></>;
  if (step === 9) { const hours = Number(form.sleep) || 7; return <><Title>How much do you sleep?</Title><Stepper value={hours} min={4} max={11} step={0.5} onChange={value => set({ sleep: String(value) })} unit="hours" formatValue={v => v.toFixed(1)} /><Card><Text style={s.cardTitle}>{sleepFeedback(hours)}</Text></Card></>; }
  if (step === 10) return <><Title>Select health conditions</Title><Muted>Select all that apply.</Muted><OptionGrid multi items={["Diabetes Type 2", "PCOS", "Prediabetes", "Autoimmune", "Thyroid", "None", "Other"]} selected={form.conditions} onPress={x => toggleArray("conditions", x)} /></>;
  if (step === 11) return <><Title>Any current medication?</Title><OptionGrid items={["Yes", "No"]} selected={form.onMedication === null ? "" : form.onMedication ? "Yes" : "No"} onPress={x => set({ onMedication: x === "Yes" })} />{form.onMedication ? <OptionGrid multi items={["Metformin", "Thyroxine", "Vitamin D", "Inositol", "Magnesium"]} selected={form.medications} onPress={x => toggleArray("medications", x)} /> : null}</>;
  if (step === 12) return <><Title>Daily water intake?</Title><OptionGrid items={["Less than 1L", "1-2L", "2-3L", "More than 3L"]} icons={{ "Less than 1L": "💧", "1-2L": "💧💧", "2-3L": "💧💧💧", "More than 3L": "💧💧💧💧" }} selected={form.water} onPress={water => set({ water })} /></>;
  if (step === 13) return <><Title>How stressed do you usually feel?</Title><EmojiScale options={[{ value: "Very calm", emoji: "😌" }, { value: "Mostly calm", emoji: "🙂" }, { value: "Moderate stress", emoji: "😐" }, { value: "Often stressed", emoji: "😟" }, { value: "Very stressed", emoji: "😣" }]} selected={form.stress} onSelect={stress => set({ stress })} /></>;
  if (step === 14) return <><Title>Preferred diet and eating pattern</Title><OptionGrid items={["Vegetarian", "Non-Vegetarian", "Eggetarian", "Vegan", "Mixed Diet"]} selected={form.diet} onPress={diet => set({ diet })} /><Text style={s.subLabel}>Meals per day</Text><Stepper value={Number(form.mealsPerDay) || 3} min={1} max={6} onChange={value => set({ mealsPerDay: String(value) })} /><Text style={s.subLabel}>Food allergies (optional)</Text><OptionGrid multi items={["Nuts", "Dairy", "Gluten", "Soy", "Shellfish", "Eggs", "None"]} selected={form.allergies} onPress={x => toggleArray("allergies", x)} /><Text style={s.subLabel}>What would you like to improve? (optional)</Text><OptionGrid multi items={["Skipping meals", "Late night eating", "Sugar cravings", "Portion control", "Emotional eating", "Not enough vegetables"]} selected={form.dietHabits} onPress={x => toggleArray("dietHabits", x)} /></>;
  if (step === 15) return <><Title>How regular are your cycles?</Title><OptionGrid items={["Regular", "Occasionally Irregular", "Very Irregular", "Currently Pregnant", "Post-Menopause", "Prefer not to answer"]} selected={form.cycleRegularity} onPress={cycleRegularity => set({ cycleRegularity })} /><Text style={s.subLabel}>First day of last period (optional)</Text><Field value={form.lastPeriodDate} onChangeText={lastPeriodDate => set({ lastPeriodDate })} placeholder="YYYY-MM-DD" /><Text style={s.subLabel}>Typical cycle length</Text><OptionGrid items={["Less than 21 days", "21-35 days", "More than 35 days", "Not sure"]} selected={form.cycleLength} onPress={cycleLength => set({ cycleLength })} /><Text style={s.subLabel}>Typical flow intensity</Text><OptionGrid items={["Light", "Moderate", "Heavy", "Varies"]} selected={form.flowIntensity} onPress={flowIntensity => set({ flowIntensity })} /><Text style={s.subLabel}>Common symptoms (optional)</Text><OptionGrid multi items={["Cramps", "Bloating", "Mood swings", "Headaches", "Fatigue", "Acne", "Back pain", "Tender joints", "None"]} selected={form.cycleSymptoms} onPress={x => toggleArray("cycleSymptoms", x)} /></>;
  const tasks = ["Calculating BMI", "Analysing lifestyle", "Understanding health risks", "Personalising nutrition", "Building digital twin", "Generating health score", "Preparing recommendations"];
  return <><HeartPulse color={colors.rose} size={48} /><Title>Creating your AI health profile</Title><Badge label="LOCAL HEALTH ENGINE" tone="purple" />{tasks.map((x, i) => <Checklist key={x} label={x} done={i <= analysisStep} />)}</>;
}

function Stepper({ value, onChange, min, max, step = 1, unit, formatValue }: { value: number; onChange: (v: number) => void; min: number; max: number; step?: number; unit?: string; formatValue?: (v: number) => string }) {
  const round = (v: number) => Math.round(v * 100) / 100;
  return <View style={s.stepperRow}>
    <Pressable accessibilityRole="button" accessibilityLabel="Decrease" onPress={() => onChange(round(Math.max(min, value - step)))} style={s.stepperBtn}><Minus color={colors.text} size={20} /></Pressable>
    <View style={s.stepperValueWrap}><Text style={s.stepperValue}>{formatValue ? formatValue(value) : value}</Text>{unit ? <Text style={s.stepperUnit}>{unit}</Text> : null}</View>
    <Pressable accessibilityRole="button" accessibilityLabel="Increase" onPress={() => onChange(round(Math.min(max, value + step)))} style={s.stepperBtn}><Plus color={colors.text} size={20} /></Pressable>
  </View>;
}

function EmojiScale({ options, selected, onSelect }: { options: { value: string; emoji: string }[]; selected: string; onSelect: (v: string) => void }) {
  return <View style={s.emojiRow}>{options.map(opt => {
    const active = selected === opt.value;
    return <Pressable key={opt.value} accessibilityRole="radio" accessibilityState={{ checked: active }} onPress={() => onSelect(opt.value)} style={[s.emojiBtn, active && s.emojiBtnActive]}><Text style={s.emojiGlyph}>{opt.emoji}</Text><Text style={[s.emojiLabel, active && { color: colors.primary }]}>{opt.value}</Text></Pressable>;
  })}</View>;
}

function sleepFeedback(hours: number) {
  if (hours < 6) return "Insufficient sleep";
  if (hours < 7) return "Below optimal";
  if (hours <= 9) return "Excellent range";
  return "Long sleeper";
}

function bmiLabel(height: string, weight: string) {
  const value = Number(bmi(height, weight));
  if (!value) return "Enter height and weight";
  if (value < 18.5) return "Underweight";
  if (value < 25) return "Normal";
  if (value < 30) return "Overweight";
  return "Obese";
}

function OptionGrid({ items, selected, onPress, multi = false, icons, descriptions }: { items: string[]; selected: string | string[]; onPress: (x: string) => void; multi?: boolean; icons?: Record<string, string>; descriptions?: Record<string, string> }) {
  const selectedCount = Array.isArray(selected) ? selected.length : 0;
  return <View style={{ gap: 10 }}>{multi ? <Text style={s.selectionCount}>{selectedCount} selected</Text> : null}<View style={s.optionGrid}>{items.map(x => {
    const active = Array.isArray(selected) ? selected.includes(x) : selected === x;
    return <Pressable key={x} accessibilityRole={multi ? "checkbox" : "radio"} accessibilityState={{ checked: active }} onPress={() => onPress(x)} style={({ pressed }) => [s.option, active && s.optionActive, pressed && s.pressedOption]}>{icons?.[x] ? <Text style={s.optionIcon}>{icons[x]}</Text> : <View style={[s.checkbox, active && s.checkboxActive]}>{active ? <Check color="white" size={16} /> : null}</View>}<View style={{ flex: 1 }}><Text style={s.optionLabel}>{x}</Text>{descriptions?.[x] ? <Text style={s.optionDescription}>{descriptions[x]}</Text> : null}</View>{icons?.[x] && active ? <Check color={colors.primary} size={18} /> : null}</Pressable>;
  })}</View></View>;
}

function Choice({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  return <Pressable onPress={onPress}><Card style={selected && s.optionActive} contentStyle={s.choice}><Text style={s.white}>{label}</Text>{selected ? <Check color={colors.rose} /> : null}</Card></Pressable>;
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

export function AddReminderScreen({ navigation }: any) {
  const [category, setCategory] = useState<"lifestyle" | "nutrition" | "treatment" | "monitoring">("lifestyle");
  const [habitType, setHabitType] = useState("sleep");
  const [name, setName] = useState(""), [action, setAction] = useState(""), [amount, setAmount] = useState(""), [unit, setUnit] = useState("mg"), [time, setTime] = useState("21:30"), [busy, setBusy] = useState(false);
  const [minimum, setMinimum] = useState(""), [target, setTarget] = useState(""), [stretch, setStretch] = useState(""), [prescriber, setPrescriber] = useState("");
  const [relation, setRelation] = useState("none"), [alerts, setAlerts] = useState(true);
  const [products, setProducts] = useState<any[]>([]);
  const [productId, setProductId] = useState("");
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
  // Only products with a pack size can be forecast, so only those are worth linking.
  useEffect(() => { api.get<any[]>("/store/products").then(rows => setProducts(rows.filter(row => Number(row.servingsPerPack) > 0))).catch(() => undefined); }, []);
  const linkable = habitType === "medication" || habitType === "nutrient";
  const chooseProduct = (product: any) => {
    const next = productId === product._id ? "" : product._id;
    setProductId(next);
    // A blank title is almost always meant to be the product name.
    if (next && !name.trim()) setName(product.name);
  };
  const creationAttempt = useRef<{ payload: string; key: string } | null>(null);
  const validTime = /^([01]\d|2[0-3]):[0-5]\d$/.test(time);
  const treatmentValid = category !== "treatment" || (Number(amount) > 0 && Boolean(prescriber.trim()));
  const save = async () => {
    try {
      setBusy(true);
      const payload = {
        title: name.trim(), category, habitType, actionText: action.trim(),
        ...(minimum && { actionMinimum: minimum.trim() }),
        ...(target && { actionTarget: target.trim() }),
        ...(stretch && { actionStretch: stretch.trim() }),
        ...(category === "treatment" && {
          supplementName: name.trim(), dosageAmount: Number(amount), dosageUnit: unit,
          prescriber: prescriber.trim(), reasonForUse: "Recorded from the user’s care plan",
          safetyNote: "Do not change the dose without clinician advice."
        }),
        ...(linkable && productId && { productId }),
        source: "user", frequency: "daily", timesOfDay: [time], relationToMeal: relation,
        alertsEnabled: alerts, timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Kolkata",
        nutrientStatus: "not_applicable"
      };
      const encoded = JSON.stringify(payload);
      if (creationAttempt.current?.payload !== encoded) creationAttempt.current = { payload: encoded, key: `reminder-${Date.now()}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}` };
      await api.post("/tracking/reminders", { ...payload, creationKey: creationAttempt.current.key });
      navigation.goBack();
    } catch (e) {
      Alert.alert("Could not save reminder", (e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return <Screen><SafeAreaView style={{ flex: 1 }}><ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={s.wrap}>
    <Header title="Add reminder" subtitle="Create one small, realistic action. Treatment reminders must match a clinician’s instructions." navigation={navigation} />
    <Muted>REMINDER TYPE</Muted><View style={s.chips}>{(["lifestyle", "nutrition", "treatment", "monitoring"] as const).map(value => <Pressable accessibilityRole="button" key={value} onPress={() => chooseCategory(value)} style={[s.pill, category === value && s.pillActive]}><Text style={[s.pillText, category === value && s.pillTextActive]}>{value}</Text></Pressable>)}</View>
    <Muted>HABIT</Muted><View style={s.chips}>{habits[category].map(value => <Pressable accessibilityRole="button" key={value} onPress={() => chooseHabit(value)} style={[s.pill, habitType === value && s.pillActive]}><Text style={[s.pillText, habitType === value && s.pillTextActive]}>{value}</Text></Pressable>)}</View>
    <Field value={name} onChangeText={setName} placeholder="Reminder title" />
    <Field value={action} onChangeText={setAction} placeholder="One small action" />
    {(category === "lifestyle" || category === "nutrition") ? <Card><Text selectable style={s.cardTitle}>Flexible effort levels</Text><Muted>Minimum keeps the habit alive; stretch is always optional.</Muted><Field value={minimum} onChangeText={setMinimum} placeholder="Minimum action" /><Field value={target} onChangeText={setTarget} placeholder="Target action" /><Field value={stretch} onChangeText={setStretch} placeholder="Stretch action" /></Card> : null}
    {category === "treatment" ? <Card><Text selectable style={s.cardTitle}>Clinician-directed treatment</Text><Field value={amount} onChangeText={setAmount} keyboardType="decimal-pad" placeholder="Dosage amount" /><View style={s.chips}>{["mg", "g", "IU", "ml", "tablet"].map(value => <Pressable accessibilityRole="button" key={value} onPress={() => setUnit(value)} style={[s.pill, unit === value && s.pillActive]}><Text style={[s.pillText, unit === value && s.pillTextActive]}>{value}</Text></Pressable>)}</View><Field value={prescriber} onChangeText={setPrescriber} placeholder="Clinician or prescriber" /><Muted>Do not change a prescribed dose without clinician advice.</Muted></Card> : null}
    {linkable && products.length ? <Card contentStyle={{ gap: 10 }}><Text selectable style={s.cardTitle}>Link a Yuktha product</Text><Muted>Optional. Linking lets us work out when your pack runs out from your real schedule, so the restock reminder lands at the right time.</Muted><View style={s.chips}>{products.map(product => <Pressable accessibilityRole="button" accessibilityState={{ selected: productId === product._id }} key={product._id} onPress={() => chooseProduct(product)} style={[s.pill, productId === product._id && s.pillActive]}><Text style={[s.pillText, productId === product._id && s.pillTextActive]}>{product.name}</Text></Pressable>)}</View>{productId ? <Muted>Tap again to unlink.</Muted> : null}</Card> : null}
    <Field value={time} onChangeText={setTime} placeholder="Time (HH:mm)" />
    <Muted>RELATION TO MEAL</Muted><View style={s.chips}>{["before", "with", "after", "none"].map(value => <Pressable accessibilityRole="button" key={value} onPress={() => setRelation(value)} style={[s.pill, relation === value && s.pillActive]}><Text style={[s.pillText, relation === value && s.pillTextActive]}>{value}</Text></Pressable>)}</View>
    <Choice label="Enable reminder alerts" selected={alerts} onPress={() => setAlerts(!alerts)} />
    <Muted>{alerts ? "An inbox notification is created at this time after the reminder schedule syncs. Device push also requires notification permission." : "This reminder will not create alerts."}</Muted>
    <Button title={busy ? "Saving..." : "Save reminder"} onPress={save} disabled={busy || !name.trim() || !action.trim() || !validTime || !treatmentValid} />
  </ScrollView></SafeAreaView></Screen>;
}

export function NotificationsScreen({ navigation }: { navigation: any }) {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [busyId, setBusyId] = useState("");
  const load = async () => {
    setLoading(true);
    setLoadError("");
    try {
      setItems(await api.getFresh<any[]>("/notifications"));
    } catch (error) {
      setItems([]);
      setLoadError((error as Error).message || "Could not load notifications.");
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    void load();
    const unsubscribe = navigation.addListener("focus", () => void load());
    return unsubscribe;
  }, [navigation]);
  const read = async (id: string) => {
    if (busyId) return;
    setBusyId(id);
    try {
      await api.patch(`/notifications/${id}/read`, {});
      setItems(current => current.map(item => item._id === id ? { ...item, isRead: true } : item));
    } catch (error) {
      Alert.alert("Could not update notification", (error as Error).message);
    } finally {
      setBusyId("");
    }
  };
  const remove = (id: string) => Alert.alert("Delete notification?", "This removes it from your notification history.", [
    { text: "Cancel", style: "cancel" },
    { text: "Delete", style: "destructive", onPress: async () => {
      setBusyId(id);
      try {
        await api.delete(`/notifications/${id}`);
        setItems(current => current.filter(item => item._id !== id));
      } catch (error) {
        Alert.alert("Could not delete notification", (error as Error).message);
      } finally {
        setBusyId("");
      }
    } }
  ]);
  const markAllRead = async () => {
    if (busyId) return;
    setBusyId("all");
    try {
      await api.post("/notifications/read-all", {});
      setItems(current => current.map(item => ({ ...item, isRead: true })));
    } catch (error) {
      Alert.alert("Could not update notifications", (error as Error).message);
    } finally {
      setBusyId("");
    }
  };
  const unreadCount = items.filter(item => !item.isRead).length;
  const emptyState = loading
    ? <Card><ActivityIndicator color={colors.primary} /><Muted>Loading notifications…</Muted></Card>
    : loadError
      ? <EmptyState icon={Bell} title="Could not load notifications" body={loadError} actionLabel="Try again" onAction={() => void load()} />
      : <EmptyState icon={Bell} title="You’re all caught up" body="Reminders, appointment alerts and health insights will appear here." />;
  return <Screen><SafeAreaView style={{ flex: 1 }}><FlatList
    data={items}
    keyExtractor={x => x._id}
    contentContainerStyle={s.list}
    ListHeaderComponent={<Header title="Notifications" subtitle="Reminders, appointments and health insights" navigation={navigation} right={unreadCount > 0 ? <Pressable accessibilityRole="button" disabled={Boolean(busyId)} onPress={() => void markAllRead}><Text style={s.add}>Mark all read</Text></Pressable> : undefined} />}
    ListEmptyComponent={emptyState}
    renderItem={({ item }) => <Card style={!item.isRead ? s.unread : undefined} contentStyle={s.notificationCard}>
      <View style={s.notificationRow}>
        <Pressable accessibilityRole="button" accessibilityLabel={`Mark ${item.title} as read`} disabled={Boolean(busyId)} onPress={() => void read(item._id)} style={{ flex: 1 }}>
          <View style={s.iconTitle}><Bell color={item.isRead ? colors.muted : colors.primary} size={19} /><Text style={s.cardTitle}>{item.title}</Text></View>
          <Muted>{item.body}</Muted>
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel={`Delete ${item.title}`} disabled={Boolean(busyId)} hitSlop={8} onPress={() => remove(item._id)} style={s.deleteNotification}>
          <Trash2 color={colors.primary} size={19} />
        </Pressable>
      </View>
    </Card>}
  /></SafeAreaView></Screen>;
}

const s = StyleSheet.create({
  wrap: { flexGrow: 1, padding: spacing.lg, gap: 16 },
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
  optionLabel: { flex: 1, color: colors.text, fontSize: 16, fontWeight: "700" },
  checkbox: { width: 28, height: 28, borderRadius: 8, borderWidth: 1.5, borderColor: colors.faint, alignItems: "center", justifyContent: "center", flexShrink: 0 },
  checkboxActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  pressedOption: { opacity: .76, transform: [{ scale: .99 }] },
  selectionCount: { color: colors.primary, fontSize: 16, fontWeight: "800" },
  optionActive: { borderColor: colors.primary, backgroundColor: `${colors.primary}1A` },
  choice: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  check: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 7 },
  checkDot: { width: 22, height: 22, borderRadius: 11, backgroundColor: colors.primary, alignItems: "center", justifyContent: "center" },
  list: { padding: spacing.lg, gap: 12, paddingBottom: 100 },
  status: { color: colors.green, fontWeight: "700", marginTop: 12 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  pill: { paddingHorizontal: 13, paddingVertical: 9, borderRadius: 16, backgroundColor: colors.wash, borderWidth: 1, borderColor: colors.border },
  pillActive: { backgroundColor: `${colors.primary}1A`, borderColor: colors.primary },
  pillText: { color: colors.muted, fontWeight: "700" },
  pillTextActive: { color: colors.primary },
  unread: { borderColor: colors.primary }
  ,notificationCard: { gap: 10 }
  ,notificationRow: { flexDirection: "row", alignItems: "center", gap: 10 }
  ,deleteNotification: { width: 42, height: 42, alignItems: "center", justifyContent: "center", borderRadius: 12, backgroundColor: colors.wash }
  ,add: { color: colors.primary, fontWeight: "900", paddingVertical: 8 }
  ,iconTitle: { flexDirection: "row", alignItems: "center", gap: 9 }
  ,optionIcon: { fontSize: 22, marginRight: 2 }
  ,optionDescription: { color: colors.muted, fontSize: 12, marginTop: 2 }
  ,subLabel: { color: colors.text, fontWeight: "800", fontSize: 14, marginTop: 8 }
  ,statsRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 4 }
  ,statChip: { color: colors.muted, fontSize: 12, fontWeight: "700", paddingHorizontal: 10, paddingVertical: 6, borderRadius: 12, backgroundColor: colors.wash, overflow: "hidden" }
  ,stepperRow: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 20, paddingVertical: 12 }
  ,stepperBtn: { width: 48, height: 48, borderRadius: 24, borderWidth: 1.5, borderColor: colors.border, backgroundColor: colors.card, alignItems: "center", justifyContent: "center" }
  ,stepperValueWrap: { alignItems: "center", minWidth: 96 }
  ,stepperValue: { color: colors.text, fontSize: 34, fontWeight: "900", fontVariant: ["tabular-nums"] }
  ,stepperUnit: { color: colors.muted, fontSize: 12, fontWeight: "700", marginTop: 2 }
  ,emojiRow: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: 10 }
  ,emojiBtn: { width: "18%", minWidth: 60, alignItems: "center", gap: 4, paddingVertical: 10, borderRadius: 16, borderWidth: 1.5, borderColor: colors.border, backgroundColor: colors.card }
  ,emojiBtnActive: { borderColor: colors.primary, backgroundColor: `${colors.primary}1A` }
  ,emojiGlyph: { fontSize: 28 }
  ,emojiLabel: { color: colors.muted, fontSize: 9, fontWeight: "700", textAlign: "center" }
});

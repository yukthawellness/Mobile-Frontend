import React, { useEffect, useMemo, useState } from "react";
import { Alert, FlatList, Pressable, SafeAreaView, ScrollView, StyleSheet, View } from "react-native";
import { Text } from "../../components/Typography";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as ImagePicker from "expo-image-picker";
import { Activity, Bot, Check, CheckCircle2, ChevronLeft, ChevronRight, ClipboardCheck, Clock3, CreditCard, Edit3, FileUp, FlaskConical, Info, LayoutDashboard, Save, ShieldCheck, Target, Trash2, TriangleAlert, TrendingUp } from "lucide-react-native";
import { api } from "../../api";
import { AssessmentQuestion, AssessmentValue, assessmentDefinitions, serializeAssessment, validateSection, visibleQuestions } from "../../assessmentQuestionnaires";
import { useAuth } from "../../auth";
import { secureStorage } from "../../secureStorage";
import { Badge, Button, Card, EmptyState, Field, GlassCard, Header, Metric, Muted, RowButton, Screen, Title } from "../../components";
import { fallbackPrograms } from "../../catalogueFallbacks";
import { localAssessment } from "../../healthLogic";
import { colors } from "../../theme";
import { uploadReportPhoto, UploadedImage } from "../../uploads";
import { programCopy } from "./programContent";
import { EarlyAccessCard } from "../../components/StatusViews";
import { Back, Checklist, NavProps, ProgramIcon, styles as s } from "./screenShared";

export function ProgramDashboardScreen({ navigation, route }: NavProps) {
  const key = String(route?.params?.programKey || "wellness");
  const data = programCopy[key] || programCopy.wellness;
  const [insight, setInsight] = useState<any>(null);
  const [health, setHealth] = useState<any>(null);
  useEffect(() => { api.get<any>(`/ai/insight?programKey=${key}`).then(setInsight).catch(() => setInsight(null)); api.get<any>("/devices/health/summary").then(setHealth).catch(() => undefined); }, [key]);
  const readings: [string, string, string][] = health?.metrics ? [
    ["Steps", health.metrics.steps == null ? "--" : String(Math.round(health.metrics.steps)), "latest sync"],
    ["Resting HR", health.metrics.restingHeartRateBpm == null ? "--" : String(Math.round(health.metrics.restingHeartRateBpm)), "bpm"],
    ["Sleep", health.metrics.sleepHours == null ? "--" : Number(health.metrics.sleepHours).toFixed(1), "hours"],
    ["Glucose", health.metrics.bloodGlucoseMgDl == null ? "--" : String(Math.round(health.metrics.bloodGlucoseMgDl)), "mg/dL"]
  ] : [["Steps", "--", "connect device"], ["Resting HR", "--", "connect device"], ["Sleep", "--", "connect device"], ["Glucose", "--", "when available"]];
  return <Screen><SafeAreaView style={{ flex: 1 }}><ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={s.content}>
    <Back navigation={navigation} title={data.title} />
    <GlassCard contentStyle={{ gap: 10 }}><ProgramIcon icon={data.icon} tone={data.tone} size={54} /><Badge label="YOUR PROGRAM FOCUS" tone="plain" /><Text selectable style={s.big}>{data.focus}</Text><Muted>Your dashboard adapts its priorities, tracking and educational guidance to this program.</Muted></GlassCard>
    <Card><View style={{ flexDirection: "row", alignItems: "center", gap: 9 }}><Target color={data.tone} size={21} /><Text selectable style={s.cardTitle}>Today’s priorities</Text></View>{data.today.map((action, index) => <Pressable key={action} accessibilityRole="button" onPress={() => navigation.push("Utility", { type: "program-tracker", programKey: key, tracker: action })} style={({ pressed }) => ({ minHeight: 54, flexDirection: "row", alignItems: "center", gap: 11, paddingVertical: 9, borderTopWidth: 1, borderTopColor: colors.divider, opacity: pressed ? .7 : 1 })}><CheckCircle2 color={data.tone} size={20} /><View style={{ flex: 1 }}><Text selectable style={{ color: colors.text, fontWeight: "800" }}>{action}</Text><Muted>Priority {index + 1} of {data.today.length}</Muted></View><ChevronRight color={colors.muted} size={18} /></Pressable>)}</Card>
    <GlassCard contentStyle={{ gap: 10 }}><Bot color={data.tone} size={22} /><Badge label="PROGRAM INSIGHT" tone="purple" /><Text selectable style={s.big}>{insight.score}/100</Text><Muted>{insight.recommendation}</Muted><Muted>Why this appears: based on your selected program and available wellness data. This score is educational, not diagnostic.</Muted></GlassCard>
    <Text selectable style={s.cardTitle}>Connected-health snapshot</Text>
    <View style={s.grid}>{readings.map(m => <Metric key={m[0]} label={m[0]} value={m[1]} sub={m[2]} tone={data.tone} />)}</View>
    <Card><View style={{ flexDirection: "row", alignItems: "center", gap: 9 }}><Activity color={data.tone} size={21} /><Text selectable style={s.cardTitle}>Program trackers</Text></View>{data.trackers.map(tracker => <Pressable key={tracker} accessibilityRole="button" onPress={() => navigation.push("Utility", { type: "program-tracker", programKey: key, tracker })} style={({ pressed }) => ({ minHeight: 48, flexDirection: "row", alignItems: "center", gap: 10, borderTopWidth: 1, borderTopColor: colors.divider, opacity: pressed ? .7 : 1 })}><Text selectable style={{ color: colors.text, flex: 1, fontWeight: "700" }}>{tracker}</Text><ChevronRight color={colors.muted} size={18} /></Pressable>)}</Card>
    <Card><View style={{ flexDirection: "row", alignItems: "center", gap: 9 }}><TrendingUp color={data.tone} size={21} /><Text selectable style={s.cardTitle}>Milestone roadmap</Text></View>{data.milestones.map(([timeframe, goal]) => <View key={timeframe} style={{ gap: 5, paddingVertical: 10, borderTopWidth: 1, borderTopColor: colors.divider }}><Badge label={timeframe.toUpperCase()} tone="plain" /><Muted>{goal}</Muted></View>)}</Card>
    <Card><View style={{ flexDirection: "row", alignItems: "center", gap: 9 }}><FlaskConical color={data.tone} size={21} /><Text selectable style={s.cardTitle}>Tests to discuss with your clinician</Text></View>{data.labs.map(test => <Checklist key={test} label={test} />)}<Pressable accessibilityRole="button" onPress={() => navigation.navigate("Tests")} style={{ minHeight: 48, justifyContent: "center" }}><Text selectable style={{ color: data.tone, fontWeight: "900" }}>Explore health tests</Text></Pressable></Card>
    <Card><View style={{ flexDirection: "row", alignItems: "center", gap: 9 }}><TriangleAlert color={colors.gold} size={21} /><Text selectable style={s.cardTitle}>Safety guidance</Text></View><Muted>{data.safety}</Muted></Card>
    <Button title="Ask AI Assistant" onPress={() => navigation.push("AIAssistant", { programKey: key })} />
    <Button title="Review Assessment" onPress={() => navigation.push("AssessmentQuiz", { programKey: key })} />
  </ScrollView></SafeAreaView></Screen>;
}

export function ProgramsNativeScreen({ navigation }: NavProps) {
  const [items, setItems] = useState<any[]>([]);
  useEffect(() => { api.get<any[]>("/programs").then(setItems).catch(() => setItems(fallbackPrograms)); }, []);
  return <Screen><SafeAreaView style={{ flex: 1 }}><FlatList data={items} keyExtractor={x => x._id || x.key} contentContainerStyle={s.list}
    ListHeaderComponent={<><Header title="Programs" subtitle="Personalised journeys for your health goals" /><EarlyAccessCard /></>}
    ListEmptyComponent={<EmptyState icon={Activity} title="Programs are loading" body="We couldn’t load programs just now. Check your connection and try again." actionLabel="Try again" onAction={() => { api.getFresh<any[]>("/programs").then(setItems).catch(() => setItems(fallbackPrograms)); }} />}
    renderItem={({ item }) => { const copy = programCopy[item.key] || programCopy.wellness; return <Pressable onPress={() => navigation.push("ProgramLanding", { programKey: item.key })} style={({ pressed }) => ({ opacity: pressed ? 0.85 : 1 })}><Card><View style={{ flexDirection: "row", gap: 12, alignItems: "flex-start" }}><ProgramIcon icon={copy.icon} tone={copy.tone} /><View style={{ flex: 1 }}><Badge label={(item.badgeType || "program").replaceAll("_", " ")} /><Text style={s.cardTitle}>{item.name}</Text><Muted>{item.tagline || item.description}</Muted></View></View></Card></Pressable>; }}
  /></SafeAreaView></Screen>;
}

export function ProgramLandingScreen({ navigation, route }: NavProps) {
  const key = String(route?.params?.programKey || "pcos");
  const copy = programCopy[key] || programCopy.pcos;
  return <Screen><SafeAreaView style={{ flex: 1 }}><ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={s.content}>
    <Back navigation={navigation} title={copy.title} />
    <GlassCard contentStyle={{ gap: 9 }}><ProgramIcon icon={copy.icon} tone={copy.tone} size={54} /><Badge label="PERSONALISED PROGRAM" /><Text selectable style={s.big}>{copy.title}</Text><Muted>{copy.focus}</Muted></GlassCard>
    <Card><Text selectable style={s.cardTitle}>Key focus areas</Text>{copy.trackers.map(item => <Checklist key={item} label={item} />)}<Muted>{copy.safety}</Muted></Card>
    <Card><Text selectable style={s.cardTitle}>How it works</Text>
      {[["1. Assess", "A condition-specific questionnaire and optional blood-report upload build your baseline."], ["2. Get your plan", "A health score, focus areas and a personalised nutrition + lifestyle plan."], ["3. Track & adjust", "Log meals, symptoms and rituals; your dashboard and guidance adapt each week."]].map(([title, body]) => <View key={title} style={{ paddingVertical: 8, borderTopWidth: 1, borderColor: colors.divider }}><Text selectable style={s.white}>{title}</Text><Muted>{body}</Muted></View>)}
    </Card>
    <Card><Text selectable style={s.cardTitle}>Ideal for</Text><View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 4 }}>{copy.idealFor.map(item => <Badge key={item} label={item} tone="plain" />)}</View></Card>
    <Card><Text selectable style={s.cardTitle}>What you'll unlock</Text>{["Personalised health score with green / amber / red bands", "Blood-report biomarker intelligence", "Nutrition prescription and food guidance", "30 / 90 / 180-day progress roadmap", "AI coach for daily questions"].map(item => <Checklist key={item} label={item} />)}</Card>
    <Card><Text selectable style={s.cardTitle}>What to expect</Text>{copy.outcomes.map(item => <Checklist key={item} label={item} />)}</Card>
    <Card><Text selectable style={s.cardTitle}>Why choose Yuktha</Text>{["Condition-specific, not generic wellness", "Deterministic scoring you can interpret with a clinician", "Your data stays yours — export or delete any time", "Optional products and 1:1 experts, never required"].map(item => <Checklist key={item} label={item} />)}</Card>
    <EarlyAccessCard />
    <RowButton icon={ClipboardCheck} title="Take assessment" subtitle="Condition-specific intake and personalized report" onPress={() => navigation.push("AssessmentQuiz", { programKey: key })} />
    <RowButton icon={CreditCard} title="Optional product bundles" subtitle="Shipped products and private 1:1 services" onPress={() => navigation.push("Plans", { programKey: key })} />
    <RowButton icon={LayoutDashboard} title="Open dashboard" subtitle="Your personalised condition dashboard" onPress={() => navigation.push("ConditionDashboard", { programKey: key })} />
  </ScrollView></SafeAreaView></Screen>;
}

export function AssessmentQuizScreen({ navigation, route }: NavProps) {
  const key = String(route?.params?.programKey || "wellness");
  const definition = assessmentDefinitions[key] || assessmentDefinitions.wellness;
  const { user } = useAuth();
  const [phase, setPhase] = useState<"intro" | "questions" | "review">("intro");
  const [questionIndex, setQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, AssessmentValue>>({});
  const [reports, setReports] = useState<UploadedImage[]>([]);
  const [uploading, setUploading] = useState(false);
  const [savedAt, setSavedAt] = useState<Date | null>(null);
  // SecureStore keys allow only letters, digits, dots, dashes and underscores.
  const draftKey = `assessment-draft.${definition.key}.${definition.version}`;
  const legacyDraftKey = `assessment-draft:${definition.key}:${definition.version}`;
  const accent = assessmentAccent[definition.key] || colors.primary;
  const questions = useMemo(() => definition.sections.flatMap((section, sectionIndex) =>
    visibleQuestions(section, answers).map(question => ({ question, section, sectionIndex }))
  ), [answers, definition]);
  const currentIndex = Math.min(questionIndex, Math.max(questions.length - 1, 0));
  const current = questions[currentIndex];
  const remainingMinutes = Math.max(1, Math.ceil((questions.length - currentIndex) * 12 / 60));

  useEffect(() => {
    (async () => {
      // Drafts used to sit in plaintext AsyncStorage. Read that copy once, then delete it.
      const legacy = await AsyncStorage.getItem(legacyDraftKey).catch(() => null);
      if (legacy) await AsyncStorage.removeItem(legacyDraftKey).catch(() => undefined);
      return (await secureStorage.getItemAsync(draftKey).catch(() => null)) ?? legacy;
    })().then(value => {
      if (value) {
        const draft = JSON.parse(value);
        setAnswers(draft.answers || {});
        setReports(draft.reports || []);
        setQuestionIndex(Math.max(0, Number(draft.questionIndex) || 0));
        setPhase(draft.phase === "review" ? "review" : "intro");
        setSavedAt(draft.savedAt ? new Date(draft.savedAt) : null);
        return;
      }
      const profile = user?.profile || {};
      const onboarding: any = profile.onboarding || {};
      const gender = profile.gender ? `${String(profile.gender).charAt(0).toUpperCase()}${String(profile.gender).slice(1)}` : undefined;
      const optionsFor = (id: string) => definition.sections.flatMap(section => section.questions).find(question => question.id === id)?.options || [];
      const matchingProfileValues = (id: string, values?: string[]) => (values || []).filter(value => optionsFor(id).includes(value));
      const matchedGoals = matchingProfileValues("goals", profile.goals);
      const matchedConditions = matchingProfileValues("conditions", profile.conditions);
      setAnswers({
        ...(onboarding.age ? { age: String(onboarding.age) } : {}),
        ...(gender ? { gender } : {}),
        ...(profile.heightCm ? { height: String(profile.heightCm) } : {}),
        ...(profile.weightKg ? { weight: String(profile.weightKg) } : {}),
        ...(matchedGoals.length ? { goals: matchedGoals } : {}),
        ...(matchedConditions.length ? { conditions: matchedConditions } : {})
      });
    }).catch(() => undefined);
  }, [draftKey, user]);

  useEffect(() => {
    const timer = setTimeout(() => {
      const now = new Date();
      secureStorage.setItemAsync(draftKey, JSON.stringify({ phase, questionIndex: currentIndex, answers, reports, savedAt: now.toISOString() }))
        .then(() => setSavedAt(now))
        .catch(() => undefined);
    }, 350);
    return () => clearTimeout(timer);
  }, [answers, currentIndex, draftKey, phase, reports]);

  useEffect(() => {
    if (questionIndex > Math.max(questions.length - 1, 0)) setQuestionIndex(Math.max(questions.length - 1, 0));
  }, [questionIndex, questions.length]);

  const setAnswer = (question: AssessmentQuestion, value: string) => {
    setAnswers(current => {
      if (question.type !== "multi") return { ...current, [question.id]: value };
      const selected = Array.isArray(current[question.id]) ? current[question.id] as string[] : [];
      if (value === "None" || value === "No medications") return { ...current, [question.id]: selected.includes(value) ? [] : [value] };
      const withoutNone = selected.filter(item => item !== "None" && item !== "No medications");
      const next = withoutNone.includes(value) ? withoutNone.filter(item => item !== value) : [...withoutNone, value];
      if (question.maxSelections && next.length > question.maxSelections) {
        Alert.alert("Selection limit", `Choose up to ${question.maxSelections} options.`);
        return current;
      }
      return { ...current, [question.id]: next };
    });
    if (question.type === "single" || question.type === "scale") {
      setTimeout(() => {
        if (currentIndex >= questions.length - 1) setPhase("review");
        else setQuestionIndex(index => index + 1);
      }, 180);
    }
  };

  const uploadReport = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) return Alert.alert("Permission required", "Allow photo access to attach a blood-report image.");
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 0.82, allowsEditing: false });
    if (result.canceled || !result.assets[0]?.uri) return;
    try {
      setUploading(true);
      const uploaded = await uploadReportPhoto(result.assets[0].uri);
      setReports(current => [...current, uploaded]);
    } catch (error) {
      Alert.alert("Report upload failed", (error as Error).message);
    } finally {
      setUploading(false);
    }
  };

  const removeReport = (index: number) => setReports(currentReports => currentReports.filter((_, reportIndex) => reportIndex !== index));

  const nextQuestion = () => {
    if (!current) return;
    const error = validateSection({ ...current.section, questions: [current.question] }, answers);
    if (error) return Alert.alert("Answer required", error);
    if (currentIndex >= questions.length - 1) setPhase("review");
    else setQuestionIndex(index => index + 1);
  };

  const submit = async () => {
    for (const section of definition.sections) {
      const error = validateSection(section, answers);
      if (error) {
        const target = questions.findIndex(item => item.section.id === section.id && Boolean(validateSection({ ...item.section, questions: [item.question] }, answers)));
        if (target >= 0) setQuestionIndex(target);
        setPhase("questions");
        return Alert.alert("Review required", error);
      }
    }
    const serialized = serializeAssessment(definition, answers);
    await secureStorage.deleteItemAsync(draftKey).catch(() => undefined);
    await AsyncStorage.removeItem(legacyDraftKey).catch(() => undefined);
    navigation.push("AssessmentReport", { programKey: definition.key, answers: serialized, assessmentVersion: definition.version, reportPublicIds: reports.map(item => item.publicId) });
  };

  if (phase === "intro") return <Screen><SafeAreaView style={{ flex: 1 }}><ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={s.content}>
    <Back navigation={navigation} title={definition.title} />
    <GlassCard contentStyle={{ gap: 14 }}><View style={{ width: 52, height: 52, borderRadius: 18, backgroundColor: `${accent}18`, alignItems: "center", justifyContent: "center" }}><ClipboardCheck color={accent} size={26} /></View><Badge label="PERSONALISED ASSESSMENT" tone="green" /><Title>Let’s understand your health patterns</Title><Muted>Answer at your pace. Yuktha will use your responses to create educational wellness indicators and practical next steps.</Muted></GlassCard>
    <View style={s.grid}><Metric label="Questions" value={`${questions.length}`} sub="adaptive flow" tone={accent} /><Metric label="Time" value={`${Math.max(3, Math.ceil(questions.length * 12 / 60))} min`} sub="save anytime" tone={accent} /></View>
    <Card><View style={{ gap: 12 }}>{[
      [ShieldCheck, "Private by design", "Direct identifiers are excluded from AI assessment context."],
      [Save, "Saved automatically", "Close the app and continue from your last question."],
      [Info, "Wellness guidance", "This assessment does not diagnose conditions or replace medical care."]
    ].map(([Icon, title, body]: any) => <View key={title} style={{ flexDirection: "row", gap: 12, alignItems: "flex-start" }}><Icon color={accent} size={20} /><View style={{ flex: 1 }}><Text selectable style={s.white}>{title}</Text><Muted>{body}</Muted></View></View>)}</View></Card>
    {Object.keys(answers).length ? <Card><Badge label="PROFILE REUSED" tone="plain" /><Muted>We prefilled available profile information. You can review and change every answer.</Muted></Card> : null}
    <Button title={savedAt ? "Continue assessment" : "Start assessment"} onPress={() => setPhase("questions")} />
  </ScrollView></SafeAreaView></Screen>;

  if (phase === "review") return <Screen><SafeAreaView style={{ flex: 1 }}><ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={s.content}>
    <Back navigation={{ goBack: () => setPhase("questions") }} title="Review Your Answers" />
    <GlassCard contentStyle={{ gap: 10 }}><Badge label="FINAL REVIEW" tone="green" /><Title>Ready to create your report?</Title><Muted>Review your answers and attached reports. Select any section to make changes before submitting.</Muted></GlassCard>
    {definition.sections.map(section => {
      const sectionQuestions = visibleQuestions(section, answers);
      const answered = sectionQuestions.filter(question => answers[question.id] != null || question.type === "report");
      if (!answered.length) return null;
      return <Card key={section.id}><View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 }}><Text selectable style={s.cardTitle}>{section.title}</Text><Pressable accessibilityRole="button" accessibilityLabel={`Edit ${section.title}`} onPress={() => { const target = questions.findIndex(item => item.section.id === section.id); setQuestionIndex(Math.max(target, 0)); setPhase("questions"); }} style={{ flexDirection: "row", gap: 6, padding: 10 }}><Edit3 color={accent} size={16} /><Text style={{ color: accent, fontWeight: "800" }}>Edit</Text></Pressable></View>{answered.slice(0, 4).map(question => {
        const value = question.type === "report" ? `${reports.length} attached` : answers[question.id];
        return <View key={question.id} style={{ paddingVertical: 7, borderTopWidth: 1, borderColor: colors.divider }}><Muted>{question.label}</Muted><Text selectable style={s.white}>{Array.isArray(value) ? value.join(", ") : value || "Not provided"}</Text></View>;
      })}{answered.length > 4 ? <Muted>+ {answered.length - 4} more answers</Muted> : null}</Card>;
    })}
    <Card><ShieldCheck color={colors.green} size={22} /><Text selectable style={s.cardTitle}>Before you submit</Text><Muted>Your results are educational wellness guidance. Seek qualified medical care for concerning symptoms, pregnancy-related questions, medication decisions, or abnormal blood results.</Muted></Card>
    <Button title="Create my assessment report" onPress={submit} />
  </ScrollView></SafeAreaView></Screen>;

  return <Screen><SafeAreaView style={{ flex: 1 }}><View style={{ flex: 1 }}>
    <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={s.content}>
      <Back navigation={navigation} title={definition.title} />
      <View style={{ height: 7, borderRadius: 99, backgroundColor: colors.disabledBg, overflow: "hidden" }}><View style={{ width: `${((currentIndex + 1) / questions.length) * 100}%`, height: "100%", backgroundColor: accent }} /></View>
      <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 12 }}><Text selectable style={{ color: colors.muted, fontWeight: "800", fontVariant: ["tabular-nums"] }}>QUESTION {currentIndex + 1} OF {questions.length}</Text><View style={{ flexDirection: "row", alignItems: "center", gap: 5 }}><Clock3 color={colors.muted} size={14} /><Muted>~{remainingMinutes} min left</Muted></View></View>
      <Badge label={`SECTION ${current.sectionIndex + 1} · ${current.section.title.toUpperCase()}`} tone="plain" />
      {current.section.description ? <Muted>{current.section.description}</Muted> : null}
      <AssessmentField question={current.question} value={answers[current.question.id]} onChange={value => setAnswer(current.question, value)} onUpload={uploadReport} uploading={uploading} reports={reports} onRemoveReport={removeReport} accent={accent} />
      {helpForQuestion(current.question) ? <Card><View style={{ flexDirection: "row", gap: 10 }}><Info color={accent} size={18} /><View style={{ flex: 1 }}><Text selectable style={s.white}>Why we ask</Text><Muted>{helpForQuestion(current.question)}</Muted></View></View></Card> : null}
      <Card><Muted>Your answers support personalized wellness guidance and do not provide a diagnosis. Medication changes require a qualified clinician.</Muted></Card>
    </ScrollView>
    <View style={{ flexDirection: "row", gap: 10, paddingHorizontal: 24, paddingBottom: 18 }}>
      {currentIndex > 0 ? <Pressable accessibilityRole="button" accessibilityLabel="Previous question" onPress={() => setQuestionIndex(index => Math.max(0, index - 1))} style={[s.iconBtn, { width: 52, height: 52 }]}><ChevronLeft color={colors.text} /></Pressable> : null}
      <View style={{ flex: 1 }}>{current.question.type === "single" || current.question.type === "scale" ? <View style={{ minHeight: 52, alignItems: "center", justifyContent: "center" }}><View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}><Save color={colors.green} size={15} /><Muted>{savedAt ? "Saved automatically" : "Saving…"}</Muted></View></View> : <Button title={currentIndex === questions.length - 1 ? "Review answers" : current.question.optional && !answers[current.question.id] ? "Skip for now" : "Continue"} onPress={nextQuestion} />}</View>
    </View>
  </View></SafeAreaView></Screen>;
}

const assessmentAccent: Record<string, string> = { wellness: "#168C88", beauty: "#9B3C73", autoimmune: "#5865A8", pcos: "#A43D65", diabetes: "#247A87", metabolic: "#B17424", metabolic_reset: "#B17424" };

function helpForQuestion(question: AssessmentQuestion) {
  const label = question.label.toLowerCase();
  if (label.includes("hba1c")) return "HbA1c reflects average blood glucose over roughly the previous two to three months.";
  if (label.includes("waist")) return "Waist circumference can add context to metabolic health patterns beyond weight alone.";
  if (label.includes("stress")) return "Stress can affect sleep, food choices, energy, symptoms, and consistency.";
  if (label.includes("blood report") || label.includes("tests completed")) return "Recent reports help a qualified clinician understand what has already been measured. Yuktha never invents missing values.";
  if (label.includes("medication")) return "Medication context helps keep wellness suggestions conservative. Yuktha will not advise stopping or changing medication.";
  if (label.includes("menstrual") || label.includes("cycle")) return "Cycle patterns can provide useful context for hormonal wellness but do not establish a diagnosis.";
  if (label.includes("glucose monitor")) return "Monitoring frequency and device type help tailor tracking guidance without replacing clinical review.";
  return undefined;
}

function AssessmentField({ question, value, onChange, onUpload, uploading, reports, onRemoveReport, accent }: { question: AssessmentQuestion; value?: AssessmentValue; onChange: (value: string) => void; onUpload: () => void; uploading: boolean; reports: UploadedImage[]; onRemoveReport: (index: number) => void; accent: string }) {
  if (question.type === "report") return <GlassCard contentStyle={{ gap: 12 }}><FileUp color={accent} size={28} /><Text selectable style={s.big}>{question.label}</Text><Muted>Choose clear JPG or PNG images. Files stay in your private report folder; only secure references are linked to this assessment.</Muted><Button title={uploading ? "Uploading securely…" : "Choose report image"} disabled={uploading} onPress={onUpload} />{reports.map((_, index) => <View key={index} style={{ flexDirection: "row", gap: 10, alignItems: "center", padding: 12, borderRadius: 14, backgroundColor: `${colors.green}14` }}><FileUp color={colors.green} size={18} /><Text selectable style={[s.white, { flex: 1 }]}>Report image {index + 1}</Text><Pressable accessibilityRole="button" accessibilityLabel={`Remove report image ${index + 1}`} onPress={() => onRemoveReport(index)} hitSlop={8}><Trash2 color={colors.primary} size={18} /></Pressable></View>)}</GlassCard>;
  const selected = Array.isArray(value) ? value : value ? [value] : [];
  return <View style={{ gap: 16 }}><View><Text selectable style={s.big}>{question.label}</Text>{question.optional ? <Muted>Optional</Muted> : null}</View>{question.type === "number" || question.type === "text" ? <GlassCard><View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}><Field value={typeof value === "string" ? value : ""} onChangeText={onChange} keyboardType={question.type === "number" ? "decimal-pad" : "default"} placeholder={question.unit ? `Enter ${question.unit}` : "Enter your answer"} style={{ flex: 1, fontSize: 20 }} />{question.unit ? <Text selectable style={{ color: accent, fontSize: 16, fontWeight: "900" }}>{question.unit}</Text> : null}</View></GlassCard> : <View style={{ gap: 10 }}>{question.options?.map(option => {
    const active = selected.includes(option);
    return <Pressable accessibilityRole={question.type === "multi" ? "checkbox" : "radio"} accessibilityState={{ checked: active }} key={option} onPress={() => onChange(option)} style={({ pressed }) => ({ minHeight: 56, flexDirection: "row", alignItems: "center", gap: 12, padding: 15, borderRadius: 17, borderCurve: "continuous", borderWidth: active ? 2 : 1.5, borderColor: active ? accent : colors.border, backgroundColor: active ? `${accent}14` : colors.card, opacity: pressed ? 0.76 : 1 })}><View style={{ width: 24, height: 24, borderRadius: question.type === "multi" ? 7 : 12, borderWidth: 1.5, borderColor: active ? accent : colors.faint, backgroundColor: active ? accent : "transparent", alignItems: "center", justifyContent: "center" }}>{active ? <Check color="white" size={15} /> : null}</View><Text selectable style={{ flex: 1, color: colors.text, fontSize: 16, fontWeight: "700" }}>{option}</Text></Pressable>;
  })}</View>}{question.maxSelections ? <Text selectable style={{ color: selected.length === question.maxSelections ? accent : colors.muted, fontWeight: "800", fontVariant: ["tabular-nums"] }}>{selected.length}/{question.maxSelections} selected</Text> : question.type === "multi" ? <Muted>Select all that apply</Muted> : null}</View>;
}

export function AssessmentReportScreen({ navigation, route }: NavProps) {
  const key = String(route?.params?.programKey || "pcos");
  const answers = (route?.params?.answers as string[]) || [];
  const [report, setReport] = useState<any>(localAssessment(key, answers));
  const definition = assessmentDefinitions[key] || assessmentDefinitions.wellness;
  useEffect(() => { api.post<any>("/ai/assessment-report", { programKey: key, answers, assessmentVersion: route?.params?.assessmentVersion, reportPublicIds: route?.params?.reportPublicIds || [] }).then(setReport).catch(() => setReport(localAssessment(key, answers))); }, [answers, key]);
  const scores = Array.isArray(report.scores) && report.scores.length ? report.scores : definition.outputLabels.slice(0, 5).map((label: string) => ({ label: label.replace(" Score", ""), score: report.score }));
  return <Screen><SafeAreaView style={{ flex: 1 }}><ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={s.content}><Back navigation={navigation} title="Assessment Report" /><GlassCard contentStyle={{ gap: 10 }}><Badge label={`${String(report.risk).toUpperCase()} PRIORITY`} tone={report.risk === "high" || report.risk === "urgent" ? "rose" : report.risk === "moderate" ? "amber" : "green"} /><Text selectable style={s.big}>{report.score}/100</Text><Muted>{report.summary}</Muted><Muted>Generated {report.generatedAt ? new Date(report.generatedAt).toLocaleString() : "just now"} · Questionnaire {report.assessmentVersion || route?.params?.assessmentVersion || definition.version}</Muted></GlassCard><View style={s.grid}>{scores.slice(0, 6).map((item: any) => <Metric key={item.label} label={item.label} value={`${item.score}`} sub="wellness indicator" />)}</View><Card><Text selectable style={s.cardTitle}>Why these areas were highlighted</Text>{report.focusAreas?.map((x: string) => <Checklist key={x} label={x} />)}<Muted>The indicators summarize patterns in your answers. They are not validated diagnostic scores and should be interpreted alongside qualified clinical care.</Muted></Card>{report.nextActions?.length ? <Card><Text selectable style={s.cardTitle}>Recommended next steps</Text>{report.nextActions.map((x: string) => <Checklist key={x} label={x} />)}</Card> : null}{report.milestones?.length ? <Card><Text selectable style={s.cardTitle}>Your milestone roadmap</Text>{report.milestones.map((item: any) => <View key={item.timeframe} style={{ paddingVertical: 10, borderTopWidth: 1, borderColor: colors.divider }}><Badge label={String(item.timeframe).toUpperCase()} tone="plain" /><Text selectable style={s.white}>{item.goal}</Text></View>)}</Card> : null}{report.questionsForClinician?.length ? <Card><Text selectable style={s.cardTitle}>Questions for your clinician</Text>{report.questionsForClinician.map((x: string) => <Checklist key={x} label={x} />)}</Card> : null}<Card><ShieldCheck color={colors.green} size={20} /><Text selectable style={s.cardTitle}>Important</Text><Muted>{report.disclaimer || "These patterns are educational and not a diagnosis. Discuss concerning symptoms, pregnancy, medication, or abnormal reports with a qualified clinician."}</Muted></Card><RowButton icon={CreditCard} title="View plans" onPress={() => navigation.push("Plans", { programKey: key })} /><RowButton icon={LayoutDashboard} title="Open dashboard" onPress={() => navigation.push("ConditionDashboard", { programKey: key })} /></ScrollView></SafeAreaView></Screen>;
}

function creditValue(plan: any, kind: "nutritionist" | "doctor") {
  if (plan?.consultationCredits?.[kind] != null) return plan.consultationCredits[kind];
  const feature = (plan?.features || []).find((f: any) => f.key === `${kind}_consultations`);
  return feature?.tierValue ?? "--";
}

function PlanComparison({ plans }: { plans: any[] }) {
  const cols = [...plans].filter(p => p.durationMonths).sort((a, b) => a.durationMonths - b.durationMonths);
  if (cols.length < 2) return null;
  const rows: [string, (p: any) => string][] = [
    // Pricing stays hidden during the early-access test; it is revealed when bundles open.
    ["Price", () => "Soon"],
    ["Product shipments", p => String(p.shipmentCount || p.durationMonths)],
    ["Nutritionist 1:1", p => String(creditValue(p, "nutritionist"))],
    ["Doctor 1:1", p => String(creditValue(p, "doctor"))]
  ];
  return <Card>
    <Text style={s.cardTitle}>Compare bundles</Text>
    <View style={[planTableStyles.row, { borderTopWidth: 0, paddingBottom: 8 }]}>
      <Text style={[planTableStyles.cell, planTableStyles.rowLabel, planTableStyles.head]}>Bundle</Text>
      {cols.map(p => <Text key={p._id || p.label} style={[planTableStyles.cell, planTableStyles.head, (p.isMostPopular || p.isBestValue) ? { color: colors.primary } : null]}>{p.durationMonths} mo</Text>)}
    </View>
    {rows.map(([label, get]) => <View key={label} style={planTableStyles.row}>
      <Text style={[planTableStyles.cell, planTableStyles.rowLabel]}>{label}</Text>
      {cols.map(p => <Text key={(p._id || p.label) + label} style={planTableStyles.cell}>{get(p)}</Text>)}
    </View>)}
    <Muted>Assessments, reports, dashboards and AI features are included with every Yuktha account and are the same across all bundles.</Muted>
  </Card>;
}

const planTableStyles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", paddingVertical: 9, borderTopWidth: 1, borderColor: colors.divider },
  cell: { flex: 1, textAlign: "center", color: colors.text, fontSize: 12, fontWeight: "600" },
  rowLabel: { flex: 1.5, textAlign: "left", color: colors.muted, fontWeight: "700" },
  head: { fontWeight: "900", fontSize: 13, color: colors.text }
});

export function PlansScreen({ navigation, route }: NavProps) {
  const [plans, setPlans] = useState<any[]>([]);
  const key = String(route?.params?.programKey || "pcos");
  useEffect(() => { api.get<any[]>(`/programs/${key}/plans`).then(setPlans).catch(() => setPlans([])); }, [key]);
  return <Screen><SafeAreaView style={{ flex: 1 }}><FlatList data={plans} keyExtractor={x => x._id || x.label} contentContainerStyle={s.list}
    ListHeaderComponent={<><Back navigation={navigation} title="Physical Product Bundles" /><EarlyAccessCard /><Card><ShieldCheck color={colors.green} size={20} /><Text style={s.cardTitle}>What bundle payments will cover</Text><Muted>Razorpay is used only for physical products delivered to your address and the listed private 1:1 services. Core app and AI features are included with your account and do not require this purchase.</Muted></Card><PlanComparison plans={plans} /></>}
    ListEmptyComponent={<EmptyState icon={CreditCard} title="Bundles are on their way" body="Product bundles for this program will appear here soon. Meanwhile, your free early access includes every program feature." actionLabel="Open program dashboard" onAction={() => navigation.push("ConditionDashboard", { programKey: key })} />}
    renderItem={({ item }) => <Card><Badge label={item.isMostPopular ? "MOST POPULAR BUNDLE" : item.isBestValue ? "BEST VALUE BUNDLE" : "PHYSICAL BUNDLE"} tone={item.isMostPopular ? "rose" : "green"} /><Text style={s.big}>Price revealed soon</Text><Text style={s.cardTitle}>{item.label}</Text><Muted>{item.shipmentCount || item.durationMonths} scheduled product shipment(s) to your delivery address.</Muted>{item.includedProducts?.map((product: any) => <Checklist key={product.sku} label={`${product.name || product.sku} - qty ${product.qtyPerShipment || 1} per shipment`} />)}{item.features?.filter((f: any) => f.benefitType === "one_to_one_service").map((f: any) => <Checklist key={f.key || f.label} label={`${f.label}: ${f.tierValue}`} />)}<Muted>Digital access included in this payment: No. App features remain available independently.</Muted><Badge label="ORDERING OPENS SOON" tone="plain" /></Card>}
  /></SafeAreaView></Screen>;
}

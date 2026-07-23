import React, { useEffect, useMemo, useState } from "react";
import { Alert, FlatList, Pressable, SafeAreaView, ScrollView, Text, View } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as ImagePicker from "expo-image-picker";
import { Bot, Check, ChevronLeft, ClipboardCheck, CreditCard, FileUp, LayoutDashboard } from "lucide-react-native";
import { api } from "../../api";
import { AssessmentQuestion, AssessmentValue, assessmentDefinitions, serializeAssessment, validateSection, visibleQuestions } from "../../assessmentQuestionnaires";
import { Badge, Button, Card, EmptyState, Field, GlassCard, Header, Metric, Muted, RowButton, Screen, Title } from "../../components";
import { demoPlans, demoPrograms } from "../../demoData";
import { localAssessment, localInsight } from "../../healthLogic";
import { colors } from "../../theme";
import { uploadReportPhoto, UploadedImage } from "../../uploads";
import { programCopy } from "./programContent";
import { Back, Checklist, NavProps, styles as s } from "./screenShared";

const DEMO_MODE = process.env.EXPO_PUBLIC_DEMO_MODE === "true";

export function ProgramDashboardScreen({ navigation, route }: NavProps) {
  const key = String(route?.params?.programKey || "wellness");
  const data = programCopy[key] || programCopy.wellness;
  const [insight, setInsight] = useState<any>(localInsight(key));
  const [health, setHealth] = useState<any>(null);
  useEffect(() => { api.get<any>(`/ai/insight?programKey=${key}`).then(setInsight).catch(() => setInsight(localInsight(key))); api.get<any>("/devices/health/summary").then(setHealth).catch(() => undefined); }, [key]);
  const readings: [string, string, string][] = health?.metrics ? [
    ["Steps", health.metrics.steps == null ? "--" : String(Math.round(health.metrics.steps)), "latest sync"],
    ["Resting HR", health.metrics.restingHeartRateBpm == null ? "--" : String(Math.round(health.metrics.restingHeartRateBpm)), "bpm"],
    ["Sleep", health.metrics.sleepHours == null ? "--" : Number(health.metrics.sleepHours).toFixed(1), "hours"],
    ["Glucose", health.metrics.bloodGlucoseMgDl == null ? "--" : String(Math.round(health.metrics.bloodGlucoseMgDl)), "mg/dL"]
  ] : [["Steps", "--", "connect device"], ["Resting HR", "--", "connect device"], ["Sleep", "--", "connect device"], ["Glucose", "--", "when available"]];
  return <Screen><SafeAreaView style={{ flex: 1 }}><ScrollView contentContainerStyle={s.content}>
    <Back navigation={navigation} title={data.title} />
    <GlassCard contentStyle={{ gap: 10 }}><Bot color={data.tone} size={22} /><Badge label="AI INSIGHT" tone="purple" /><Text style={s.big}>{insight.score}/100</Text><Muted>{insight.recommendation}</Muted></GlassCard>
    <View style={s.grid}>{readings.map(m => <Metric key={m[0]} label={m[0]} value={m[1]} sub={m[2]} tone={data.tone} />)}</View>
    <Card><Text style={s.cardTitle}>Highest impact actions</Text>{data.actions.map(a => <Checklist key={a} label={a} />)}</Card>
    <Button title="Ask AI Assistant" onPress={() => navigation.navigate("AIAssistant", { programKey: key })} />
  </ScrollView></SafeAreaView></Screen>;
}

export function ProgramsNativeScreen({ navigation }: NavProps) {
  const [items, setItems] = useState<any[]>([]);
  useEffect(() => { api.get<any[]>("/programs").then(setItems).catch(() => setItems(DEMO_MODE ? demoPrograms : [])); }, []);
  return <Screen><SafeAreaView style={{ flex: 1 }}><FlatList data={items} keyExtractor={x => x._id || x.key} contentContainerStyle={s.list}
    ListHeaderComponent={<Header title="Programs" subtitle="Every web program is available as a native journey" />}
    ListEmptyComponent={<EmptyState title="No programs loaded" body="Check backend connectivity or seed programs." />}
    renderItem={({ item }) => <Pressable onPress={() => navigation.navigate("ProgramLanding", { programKey: item.key })}><Card><Badge label={(item.badgeType || "program").replaceAll("_", " ")} /><Text style={s.cardTitle}>{item.name}</Text><Muted>{item.tagline || item.description}</Muted></Card></Pressable>}
  /></SafeAreaView></Screen>;
}

export function ProgramLandingScreen({ navigation, route }: NavProps) {
  const key = String(route?.params?.programKey || "pcos");
  const copy = programCopy[key] || programCopy.pcos;
  return <Screen><SafeAreaView style={{ flex: 1 }}><ScrollView contentContainerStyle={s.content}>
    <Back navigation={navigation} title={copy.title} />
    <GlassCard><Badge label="PERSONALISED PROGRAM" /><Text style={s.big}>{copy.title}</Text><Muted>Assessment, plan selection, dashboards, reminders, reports, and expert support are available in the native app.</Muted></GlassCard>
    <RowButton icon={ClipboardCheck} title="Take assessment" subtitle="Condition-specific intake and personalized report" onPress={() => navigation.navigate("AssessmentQuiz", { programKey: key })} />
    <RowButton icon={CreditCard} title="View plans" subtitle="Pricing cards and payment checkout" onPress={() => navigation.navigate("Plans", { programKey: key })} />
    <RowButton icon={LayoutDashboard} title="Open dashboard" subtitle="Native program dashboard" onPress={() => navigation.navigate("ProgramDashboard", { programKey: key })} />
  </ScrollView></SafeAreaView></Screen>;
}

export function AssessmentQuizScreen({ navigation, route }: NavProps) {
  const key = String(route?.params?.programKey || "wellness");
  const definition = assessmentDefinitions[key] || assessmentDefinitions.wellness;
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Record<string, AssessmentValue>>({});
  const [reports, setReports] = useState<UploadedImage[]>([]);
  const [uploading, setUploading] = useState(false);
  const draftKey = `assessment-draft:${definition.key}:${definition.version}`;
  const section = definition.sections[step];
  const questions = useMemo(() => visibleQuestions(section, answers), [section, answers]);

  useEffect(() => {
    AsyncStorage.getItem(draftKey).then(value => {
      if (!value) return;
      const draft = JSON.parse(value);
      setAnswers(draft.answers || {});
      setReports(draft.reports || []);
      setStep(Math.min(Number(draft.step) || 0, definition.sections.length - 1));
    }).catch(() => undefined);
  }, [draftKey]);

  useEffect(() => {
    AsyncStorage.setItem(draftKey, JSON.stringify({ step, answers, reports })).catch(() => undefined);
  }, [answers, draftKey, reports, step]);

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

  const next = async () => {
    const error = validateSection(section, answers);
    if (error) return Alert.alert("Complete this section", error);
    if (step < definition.sections.length - 1) return setStep(current => current + 1);
    const serialized = serializeAssessment(definition, answers);
    await AsyncStorage.removeItem(draftKey).catch(() => undefined);
    navigation.navigate("AssessmentReport", { programKey: definition.key, answers: serialized, assessmentVersion: definition.version, reportPublicIds: reports.map(item => item.publicId) });
  };

  return <Screen><SafeAreaView style={{ flex: 1 }}><View style={{ flex: 1 }}>
    <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={s.content}>
      <Back navigation={navigation} title={definition.title} />
      <View style={{ height: 7, borderRadius: 99, backgroundColor: colors.disabledBg, overflow: "hidden" }}><View style={{ width: `${((step + 1) / definition.sections.length) * 100}%`, height: "100%", backgroundColor: colors.primary }} /></View>
      <Muted>SECTION {step + 1} OF {definition.sections.length}</Muted>
      <Title>{section.title}</Title>
      {section.description ? <Muted>{section.description}</Muted> : null}
      {questions.map(question => <AssessmentField key={question.id} question={question} value={answers[question.id]} onChange={value => setAnswer(question, value)} onUpload={uploadReport} uploading={uploading} reports={reports} />)}
      <Card><Muted>Your answers support personalized wellness guidance and do not provide a diagnosis. Medication changes require a qualified clinician.</Muted></Card>
    </ScrollView>
    <View style={{ flexDirection: "row", gap: 10, paddingHorizontal: 24, paddingBottom: 18 }}>
      {step > 0 ? <Pressable accessibilityRole="button" onPress={() => setStep(current => current - 1)} style={[s.iconBtn, { width: 52, height: 52 }]}><ChevronLeft color={colors.text} /></Pressable> : null}
      <View style={{ flex: 1 }}><Button title={step === definition.sections.length - 1 ? "Generate Assessment Report" : "Continue"} onPress={next} /></View>
    </View>
  </View></SafeAreaView></Screen>;
}

function AssessmentField({ question, value, onChange, onUpload, uploading, reports }: { question: AssessmentQuestion; value?: AssessmentValue; onChange: (value: string) => void; onUpload: () => void; uploading: boolean; reports: UploadedImage[] }) {
  if (question.type === "report") return <Card><Text style={s.cardTitle}>{question.label}</Text><Muted>JPG or PNG images are uploaded to your private report folder and only references are included with the assessment.</Muted><Button title={uploading ? "Uploading..." : "Choose report image"} disabled={uploading} onPress={onUpload} />{reports.length ? <View style={{ paddingTop: 10, gap: 6 }}>{reports.map((_, index) => <View key={index} style={{ flexDirection: "row", gap: 8, alignItems: "center" }}><FileUp color={colors.green} size={16} /><Muted>Report image {index + 1} attached</Muted></View>)}</View> : null}</Card>;
  const selected = Array.isArray(value) ? value : value ? [value] : [];
  return <Card><Text style={s.cardTitle}>{question.label}{question.optional ? " (Optional)" : ""}</Text>{question.type === "number" || question.type === "text" ? <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}><Field value={typeof value === "string" ? value : ""} onChangeText={onChange} keyboardType={question.type === "number" ? "decimal-pad" : "default"} placeholder={question.unit ? `Enter ${question.unit}` : "Enter your answer"} style={{ flex: 1 }} />{question.unit ? <Muted>{question.unit}</Muted> : null}</View> : <View style={{ gap: 8 }}>{question.options?.map(option => {
    const active = selected.includes(option);
    return <Pressable accessibilityRole={question.type === "multi" ? "checkbox" : "radio"} accessibilityState={{ checked: active }} key={option} onPress={() => onChange(option)} style={{ minHeight: 48, flexDirection: "row", alignItems: "center", gap: 10, padding: 12, borderRadius: 14, borderWidth: 1.5, borderColor: active ? colors.primary : colors.border, backgroundColor: active ? "rgba(155,35,53,0.08)" : "rgba(255,255,255,0.72)" }}><View style={{ width: 22, height: 22, borderRadius: question.type === "multi" ? 7 : 11, borderWidth: 1.5, borderColor: active ? colors.primary : colors.faint, backgroundColor: active ? colors.primary : "transparent", alignItems: "center", justifyContent: "center" }}>{active ? <Check color="white" size={14} /> : null}</View><Text style={{ flex: 1, color: colors.text, fontWeight: "700" }}>{option}</Text></Pressable>;
  })}</View>}{question.maxSelections ? <Muted>{selected.length}/{question.maxSelections} selected</Muted> : null}</Card>;
}

export function AssessmentReportScreen({ navigation, route }: NavProps) {
  const key = String(route?.params?.programKey || "pcos");
  const answers = (route?.params?.answers as string[]) || [];
  const [report, setReport] = useState<any>(localAssessment(key, answers));
  const definition = assessmentDefinitions[key] || assessmentDefinitions.wellness;
  useEffect(() => { api.post<any>("/ai/assessment-report", { programKey: key, answers, assessmentVersion: route?.params?.assessmentVersion, reportPublicIds: route?.params?.reportPublicIds || [] }).then(setReport).catch(() => setReport(localAssessment(key, answers))); }, [answers, key]);
  const scores = Array.isArray(report.scores) && report.scores.length ? report.scores : definition.outputLabels.slice(0, 5).map((label: string) => ({ label: label.replace(" Score", ""), score: report.score }));
  return <Screen><SafeAreaView style={{ flex: 1 }}><ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={s.content}><Back navigation={navigation} title="Assessment Report" /><GlassCard><Badge label={`${String(report.risk).toUpperCase()} PRIORITY`} tone={report.risk === "high" || report.risk === "urgent" ? "rose" : report.risk === "moderate" ? "amber" : "green"} /><Text style={s.big}>{report.score}/100</Text><Muted>{report.summary}</Muted></GlassCard><View style={s.grid}>{scores.slice(0, 6).map((item: any) => <Metric key={item.label} label={item.label} value={`${item.score}`} sub="wellness indicator" />)}</View><Card><Text style={s.cardTitle}>Potential areas to review</Text>{report.focusAreas?.map((x: string) => <Checklist key={x} label={x} />)}<Muted>{report.disclaimer || "These patterns are educational and not a diagnosis. Discuss concerning symptoms, pregnancy, medication, or abnormal reports with a qualified clinician."}</Muted></Card>{report.nextActions?.length ? <Card><Text style={s.cardTitle}>Recommended next steps</Text>{report.nextActions.map((x: string) => <Checklist key={x} label={x} />)}</Card> : null}<RowButton icon={CreditCard} title="View plans" onPress={() => navigation.navigate("Plans", { programKey: key })} /><RowButton icon={LayoutDashboard} title="Open dashboard" onPress={() => navigation.navigate("ProgramDashboard", { programKey: key })} /></ScrollView></SafeAreaView></Screen>;
}

export function PlansScreen({ navigation, route }: NavProps) {
  const [plans, setPlans] = useState<any[]>([]);
  const key = String(route?.params?.programKey || "pcos");
  useEffect(() => { api.get<any[]>(`/programs/${key}/plans`).then(items => setPlans(items.length ? items : (DEMO_MODE ? demoPlans : []))).catch(() => setPlans(DEMO_MODE ? demoPlans : [])); }, [key]);
  return <Screen><SafeAreaView style={{ flex: 1 }}><FlatList data={plans} keyExtractor={x => x._id || x.label} contentContainerStyle={s.list}
    ListHeaderComponent={<><Back navigation={navigation} title="Choose Plan" /><Muted>Select the duration and support level for your program.</Muted></>}
    ListEmptyComponent={<EmptyState title="Plans unavailable" body="Check backend connectivity or seed plans." />}
    renderItem={({ item }) => <Card><Badge label={item.isMostPopular ? "MOST POPULAR" : item.isBestValue ? "BEST VALUE" : "PLAN"} tone={item.isMostPopular ? "rose" : "green"} /><Text style={s.big}>Rs {item.priceInInr}</Text><Text style={s.cardTitle}>{item.label}</Text>{item.faqs?.[0]?.answer ? <Muted>{item.faqs[0].answer}</Muted> : null}{item.features?.map((f: any) => <Checklist key={f.key || f.label} label={`${f.label}: ${f.tierValue === true ? "Included" : f.tierValue === false ? "Not included" : f.tierValue}`} />)}<Button title="Checkout" onPress={() => navigation.navigate("Utility", { type: "checkout", plan: item, programKey: key })} /></Card>}
  /></SafeAreaView></Screen>;
}

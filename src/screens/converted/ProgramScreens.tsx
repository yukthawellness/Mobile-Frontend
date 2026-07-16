import React, { useEffect, useState } from "react";
import { FlatList, Pressable, SafeAreaView, ScrollView, Text, View } from "react-native";
import { Bot, ClipboardCheck, CreditCard, LayoutDashboard } from "lucide-react-native";
import { api } from "../../api";
import { Badge, Button, Card, EmptyState, GlassCard, Header, Metric, Muted, RowButton, Screen, Title } from "../../components";
import { demoPlans, demoPrograms } from "../../demoData";
import { localAssessment, localInsight } from "../../healthLogic";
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
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<string[]>([]);
  const key = String(route?.params?.programKey || "wellness");
  const banks: Record<string, [string, string[]][]> = {
    pcos: [["Cycle pattern", ["Regular", "Occasionally irregular", "Very irregular"]], ["Primary concern", ["Cycles", "Acne or hair", "Weight", "Fertility"]], ["Energy pattern", ["Steady", "Afternoon slump", "Frequently tired"]], ["Current support", ["Medication", "Supplements", "Lifestyle only"]], ["Preferred support", ["AI plan", "Expert consult", "Device tracking"]]],
    diabetes: [["Current glucose control", ["In range", "Variable", "Often high"]], ["Monitoring", ["CGM", "Glucometer", "Not monitoring"]], ["Meal pattern", ["Regular", "Late meals", "Frequent snacks"]], ["Movement", ["Low", "Moderate", "Active"]], ["Preferred support", ["Meal plan", "Expert consult", "Device tracking"]]],
    metabolic: [["Primary goal", ["Lose fat", "Improve energy", "Reduce waist"]], ["Energy pattern", ["Steady", "Afternoon slump", "Frequently tired"]], ["Current routine", ["Beginner", "Consistent", "Advanced"]], ["Sleep", ["Under 6 hours", "6-7 hours", "7+ hours"]], ["Preferred support", ["AI plan", "Expert consult", "Device tracking"]]],
    beauty: [["Primary concern", ["Acne", "Pigmentation", "Hair health", "Dryness"]], ["Skin sensitivity", ["Low", "Moderate", "High"]], ["Current routine", ["Basic", "Consistent", "Advanced"]], ["Lifestyle factor", ["Stress", "Sleep", "Nutrition"]], ["Preferred support", ["Care plan", "Products", "Expert consult"]]],
    autoimmune: [["Current flare load", ["Low", "Moderate", "High"]], ["Main symptom", ["Fatigue", "Pain", "Digestive", "Skin"]], ["Sleep quality", ["Restorative", "Variable", "Poor"]], ["Known triggers", ["Stress", "Food", "Infection", "Unsure"]], ["Preferred support", ["Tracking", "Meal plan", "Expert consult"]]],
    wellness: [["Primary goal", ["Energy", "Sleep", "Stress", "Fitness"]], ["Energy pattern", ["Steady", "Afternoon slump", "Frequently tired"]], ["Current routine", ["Beginner", "Consistent", "Advanced"]], ["Stress load", ["Low", "Moderate", "High"]], ["Preferred support", ["AI plan", "Mindfulness", "Expert consult"]]]
  };
  const assessment = banks[key] || banks[key === "metabolic_reset" ? "metabolic" : "wellness"];
  const questions = assessment.map(item => item[0]);
  const options = assessment.map(item => item[1]);
  const choose = (x: string) => { setAnswers(v => [...v.slice(0, step), x]); step < questions.length - 1 ? setStep(step + 1) : navigation.navigate("AssessmentReport", { programKey: route?.params?.programKey, answers: [...answers, x] }); };
  return <Screen><SafeAreaView style={{ flex: 1 }}><View style={s.content}><Back navigation={navigation} title="Assessment" /><Muted>Step {step + 1} of {questions.length}</Muted><Title>{questions[step]}</Title>{options[step].map(x => <RowButton key={x} title={x} onPress={() => choose(x)} />)}</View></SafeAreaView></Screen>;
}

export function AssessmentReportScreen({ navigation, route }: NavProps) {
  const key = String(route?.params?.programKey || "pcos");
  const answers = (route?.params?.answers as string[]) || [];
  const [report, setReport] = useState<any>(localAssessment(key, answers));
  useEffect(() => { api.post<any>("/ai/assessment-report", { programKey: key, answers }).then(setReport).catch(() => setReport(localAssessment(key, answers))); }, [key]);
  return <Screen><SafeAreaView style={{ flex: 1 }}><ScrollView contentContainerStyle={s.content}><Back navigation={navigation} title="Assessment Report" /><GlassCard><Badge label={`${String(report.risk).toUpperCase()} PRIORITY`} tone={report.risk === "moderate" ? "amber" : "green"} /><Text style={s.big}>{report.score}/100</Text><Muted>{report.summary}</Muted></GlassCard><Card><Text style={s.cardTitle}>Focus areas</Text>{report.focusAreas?.map((x: string) => <Checklist key={x} label={x} />)}</Card><RowButton icon={CreditCard} title="View plans" onPress={() => navigation.navigate("Plans", { programKey: key })} /><RowButton icon={LayoutDashboard} title="Open dashboard" onPress={() => navigation.navigate("ProgramDashboard", { programKey: key })} /></ScrollView></SafeAreaView></Screen>;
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

import React, { useEffect, useState } from "react";
import { Alert, Pressable, SafeAreaView, ScrollView, View } from "react-native";
import { Text } from "../../components/Typography";
import { Heart, Moon, Pause, Play, RotateCcw, ShieldCheck, Star, Wind } from "lucide-react-native";
import { api } from "../../api";
import { Badge, Button, Card, Field, Muted, Screen } from "../../components";
import { colors } from "../../theme";
import { Back, Checklist, NavProps, styles as s } from "./screenShared";

export function NowPlayingScreen({ navigation, route }: NavProps) {
  const params = (route?.params || {}) as any;
  const title = String(params.title || "Guided Session");
  const subtitle = String(params.subtitle || "Guided meditation");
  const durationSec = Number(params.durationSec || 7 * 60);
  const [remaining, setRemaining] = useState(durationSec);
  const [playing, setPlaying] = useState(true);
  const [liked, setLiked] = useState(false);
  const [sleepTimerOn, setSleepTimerOn] = useState(false);

  useEffect(() => {
    if (!playing || remaining <= 0) return;
    const timer = setInterval(() => setRemaining(value => Math.max(0, value - 1)), 1000);
    return () => clearInterval(timer);
  }, [playing, remaining > 0]);

  const elapsed = durationSec - remaining;
  const progress = durationSec ? elapsed / durationSec : 0;
  const format = (secs: number) => `${Math.floor(secs / 60)}:${String(Math.floor(secs % 60)).padStart(2, "0")}`;

  return <Screen><SafeAreaView style={{ flex: 1 }}><ScrollView contentContainerStyle={[s.content, { alignItems: "center" }]}>
    <Back navigation={navigation} title="Now Playing" />
    <View style={{ width: 180, height: 180, borderRadius: 24, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, alignItems: "center", justifyContent: "center", marginVertical: 12 }}><Wind color={colors.primary} size={64} /></View>
    <Text style={[s.big, { textAlign: "center" }]}>{title}</Text>
    <Muted>{subtitle}</Muted>
    <Pressable onPress={() => setLiked(value => !value)} style={{ padding: 10 }}><Heart color={liked ? colors.primary : colors.faint} fill={liked ? colors.primary : "transparent"} size={26} /></Pressable>
    <View style={{ width: "100%", gap: 6 }}>
      <View style={{ height: 6, borderRadius: 3, backgroundColor: colors.divider, overflow: "hidden" }}><View style={{ width: `${Math.min(100, progress * 100)}%`, height: 6, backgroundColor: colors.primary }} /></View>
      <View style={{ flexDirection: "row", justifyContent: "space-between" }}><Muted>{format(elapsed)}</Muted><Muted>{format(durationSec)}</Muted></View>
    </View>
    <View style={{ flexDirection: "row", alignItems: "center", gap: 24, marginVertical: 18 }}>
      <Pressable onPress={() => setRemaining(durationSec)}><RotateCcw color={colors.text} size={24} /></Pressable>
      <Pressable onPress={() => setPlaying(value => !value)} style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: colors.primary, alignItems: "center", justifyContent: "center" }}>{playing && remaining > 0 ? <Pause color="white" size={28} /> : <Play color="white" size={28} />}</Pressable>
      <Pressable onPress={() => setSleepTimerOn(value => !value)}><Moon color={sleepTimerOn ? colors.primary : colors.text} size={24} /></Pressable>
    </View>
    <Button title={sleepTimerOn ? "Sleep Timer: On" : "Sleep Timer"} onPress={() => setSleepTimerOn(value => !value)} />
    {remaining === 0 ? <Card><Badge label="SESSION COMPLETE" tone="green" /><Text style={s.cardTitle}>Nicely done.</Text><Muted>Your guided session is complete.</Muted></Card> : null}
  </ScrollView></SafeAreaView></Screen>;
}

export function PostConsultScreen({ navigation, route }: NavProps) {
  const params = (route?.params || {}) as any;
  const appointment = params.appointment || {};
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const submit = async () => {
    if (!appointment._id) return;
    try {
      setBusy(true);
      await api.post(`/telehealth/appointments/${appointment._id}/feedback`, { rating, comment: comment.trim() || undefined });
      setSubmitted(true);
    } catch (error) {
      Alert.alert("Could not submit feedback", (error as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const notes: string | undefined = appointment.notes;
  const actionItems: string[] = appointment.actionItems || [];

  return <Screen><SafeAreaView style={{ flex: 1 }}><ScrollView contentContainerStyle={s.content}>
    <Back navigation={navigation} title="Consultation Summary" />
    <Card><Text style={s.cardTitle}>{appointment.expertId?.name || "Your consultation"}</Text><Muted>{appointment.scheduledAt ? new Date(appointment.scheduledAt).toLocaleString() : "Recently completed"}</Muted></Card>
    <Card><Text style={s.cardTitle}>Doctor's notes</Text><Muted>{notes || "Your provider has not added notes for this session yet."}</Muted></Card>
    <Card><Text style={s.cardTitle}>Action items</Text>{actionItems.length ? actionItems.map((item, index) => <Checklist key={index} label={item} />) : <Muted>No action items were recorded for this session.</Muted>}</Card>
    <Card>
      <Text style={s.cardTitle}>Rate this session</Text>
      <View style={{ flexDirection: "row", gap: 8 }}>{[1, 2, 3, 4, 5].map(value => <Pressable key={value} accessibilityRole="radio" accessibilityState={{ checked: rating === value }} onPress={() => setRating(value)}><Star color={colors.gold} fill={value <= rating ? colors.gold : "transparent"} size={28} /></Pressable>)}</View>
      <Field value={comment} onChangeText={setComment} multiline placeholder="Share feedback about this consultation (optional)" />
      <Button title={submitted ? "Feedback submitted" : busy ? "Submitting..." : "Submit Feedback"} disabled={submitted || busy || !rating} onPress={submit} />
    </Card>
    <Button title="Book Follow-up" onPress={() => navigation.navigate("Experts")} />
    <Button title="Back to Home" onPress={() => navigation.navigate("Tabs", { screen: "Home" })} />
  </ScrollView></SafeAreaView></Screen>;
}

export function PartnerViewScreen({ navigation, route }: NavProps) {
  const params = (route?.params || {}) as any;
  const shareId = String(params.shareId || "");
  const [summary, setSummary] = useState<any>(null);
  const [error, setError] = useState("");
  useEffect(() => { if (shareId) api.get<any>(`/partners/${shareId}/summary`).then(setSummary).catch(cause => setError((cause as Error).message)); }, [shareId]);

  const programNames: Record<string, string> = { pcos: "PCOS Reversal", metabolic: "Metabolic Reset", diabetes: "Diabetes Care", autoimmune: "Autoimmune Support", beauty: "Beauty & Skin", wellness: "Wellness" };
  const sections: string[] = summary?.sections || [];

  return <Screen><SafeAreaView style={{ flex: 1 }}><ScrollView contentContainerStyle={s.content}>
    <Back navigation={navigation} title={summary?.ownerName ? `${summary.ownerName}'s Health` : "Shared Health"} />
    <Badge label="READ ONLY" tone="plain" />
    {error ? <Card><Text style={s.cardTitle}>Unable to load</Text><Muted>{error}</Muted></Card> : null}
    {!summary && !error ? <Card><Text style={s.cardTitle}>Loading shared summary...</Text></Card> : null}
    {summary && (sections.includes("health_score") || sections.includes("cycle_phase")) ? <Card><Text style={s.cardTitle}>Current programme focus</Text><Badge label={programNames[summary.programKey] || "Wellness"} tone="rose" /></Card> : null}
    {summary?.dailyRituals ? <Card><Text style={s.cardTitle}>Daily ritual progress (7 days)</Text><Text style={s.big}>{summary.dailyRituals.completed}/{summary.dailyRituals.scheduled}</Text><Muted>{summary.dailyRituals.consistencyPct}% consistency this week</Muted></Card> : null}
    {sections.includes("activity") ? <Card><Text style={s.cardTitle}>Activity levels</Text>{summary?.activity ? <><Text style={s.big}>{summary.activity.steps ?? "--"} steps</Text><Muted>{summary.activity.activeMinutes ?? "--"} active minutes - synced {summary.activity.lastSyncedAt ? new Date(summary.activity.lastSyncedAt).toLocaleDateString() : "recently"}</Muted></> : <Muted>No wearable data has been synced yet.</Muted>}</Card> : null}
    <Card><ShieldCheck color={colors.green} size={20} /><Text style={s.cardTitle}>Privacy</Text><Muted>You can only see the sections this person chose to share. They can revoke access at any time from their Partner Sharing settings.</Muted></Card>
  </ScrollView></SafeAreaView></Screen>;
}

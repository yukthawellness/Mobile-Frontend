import React, { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, SafeAreaView, ScrollView, StyleSheet, View } from "react-native";
import NetInfo from "@react-native-community/netinfo";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useNavigation } from "@react-navigation/native";
import { AlertTriangle, CheckCircle2, ChevronRight, Gift, Sparkles, WifiOff } from "lucide-react-native";
import { Text } from "./Typography";
import { Button, Card, Muted, Screen } from "../components";
import { api } from "../api";
import { useAuth } from "../auth";
import { colors, spacing } from "../theme";

type AppIcon = React.ComponentType<{ color?: string; size?: number }>;

/** Full-screen message with an icon and up to two actions. Shared by the offline, error and coming-soon views. */
export function StatusView({ icon: Icon, title, body, actionLabel, onAction, secondaryLabel, onSecondary, children }: { icon: AppIcon; title: string; body: string; actionLabel?: string; onAction?: () => void; secondaryLabel?: string; onSecondary?: () => void; children?: React.ReactNode }) {
  return <View style={styles.status}>
    <View style={styles.statusIcon}><Icon color={colors.primary} size={34} /></View>
    <Text selectable accessibilityRole="header" style={styles.statusTitle}>{title}</Text>
    <Muted>{body}</Muted>
    {children}
    {actionLabel && onAction ? <View style={styles.statusAction}><Button title={actionLabel} onPress={onAction} /></View> : null}
    {secondaryLabel && onSecondary ? <Pressable accessibilityRole="button" hitSlop={8} onPress={onSecondary}><Text style={styles.link}>{secondaryLabel}</Text></Pressable> : null}
  </View>;
}

const isOffline = (state: { isConnected: boolean | null; isInternetReachable?: boolean | null }) => state.isConnected === false || state.isInternetReachable === false;

/** Thin banner pinned to the top of the app while the device has no internet connection. */
export function OfflineBanner() {
  const insets = useSafeAreaInsets();
  const [offline, setOffline] = useState(false);
  useEffect(() => NetInfo.addEventListener(state => setOffline(isOffline(state))), []);
  if (!offline) return null;
  return <View accessibilityRole="alert" accessibilityLiveRegion="polite" style={[styles.banner, { paddingTop: insets.top + 6 }]}>
    <WifiOff color={colors.white} size={16} />
    <Text style={styles.bannerText}>You’re offline. Some information may be out of date.</Text>
  </View>;
}

/** Shown in place of the app when a screen crashes, so members see a way forward rather than a blank screen. */
export function AppErrorFallback({ resetError }: { resetError: () => void }) {
  return <Screen><SafeAreaView style={{ flex: 1 }}><StatusView icon={AlertTriangle} title="Something went wrong" body="This screen ran into a problem. Our team has been notified. Please try again." actionLabel="Try again" onAction={resetError} /></SafeAreaView></Screen>;
}

/** Startup failure: usually no connection, sometimes the server is unreachable. */
export function ConnectionErrorScreen({ message, onRetry, onSignOut }: { message: string; onRetry: () => void; onSignOut?: () => void }) {
  return <Screen><SafeAreaView style={{ flex: 1 }}><StatusView icon={WifiOff} title="Can’t connect right now" body={message} actionLabel="Try again" onAction={onRetry} secondaryLabel={onSignOut ? "Sign out" : undefined} onSecondary={onSignOut} /></SafeAreaView></Screen>;
}

export function ComingSoon({ title, body, children }: { title: string; body: string; children?: React.ReactNode }) {
  return <ScrollView contentContainerStyle={styles.comingSoon}>
    <StatusView icon={Sparkles} title={title} body={body} />
    <View style={styles.soonBadge}><Text style={styles.soonBadgeText}>COMING SOON</Text></View>
    {children}
  </ScrollView>;
}

export const earlyAccessActive = (user: any) => {
  const endsAt = user?.membership?.earlyAccess?.endsAt;
  return Boolean(endsAt && new Date(endsAt) > new Date());
};

// Everything the early-access month unlocks, each opening the feature it describes. Physical product
// shipments and paid 1:1 consultations are not part of the free month, so they are not listed.
const earlyAccessBenefits: { label: string; open: (navigation: any) => void }[] = [
  { label: "Condition-specific health assessment and personalised score", open: n => n.navigate("Tabs", { screen: "Programs" }) },
  { label: "Full condition dashboard with 30 / 90 / 180-day roadmap", open: n => n.push("ConditionDashboard", { programKey: "wellness" }) },
  { label: "AI health coach for your daily questions", open: n => n.push("AIAssistant") },
  { label: "Food AI meal scans with calorie and glucose impact", open: n => n.push("Utility", { type: "camera" }) },
  { label: "Blood-report biomarker insights", open: n => n.push("Utility", { type: "reports" }) },
  { label: "Daily tracking, reminders and progress", open: n => n.navigate("Tabs", { screen: "Track" }) },
  { label: "Apple Health, Health Connect and wearable sync", open: n => n.push("Utility", { type: "devices" }) }
];

/** Free one-month early-access offer. No payment: one tap claims it, then it lists every benefit unlocked. */
export function EarlyAccessCard() {
  const navigation = useNavigation<any>();
  const { user, reload } = useAuth();
  const [claiming, setClaiming] = useState(false);
  const [error, setError] = useState("");
  const endsAt = (user as any)?.membership?.earlyAccess?.endsAt;
  const claim = async () => {
    setClaiming(true);
    setError("");
    try { await api.post("/users/me/early-access"); await reload(); }
    catch (e) { setError((e as Error).message || "Could not claim early access. Please try again."); }
    finally { setClaiming(false); }
  };
  if (endsAt) {
    const active = new Date(endsAt) > new Date();
    return <Card contentStyle={styles.offer}>
      <View style={styles.offerHead}><CheckCircle2 color={colors.green} size={22} /><Text selectable style={styles.offerTitle}>{active ? "Your free early access is active" : "Your early access month has ended"}</Text></View>
      <Muted>{active ? `No payment needed. Every plan benefit below is yours until ${new Date(endsAt).toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" })}.` : "Thank you for testing Yuktha. We’ll let you know as soon as plans are available."}</Muted>
      {active ? earlyAccessBenefits.map(item => <Pressable key={item.label} accessibilityRole="button" onPress={() => item.open(navigation)} style={({ pressed }) => [styles.benefit, pressed && { opacity: .7 }]}>
        <CheckCircle2 color={colors.green} size={18} /><Text selectable style={styles.benefitText}>{item.label}</Text><ChevronRight color={colors.muted} size={18} />
      </Pressable>) : null}
    </Card>;
  }
  return <Card contentStyle={styles.offer}>
    <View style={styles.offerHead}><Gift color={colors.primary} size={22} /><Text selectable style={styles.offerTitle}>Prices will be revealed soon</Text></View>
    <Muted>As an early access member you get every Yuktha plan benefit free for 1 month while we test. No payment or card needed.</Muted>
    {error ? <Text selectable style={styles.error}>{error}</Text> : null}
    {claiming ? <ActivityIndicator color={colors.primary} /> : <Button title="Click here for free 1 month access" onPress={() => { void claim(); }} />}
  </Card>;
}

const styles = StyleSheet.create({
  status: { flexGrow: 1, padding: spacing.xl, gap: 12, alignItems: "center", justifyContent: "center" },
  statusIcon: { width: 76, height: 76, borderRadius: 38, backgroundColor: colors.mint, alignItems: "center", justifyContent: "center", marginBottom: 6 },
  statusTitle: { color: colors.text, fontSize: 22, lineHeight: 28, fontWeight: "800", textAlign: "center" },
  statusAction: { alignSelf: "stretch", marginTop: 8 },
  link: { color: colors.primary, fontWeight: "800", paddingVertical: 8 },
  banner: { position: "absolute", top: 0, left: 0, right: 0, zIndex: 10, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingHorizontal: spacing.md, paddingBottom: 8, backgroundColor: colors.deep },
  bannerText: { color: colors.white, fontSize: 13, fontWeight: "700", flexShrink: 1 },
  comingSoon: { flexGrow: 1, padding: spacing.lg, paddingBottom: 110, gap: 16, justifyContent: "center" },
  soonBadge: { alignSelf: "center", paddingHorizontal: 14, paddingVertical: 6, borderRadius: 999, backgroundColor: `${colors.primary}1A`, borderWidth: 1, borderColor: colors.primary },
  soonBadgeText: { color: colors.primary, fontSize: 11, fontWeight: "900", letterSpacing: 1 },
  offer: { gap: 10 },
  offerHead: { flexDirection: "row", alignItems: "center", gap: 10 },
  offerTitle: { color: colors.text, fontSize: 17, fontWeight: "800", flex: 1 },
  error: { color: colors.crimson, fontSize: 13 },
  benefit: { minHeight: 44, flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 8, borderTopWidth: 1, borderTopColor: colors.divider },
  benefitText: { flex: 1, color: colors.text, fontSize: 14, fontWeight: "700" }
});

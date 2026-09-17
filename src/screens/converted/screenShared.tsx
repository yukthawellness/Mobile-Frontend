import React, { useRef, useState } from "react";
import { Modal, Pressable, SafeAreaView, StyleSheet, View } from "react-native";
import { Text } from "../../components/Typography";
import { WebView, WebViewMessageEvent } from "react-native-webview";
import { Check, ChevronLeft } from "lucide-react-native";
import { api } from "../../api";
import { createCheckoutAttempt } from "../../paymentState";
import { Button } from "../../components";
import { colors, spacing } from "../../theme";
import { ProgramIconKey } from "./programContent";
import { programIcons } from "./programIcons";

export type NavProps = { navigation?: any; route?: { params?: Record<string, unknown> } };

export function useRazorpayOrder() {
  const [checkout, setCheckout] = useState<any>(null);
  const [busy, setBusy] = useState(false);
  const attempt = useRef(createCheckoutAttempt());
  const pending = useRef<Promise<any> | null>(null);
  const create = (payload: Record<string, unknown>) => {
    if (pending.current) return pending.current;
    setBusy(true);
    pending.current = api.post<any>("/payments/razorpay/orders", attempt.current(payload)).then(created => {
      if (!created.keyId || !created.razorpayOrder?.id) throw new Error("Razorpay checkout configuration is incomplete");
      setCheckout(created);
      return created;
    }).catch(error => {
      if (error?.code === "CHECKOUT_EXPIRED") attempt.current = createCheckoutAttempt();
      throw error;
    }).finally(() => { pending.current = null; setBusy(false); });
    return pending.current;
  };
  const close = () => { setCheckout(null); setBusy(false); };
  return { checkout, busy, setBusy, create, close };
}

export async function readRazorpayMessage(event: WebViewMessageEvent, checkout: any) {
  const message = JSON.parse(event.nativeEvent.data || "{}");
  if (message.type === "dismissed") return { status: "dismissed" as const };
  if (message.type === "failed") return { status: "failed" as const, error: message.error || "Payment was not completed." };
  if (message.type !== "success") return { status: "ignored" as const };
  if (message.razorpay_order_id !== checkout?.razorpayOrder?.id) throw new Error("Payment order mismatch");
  const verified = await api.post<any>("/payments/razorpay/verify", {
    razorpayOrderId: message.razorpay_order_id,
    razorpayPaymentId: message.razorpay_payment_id,
    razorpaySignature: message.razorpay_signature
  });
  return { status: "success" as const, verified };
}

function razorpayCheckoutHtml(checkout: any, description: string) {
  const options = { key: checkout.keyId, order_id: checkout.razorpayOrder.id, amount: checkout.razorpayOrder.amount, currency: checkout.razorpayOrder.currency || "INR", name: "Yuktha Wellness", description, modal: { ondismiss: "notifyDismissed" } };
  const safeOptions = JSON.stringify(options).replace(/</g, "\\u003c").replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");
  return `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body{margin:0;background:#fff;height:100%}#status{font-family:system-ui;padding:24px;color:#444}</style></head><body><div id="status">Opening secure payment...</div><script src="https://checkout.razorpay.com/v1/checkout.js"></script><script>const send=(payload)=>window.ReactNativeWebView.postMessage(JSON.stringify(payload));const options=${safeOptions};options.handler=(response)=>send({type:'success',...response});options.modal={ondismiss:()=>send({type:'dismissed'})};try{const gateway=new Razorpay(options);gateway.on('payment.failed',(response)=>send({type:'failed',error:response.error&&response.error.description}));gateway.open();}catch(error){send({type:'failed',error:error.message||'Unable to open checkout'});}</script></body></html>`;
}

export function RazorpayCheckoutModal({ checkout, onMessage, onCancel, description }: { checkout: any; onMessage: (event: WebViewMessageEvent) => void; onCancel: () => void; description: string }) {
  return <Modal visible={!!checkout} animationType="slide" onRequestClose={onCancel}><SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}><View style={{ padding: 12 }}><Button title="Cancel payment" onPress={onCancel} /></View>{checkout ? <WebView source={{ html: razorpayCheckoutHtml(checkout, description), baseUrl: "https://checkout.razorpay.com" }} onMessage={onMessage} javaScriptEnabled domStorageEnabled setSupportMultipleWindows={false} originWhitelist={["https://*", "about:blank"]} /> : null}</SafeAreaView></Modal>;
}

export function Back({ navigation, title }: { navigation: any; title: string }) {
  return <View style={styles.backRow}><Pressable accessibilityRole="button" accessibilityLabel="Go back" hitSlop={8} onPress={() => navigation.goBack()} style={styles.iconBtn}><ChevronLeft color={colors.text} size={20} /></Pressable><Text numberOfLines={1} style={styles.navTitle}>{title}</Text><View style={styles.headerSpacer} /></View>;
}

export function ProgramIcon({ icon, tone, size = 46 }: { icon: ProgramIconKey | React.ComponentType<{ color?: string; size?: number }>; tone: string; size?: number }) {
  const Icon = typeof icon === "string" ? programIcons[icon] : icon;
  return <View style={[styles.programIconBadge, { width: size, height: size, borderRadius: size / 2, backgroundColor: `${tone}1F`, borderColor: `${tone}33` }]}><Icon color={tone} size={size * 0.5} /></View>;
}

export function Checklist({ label }: { label: string }) {
  return <View style={styles.check}><View style={styles.checkDot}><Check color="white" size={12} /></View><Text style={styles.white}>{label}</Text></View>;
}

export const styles = StyleSheet.create({
  content: { padding: spacing.lg, gap: 14, paddingBottom: 110 },
  list: { padding: spacing.lg, gap: 12, paddingBottom: 110 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  cardTitle: { color: colors.text, fontSize: 17, fontWeight: "800", marginVertical: 8 },
  big: { color: colors.text, fontSize: 28, fontWeight: "900", marginVertical: 8 },
  price: { color: colors.primary, fontSize: 18, fontWeight: "900", marginTop: 10 },
  white: { color: colors.text, fontWeight: "700" },
  backRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 4 },
  navTitle: { flex: 1, color: colors.text, fontSize: 18, fontWeight: "900", textAlign: "center", paddingHorizontal: 8 },
  headerSpacer: { width: 42, height: 42 },
  iconBtn: { width: 42, height: 42, borderRadius: 21, backgroundColor: colors.wash, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: colors.border },
  check: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 8 },
  checkDot: { width: 22, height: 22, borderRadius: 11, backgroundColor: colors.primary, alignItems: "center", justifyContent: "center" },
  bubble: { alignSelf: "flex-start", maxWidth: "86%", padding: 12, borderRadius: 16, backgroundColor: colors.card, marginVertical: 5, borderWidth: 1, borderColor: colors.border },
  userBubble: { alignSelf: "flex-end", backgroundColor: `${colors.primary}1A`, borderColor: colors.primary },
  inputRow: { flexDirection: "row", gap: 10, alignItems: "center" }
  ,visualRow: { flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 2 }
  ,visualIcon: { width: 42, height: 42, borderRadius: 21, backgroundColor: "rgba(240,90,79,0.10)", alignItems: "center", justifyContent: "center" }
  ,programIconBadge: { alignItems: "center", justifyContent: "center", borderWidth: 1 }
});

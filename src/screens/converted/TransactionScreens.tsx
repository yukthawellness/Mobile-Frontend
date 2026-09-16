import React, { useState } from "react";
import { Alert, SafeAreaView, ScrollView, View } from "react-native";
import { Text } from "../../components/Typography";
import * as FileSystem from "expo-file-system/legacy";
import * as Sharing from "expo-sharing";
import { CheckCircle2, Package, Sparkles, Truck } from "lucide-react-native";
import { Badge, Button, Card, Field, Muted, Screen } from "../../components";
import { paymentOutcome } from "../../paymentState";
import { colors } from "../../theme";
import { Back, NavProps, RazorpayCheckoutModal, readRazorpayMessage, styles as s, useRazorpayOrder } from "./screenShared";

export function StoreCheckoutScreen({ navigation, route }: NavProps) {
  const params = (route?.params || {}) as any;
  const items: any[] = params.items || [];
  const total = Number(params.amountInInr || items.reduce((sum, it) => sum + (it.priceAtAddInInr || it.productId?.priceInInr || 0) * (it.qty || 1), 0));
  const [address, setAddress] = useState("");
  const [status, setStatus] = useState("");
  const { checkout, busy, create, close } = useRazorpayOrder();

  const handleMessage = async (event: any) => {
    try {
      const result = await readRazorpayMessage(event, checkout);
      if (result.status === "dismissed") { close(); setStatus("Payment was cancelled."); return; }
      if (result.status === "failed") { close(); setStatus(result.error!); return; }
      if (result.status !== "success") return;
      close();
      navigation.replace("OrderConfirmation", { verified: result.verified, items, total, address });
    } catch (error) {
      setStatus((error as Error).message || "Payment verification failed.");
      close();
    }
  };

  const placeOrder = async () => {
    try {
      await create({ source: "store", items: items.map(entry => ({ productId: String(entry.productId?._id || entry.productId || entry._id), qty: Number(entry.qty || 1) })), deliveryAddress: address, notes: { mobile: "true" } });
      setStatus("Secure checkout opened.");
    } catch (error) {
      setStatus((error as any)?.description || (error as Error).message || "Payment was not completed.");
    }
  };

  return <Screen><SafeAreaView style={{ flex: 1 }}><ScrollView contentContainerStyle={s.content}>
    <Back navigation={navigation} title="Store Checkout" />
    <Card><Text style={s.cardTitle}>Delivery address</Text><Muted>Where should this order be delivered?</Muted><Field value={address} onChangeText={setAddress} multiline placeholder="Full delivery address, including PIN code" /></Card>
    <Card><Text style={s.cardTitle}>Order summary</Text>{items.map((it: any, index: number) => <View key={it._id || index} style={{ flexDirection: "row", justifyContent: "space-between", paddingVertical: 6 }}><Muted>{it.productId?.name || "Product"} x{it.qty || 1}</Muted><Text style={s.white}>Rs {(it.priceAtAddInInr || it.productId?.priceInInr || 0) * (it.qty || 1)}</Text></View>)}<View style={{ borderTopWidth: 1, borderTopColor: colors.divider, marginTop: 8, paddingTop: 8, flexDirection: "row", justifyContent: "space-between" }}><Text style={s.cardTitle}>Total</Text><Text style={s.big}>Rs {total}</Text></View></Card>
    <Card><Text style={s.cardTitle}>Payment</Text><Muted>Pay securely with UPI, card, or netbanking through Razorpay. The server verifies and recalculates the final amount before confirming your order.</Muted></Card>
    <Button title={busy ? "Opening secure checkout..." : "Place Order"} disabled={busy || address.trim().length < 8 || !items.length} onPress={placeOrder} />
    {status ? <Card><Text style={s.cardTitle}>{status}</Text></Card> : null}
  </ScrollView><RazorpayCheckoutModal checkout={checkout} onMessage={handleMessage} onCancel={() => { close(); setStatus("Payment was cancelled."); }} description="Yuktha store order" /></SafeAreaView></Screen>;
}

export function OrderConfirmationScreen({ navigation, route }: NavProps) {
  const params = (route?.params || {}) as any;
  const verified = params.verified || {};
  const items: any[] = params.items || [];
  const outcome = paymentOutcome(verified);
  const total = verified.order?.amountInInr;
  const orderId = verified.order?._id || verified._id || verified.razorpayOrderId;

  const downloadReceipt = async () => {
    try {
      const payload = { orderId, items: items.map(it => ({ name: it.productId?.name || "Product", qty: it.qty || 1 })), total, address: params.address, confirmedAt: new Date().toISOString() };
      const uri = `${FileSystem.cacheDirectory}yuktha-receipt-${Date.now()}.json`;
      await FileSystem.writeAsStringAsync(uri, JSON.stringify(payload, null, 2));
      if (await Sharing.isAvailableAsync()) await Sharing.shareAsync(uri, { mimeType: "application/json", dialogTitle: "Save Yuktha receipt" });
      else Alert.alert("Receipt prepared", uri);
    } catch (error) { Alert.alert("Could not prepare receipt", (error as Error).message); }
  };

  return <Screen><SafeAreaView style={{ flex: 1 }}><ScrollView contentContainerStyle={s.content}>
    <Back navigation={navigation} title={outcome.title} />
    <Card><View style={{ alignItems: "center", gap: 10, paddingVertical: 10 }}><CheckCircle2 color={outcome.ready ? colors.green : colors.gold} size={52} /><Text style={s.big}>{outcome.title}</Text><Muted>{outcome.message}</Muted><Muted>{orderId ? `Order ${String(orderId).slice(-8).toUpperCase()}` : "Check order history for updates."}</Muted>{outcome.ready ? <Badge label="ESTIMATED DELIVERY: 5-7 BUSINESS DAYS" tone="green" /> : null}</View></Card>
    <Card><Text style={s.cardTitle}>Order summary</Text>{items.map((it: any, index: number) => <View key={it._id || index} style={{ flexDirection: "row", justifyContent: "space-between", paddingVertical: 6 }}><Muted>{it.productId?.name || "Product"} x{it.qty || 1}</Muted></View>)}{total != null ? <View style={{ borderTopWidth: 1, borderTopColor: colors.divider, marginTop: 8, paddingTop: 8, flexDirection: "row", justifyContent: "space-between" }}><Text style={s.cardTitle}>Total paid</Text><Text style={s.big}>Rs {total}</Text></View> : null}</Card>
    <Button title="Go to Dashboard" onPress={() => navigation.navigate("Tabs", { screen: "Home" })} />
    <Button title="Track Order" icon={Truck} onPress={() => navigation.push("Utility", { type: "orders" })} />
    {outcome.ready ? <Button title="Download Receipt" icon={Package} onPress={downloadReceipt} /> : null}
  </ScrollView></SafeAreaView></Screen>;
}

export function PaymentConfirmationScreen({ navigation, route }: NavProps) {
  const params = (route?.params || {}) as any;
  const plan = params.plan || {};
  const outcome = paymentOutcome(params.verified);
  const themeKey = String(params.themeKey || plan.programKey || "wellness");
  const programNames: Record<string, string> = { pcos: "PCOS Reversal", metabolic: "Metabolic Reset", diabetes: "Diabetes Care", autoimmune: "Autoimmune Support", beauty: "Beauty & Skin", wellness: "Wellness" };
  const startDate = new Date();
  const duration = plan.durationMonths ? `${plan.durationMonths} month${plan.durationMonths === 1 ? "" : "s"}` : plan.shipmentCount ? `${plan.shipmentCount} shipment${plan.shipmentCount === 1 ? "" : "s"}` : "";
  const endDate = new Date(startDate);
  if (plan.durationMonths) endDate.setMonth(endDate.getMonth() + Number(plan.durationMonths));

  return <Screen><SafeAreaView style={{ flex: 1 }}><ScrollView contentContainerStyle={s.content}>
    <Back navigation={navigation} title={outcome.title} />
    <Card><View style={{ alignItems: "center", gap: 10, paddingVertical: 10 }}><Sparkles color={colors.gold} size={52} /><Text style={s.big}>{outcome.ready ? `Welcome to ${programNames[themeKey] || "Yuktha"}` : outcome.title}</Text><Muted>{outcome.message}</Muted></View></Card>
    {outcome.ready ? <Card><Text style={s.cardTitle}>Plan details</Text>
      <View style={{ flexDirection: "row", justifyContent: "space-between", paddingVertical: 6 }}><Muted>Programme</Muted><Text style={s.white}>{plan.label || programNames[themeKey] || "Yuktha"}</Text></View>
      {duration ? <View style={{ flexDirection: "row", justifyContent: "space-between", paddingVertical: 6 }}><Muted>Duration</Muted><Text style={s.white}>{duration}</Text></View> : null}
      <View style={{ flexDirection: "row", justifyContent: "space-between", paddingVertical: 6 }}><Muted>Start date</Muted><Text style={s.white}>{startDate.toLocaleDateString()}</Text></View>
      {plan.durationMonths ? <View style={{ flexDirection: "row", justifyContent: "space-between", paddingVertical: 6 }}><Muted>End date</Muted><Text style={s.white}>{endDate.toLocaleDateString()}</Text></View> : null}
      {params.verified?.order?.amountInInr != null ? <View style={{ flexDirection: "row", justifyContent: "space-between", paddingVertical: 6 }}><Muted>Amount paid</Muted><Text style={s.price}>Rs {params.verified.order.amountInInr}</Text></View> : null}
    </Card> : null}
    <Button title="Order history" onPress={() => navigation.push("Utility", { type: "orders" })} />
    <Button title="Go to My Dashboard" onPress={() => navigation.push("ConditionDashboard", { programKey: themeKey })} />
  </ScrollView></SafeAreaView></Screen>;
}

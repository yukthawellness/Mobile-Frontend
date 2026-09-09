import React, { useState } from "react";
import { ActivityIndicator, Alert, Platform, SafeAreaView, ScrollView, View } from "react-native";
import { Text } from "../../components/Typography";
import { Activity, Bluetooth, Check, HeartPulse, Radio, ShieldCheck, Wind } from "lucide-react-native";
import { api } from "../../api";
import { Badge, Button, Card, Muted, Screen } from "../../components";
import { colors } from "../../theme";
import { Back, Checklist, NavProps, styles as s } from "./screenShared";

type GenericKind = "ring" | "bp" | "glucometer" | "breath";
const GENERIC_DEVICES: Record<GenericKind, { title: string; name: string; type: string; vendor: string; icon: any; tips: string[] }> = {
  ring: { title: "Smart Ring", name: "Smart Ring", type: "other", vendor: "Bluetooth", icon: Radio, tips: ["Charge the ring above 20%", "Keep it within 1 m of your phone", "Open the ring's manufacturer app once to authorise sharing"] },
  bp: { title: "Blood Pressure Monitor", name: "Blood Pressure Monitor", type: "other", vendor: "Bluetooth", icon: HeartPulse, tips: ["Sit still with your back supported", "Rest your arm at heart level", "Take the reading, then confirm pairing here"] },
  glucometer: { title: "Glucometer", name: "Glucometer", type: "cgm", vendor: "Bluetooth", icon: Activity, tips: ["Insert a fresh test strip", "Pair over Bluetooth in the meter's app", "Readings sync after each test"] },
  breath: { title: "Breath Analyzer", name: "Breath Analyzer", type: "other", vendor: "Bluetooth", icon: Wind, tips: ["Wait 1–2 hours after eating", "Breathe out slowly and fully into the device", "Confirm pairing to link results"] }
};

/**
 * Guided setup for a Bluetooth device, on the same honest footing as the CGM and scale flows.
 *
 * Yuktha does no Bluetooth scanning of its own, so this screen must not pretend to. The
 * previous version ran a timer and then announced the device had been "found", which in a
 * health app means telling someone a monitor is feeding in readings when nothing is. The real
 * path is the one that works: pair in the manufacturer's app, which writes to Apple Health or
 * Health Connect, which Yuktha reads. Confirming here records that the member says it is
 * linked - nothing more, and the copy says so.
 */
export function DeviceOnboardingGenericScreen({ navigation, route }: NavProps) {
  const kind = (String(route?.params?.kind || "ring") as GenericKind);
  const device = GENERIC_DEVICES[kind] || GENERIC_DEVICES.ring;
  const [connecting, setConnecting] = useState(false);
  const [connected, setConnected] = useState(false);

  const confirmPaired = async () => {
    try {
      setConnecting(true);
      await api.post("/devices/connect", { deviceId: `${kind}-${Date.now()}`, name: device.name, type: device.type, vendor: device.vendor });
      setConnected(true);
    } catch (error) {
      Alert.alert("Could not link device", (error as Error).message);
    } finally {
      setConnecting(false);
    }
  };

  const Icon = device.icon;
  return <Screen><SafeAreaView style={{ flex: 1 }}><ScrollView contentContainerStyle={s.content}>
    <Back navigation={navigation} title={`${device.title} Setup`} />
    <Badge label="DEVICE SETUP" tone="green" />
    <Card>
      <Text style={s.cardTitle}>Before you link</Text>
      {device.tips.map(tip => <Checklist key={tip} label={tip} />)}
    </Card>
    <Card>
      <View style={s.visualRow}><View style={s.visualIcon}><Icon color={colors.primary} size={20} /></View><Text style={s.cardTitle}>{connected ? `${device.title} linked` : "Confirm pairing"}</Text></View>
      <Muted>{connected
        ? `${device.title} now appears under Device Connections. Readings arrive once its app shares data with ${Platform.OS === "ios" ? "Apple Health" : "Health Connect"}.`
        : `Pair the ${device.title.toLowerCase()} in its own app first, then confirm here to link it to your Yuktha profile.`}</Muted>
      {connected
        ? <View style={s.visualRow}><Check color={colors.green} size={20} /><Muted>Linked to your profile.</Muted></View>
        : null}
      {!connected
        ? <Button title={connecting ? "Linking…" : "I've paired this device"} disabled={connecting} onPress={confirmPaired} />
        : <Button title="Done" onPress={() => navigation.goBack()} />}
      {connecting ? <ActivityIndicator color={colors.primary} style={{ alignSelf: "flex-start", marginVertical: 6 }} /> : null}
    </Card>
    <Card>
      <ShieldCheck color={colors.green} size={20} />
      <Text style={s.cardTitle}>How readings reach Yuktha</Text>
      <Muted>Yuktha does not scan for or connect to Bluetooth devices directly. Your device shares readings with {Platform.OS === "ios" ? "Apple Health" : "Health Connect"}, and Yuktha reads them from there once you connect that platform in Device Connections. You can disconnect at any time.</Muted>
    </Card>
  </ScrollView></SafeAreaView></Screen>;
}

export function DeviceOnboardingCGMScreen({ navigation }: NavProps) {
  const [connecting, setConnecting] = useState(false);
  const [connected, setConnected] = useState(false);

  const confirmPaired = async () => {
    try {
      setConnecting(true);
      await api.post("/devices/connect", { deviceId: `cgm-${Date.now()}`, name: "CGM Sensor", type: "cgm", vendor: "Abbott/Dexcom" });
      setConnected(true);
    } catch (error) {
      Alert.alert("Could not connect sensor", (error as Error).message);
    } finally {
      setConnecting(false);
    }
  };

  return <Screen><SafeAreaView style={{ flex: 1 }}><ScrollView contentContainerStyle={s.content}>
    <Back navigation={navigation} title="Sensor Onboarding" />
    <Badge label="CLINICAL SETUP" tone="rose" />
    <Text style={s.big}>Pair your CGM sensor</Text>
    <Muted>Compatible with Abbott FreeStyle Libre 3 and Dexcom G7 sensors.</Muted>
    <Card>
      <Text style={s.cardTitle}>Applying the sensor</Text>
      <Checklist label="Clean and dry the back of your upper arm" />
      <Checklist label="Peel the sensor applicator and press firmly onto skin" />
      <Checklist label="Hold your phone near the sensor to complete NFC activation, per the manufacturer app" />
    </Card>
    <Card>
      <View style={s.visualRow}><View style={s.visualIcon}><Radio color={colors.primary} size={20} /></View><Text style={s.cardTitle}>{connected ? "Sensor connected" : "Confirm pairing"}</Text></View>
      <Muted>{connected ? "Your CGM device is now linked to Yuktha and will appear under Device Connections." : "Complete activation in the sensor manufacturer's app first, then confirm here to link it to your Yuktha profile."}</Muted>
      {!connected ? <Button title={connecting ? "Connecting..." : "I've Paired My Sensor"} disabled={connecting} onPress={confirmPaired} /> : <Button title="Done" onPress={() => navigation.goBack()} />}
    </Card>
    <Card><ShieldCheck color={colors.green} size={20} /><Text style={s.cardTitle}>Pro tip</Text><Muted>Readings sync automatically once your CGM manufacturer app shares data with Apple Health or Health Connect and you connect that platform in Device Connections.</Muted></Card>
  </ScrollView></SafeAreaView></Screen>;
}

export function DeviceOnboardingScaleScreen({ navigation }: NavProps) {
  const [step, setStep] = useState(0);
  const [connecting, setConnecting] = useState(false);
  const [connected, setConnected] = useState(false);
  const steps = [
    { title: "Position the scale", body: "Place your smart scale on a hard, flat surface for an accurate reading." },
    { title: "Step on barefoot", body: "Step on with bare feet so the sensors can read body composition." },
    { title: "Stay still for 10 seconds", body: "Hold steady while the scale measures weight and composition." }
  ];

  const confirmPaired = async () => {
    try {
      setConnecting(true);
      await api.post("/devices/connect", { deviceId: `scale-${Date.now()}`, name: "Smart Scale", type: "scale", vendor: "Bluetooth" });
      setConnected(true);
    } catch (error) {
      Alert.alert("Could not connect scale", (error as Error).message);
    } finally {
      setConnecting(false);
    }
  };

  return <Screen><SafeAreaView style={{ flex: 1 }}><ScrollView contentContainerStyle={s.content}>
    <Back navigation={navigation} title="Smart Scale Setup" />
    <Badge label="SMART SCALE SETUP" tone="green" />
    <View style={{ flexDirection: "row", gap: 6 }}>{steps.map((_, index) => <View key={index} style={{ flex: 1, height: 4, borderRadius: 2, backgroundColor: index <= step ? colors.primary : colors.divider }} />)}</View>
    <Card>
      <View style={s.visualRow}><View style={s.visualIcon}><Bluetooth color={colors.primary} size={20} /></View><Text style={s.cardTitle}>{steps[step].title}</Text></View>
      <Muted>{steps[step].body}</Muted>
      {step < steps.length - 1 ? <Button title="Next" onPress={() => setStep(value => value + 1)} /> : null}
    </Card>
    {step === steps.length - 1 ? <Card>
      <Text style={s.cardTitle}>{connected ? "Scale connected" : "Confirm Bluetooth pairing"}</Text>
      <Muted>{connected ? "Your smart scale is now linked to Yuktha." : "Pair the scale over Bluetooth in the manufacturer app, then confirm here."}</Muted>
      {!connected ? <Button title={connecting ? "Connecting..." : "I've Paired My Scale"} disabled={connecting} onPress={confirmPaired} /> : <Button title="Done" onPress={() => navigation.goBack()} />}
    </Card> : null}
  </ScrollView></SafeAreaView></Screen>;
}

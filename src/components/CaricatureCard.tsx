import React, { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, Alert, Pressable, StyleSheet, View } from "react-native";
import { Text } from "../components/Typography";
import * as ImagePicker from "expo-image-picker";
import { Sparkles, Trash2, UserRound } from "lucide-react-native";
import { api } from "../api";
import { Card, Muted } from "../components";
import { uploadAvatarPhoto } from "../uploads";
import { colors, radius, spacing } from "../theme";

export type CaricatureState = {
  enabled: boolean;
  consented: boolean;
  status: "none" | "queued" | "processing" | "ready" | "failed";
  generatedAt: string | null;
  failureReason: string | null;
  moods: string[];
  urls: Record<string, string>;
};

const PENDING = ["queued", "processing"];

/**
 * Turns the member's photo into the dashboard avatar.
 *
 * Consent is taken here, in plain words, immediately before the photo is chosen — not buried
 * in onboarding. Declining costs the member nothing: the drawn character stays and every
 * dashboard feature behaves identically.
 */
export function CaricatureCard({ state, onChange }: { state: CaricatureState | null; onChange: (next: CaricatureState) => void }) {
  const [busy, setBusy] = useState("");
  const poll = useRef<ReturnType<typeof setTimeout> | null>(null);

  const refresh = useCallback(async () => {
    try { onChange(await api.getFresh<CaricatureState>("/users/me/caricature")); } catch { /* keep what we have */ }
  }, [onChange]);

  // While generation is running the status only changes server-side, so poll gently until it
  // settles. Cleared on unmount so leaving the screen does not leave a timer behind.
  useEffect(() => {
    if (state && PENDING.includes(state.status)) {
      poll.current = setTimeout(refresh, 6000);
    }
    return () => { if (poll.current) clearTimeout(poll.current); };
  }, [state?.status, refresh]);

  if (!state?.enabled) return null;

  const acceptConsent = async () => {
    const policy = await api.get<{ version: string }>("/policies/caricature_avatar");
    await api.post("/auth/consent", { documentKey: "caricature_avatar", version: policy.version });
  };

  const start = async () => {
    setBusy("start");
    try {
      if (!state.consented) await acceptConsent();
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        Alert.alert("Photo access needed", "Allow photo access to pick the picture your avatar is drawn from.");
        return;
      }
      const picked = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 0.85, allowsEditing: true, aspect: [1, 1] });
      if (picked.canceled || !picked.assets?.[0]?.uri) return;
      const uploaded = await uploadAvatarPhoto(picked.assets[0].uri);
      onChange(await api.post<CaricatureState>("/users/me/caricature", { sourcePublicId: uploaded.publicId }));
    } catch (error) {
      Alert.alert("Could not create your avatar", (error as Error).message);
    } finally {
      setBusy("");
    }
  };

  const remove = async () => {
    Alert.alert(
      "Remove your avatar?",
      "Your photo and every generated image are deleted, and the illustrated character comes back.",
      [
        { text: "Keep", style: "cancel" },
        {
          text: "Remove", style: "destructive", onPress: async () => {
            setBusy("remove");
            try { onChange(await api.delete<CaricatureState>("/users/me/caricature")); }
            catch (error) { Alert.alert("Could not remove your avatar", (error as Error).message); }
            finally { setBusy(""); }
          }
        }
      ]
    );
  };

  if (PENDING.includes(state.status)) {
    return <Card contentStyle={s.row}>
      <ActivityIndicator color={colors.primary} />
      <View style={{ flex: 1 }}>
        <Text selectable style={s.title}>Drawing your avatar</Text>
        <Muted>This takes a minute or two. You can carry on using the app.</Muted>
      </View>
    </Card>;
  }

  if (state.status === "ready") {
    return <Card contentStyle={{ gap: 10 }}>
      <View style={s.row}>
        <View style={s.icon}><Sparkles color={colors.gold} size={17} /></View>
        <View style={{ flex: 1 }}>
          <Text selectable style={s.title}>Your avatar is live</Text>
          <Muted>{Object.keys(state.urls).length} of {state.moods.length} expressions drawn from your photo.</Muted>
        </View>
      </View>
      <View style={s.actions}>
        <Pressable accessibilityRole="button" disabled={Boolean(busy)} onPress={start} style={({ pressed }) => [s.secondaryBtn, pressed && { opacity: .7 }]}>
          <Text style={s.secondaryText}>{busy === "start" ? "Working…" : "Use a different photo"}</Text>
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel="Remove your avatar" disabled={Boolean(busy)} onPress={remove} style={({ pressed }) => [s.removeBtn, pressed && { opacity: .7 }]}>
          <Trash2 color={colors.primary} size={15} />
          <Text style={s.removeText}>{busy === "remove" ? "Removing…" : "Remove"}</Text>
        </Pressable>
      </View>
    </Card>;
  }

  return <Card contentStyle={{ gap: 10 }}>
    <View style={s.row}>
      <View style={s.icon}><UserRound color={colors.primary} size={17} /></View>
      <View style={{ flex: 1 }}>
        <Text selectable style={s.title}>Make this avatar look like you</Text>
        <Muted>Pick a photo and we&apos;ll draw an illustrated version of you for each progress mood.</Muted>
      </View>
    </View>

    {state.status === "failed" && state.failureReason
      ? <Muted>Last attempt did not finish: {state.failureReason}</Muted>
      : null}

    <Text selectable style={s.consent}>
      Your photo is sent to OpenAI to draw the avatar; no health data or account details go with it.
      Yuktha stores your photo and drawings privately and deletes those copies when you remove the avatar. OpenAI handles the photo under its own data policies.
      This is optional — the illustrated character works exactly the same.
    </Text>

    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Choose a photo for your avatar"
      accessibilityState={{ disabled: Boolean(busy) }}
      disabled={Boolean(busy)}
      onPress={start}
      style={({ pressed }) => [s.primaryBtn, pressed && { opacity: .75 }]}
    >
      <Sparkles color="white" size={16} />
      <Text style={s.primaryText}>
        {busy === "start" ? "Uploading…" : state.status === "failed" ? "Try again" : state.consented ? "Choose a photo" : "Agree and choose a photo"}
      </Text>
    </Pressable>
  </Card>;
}

const s = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 11 },
  icon: { width: 34, height: 34, borderRadius: 17, backgroundColor: colors.wash, alignItems: "center", justifyContent: "center" },
  title: { color: colors.text, fontSize: 15.5, fontWeight: "800", marginBottom: 2 },
  consent: { color: colors.faint, fontSize: 11.5, lineHeight: 16 },
  actions: { flexDirection: "row", alignItems: "center", gap: 10, flexWrap: "wrap" },
  primaryBtn: {
    minHeight: 46, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8,
    paddingHorizontal: 18, borderRadius: radius.md, backgroundColor: colors.primary
  },
  primaryText: { color: "white", fontSize: 15, fontWeight: "800" },
  secondaryBtn: {
    minHeight: 44, justifyContent: "center", paddingHorizontal: spacing.md,
    borderRadius: radius.md, borderWidth: 1.5, borderColor: colors.border
  },
  secondaryText: { color: colors.text, fontSize: 14, fontWeight: "700" },
  removeBtn: { minHeight: 44, flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: spacing.sm },
  removeText: { color: colors.primary, fontSize: 14, fontWeight: "700" }
});

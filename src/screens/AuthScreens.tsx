import React, { useState } from "react";
import { ActivityIndicator, Alert, KeyboardAvoidingView, Platform, Pressable, SafeAreaView, ScrollView, StyleSheet, View } from "react-native";
import { Text } from "../components/Typography";
import { Heart, Lock, Mail } from "lucide-react-native";
import { api } from "../api";
import { Button, Field, GlassCard, Muted, Screen, Title } from "../components";
import { colors, spacing } from "../theme";
import { useAuth } from "../auth";

function AuthBody({ children }: { children: React.ReactNode }) {
  return <SafeAreaView style={s.safe}><KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={s.safe}><ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={s.body}>{children}</ScrollView></KeyboardAvoidingView></SafeAreaView>;
}

export function LoginScreen({ navigation }: any) {
  const { login, guestLogin } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async () => { try { setBusy(true); await login(email, password); } catch (error) { Alert.alert("Could not sign in", (error as Error).message); } finally { setBusy(false); } };
  const guest = async () => { try { setBusy(true); await guestLogin(); } catch (error) { Alert.alert("Guest access unavailable", (error as Error).message); } finally { setBusy(false); } };
  return <Screen><AuthBody><View style={s.brand}><Heart color={colors.primary} size={24} /><Text style={s.brandText}>Yuktha</Text></View><Title>Welcome back,{"\n"}<Text style={{ color: colors.rose }}>beautiful.</Text></Title><Muted>Sign in to continue your health journey</Muted><GlassCard contentStyle={s.form}><Field value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" placeholder="Email address" /><Field value={password} onChangeText={setPassword} secureTextEntry placeholder="Password" /><Button title={busy ? "Signing in…" : "Log In"} onPress={submit} disabled={busy} /><Button title="Continue as Guest" onPress={guest} disabled={busy} />{busy ? <ActivityIndicator color={colors.rose} /> : null}<Pressable onPress={() => navigation.navigate("Otp")}><Text style={s.link}>Sign in with OTP instead</Text></Pressable><Pressable onPress={() => navigation.navigate("ForgotPassword")}><Text style={s.link}>Forgot your password?</Text></Pressable><Pressable onPress={() => navigation.navigate("Register")}><Text style={s.link}>Don&apos;t have an account? Sign Up</Text></Pressable></GlassCard></AuthBody></Screen>;
}

export function OtpScreen() {
  const { verifyOtp } = useAuth();
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const go = async () => { try { setBusy(true); if (!sent) { await api.post("/auth/otp/request", { identifier: email, purpose: "login" }); setSent(true); } else await verifyOtp(email, code); } catch (error) { Alert.alert("OTP error", (error as Error).message); } finally { setBusy(false); } };
  return <Screen><AuthBody><Mail color={colors.rose} size={40} /><Title>{sent ? "Check your inbox" : "Password-free sign in"}</Title><Muted>{sent ? `We sent a six-digit code to ${email}` : "We’ll email you a secure, one-time verification code."}</Muted><GlassCard contentStyle={s.form}><Field value={email} onChangeText={setEmail} editable={!sent} autoCapitalize="none" keyboardType="email-address" placeholder="Email address" />{sent ? <Field value={code} onChangeText={value => setCode(value.replace(/\D/g, "").slice(0, 6))} keyboardType="number-pad" autoComplete="one-time-code" importantForAutofill="yes" autoFocus autoCorrect={false} autoCapitalize="none" editable={!busy} maxLength={6} placeholder="6-digit code" style={s.otp} /> : null}<Button title={busy ? "Please wait…" : sent ? "Verify & Continue" : "Send Code"} onPress={go} disabled={busy || !email || (sent && code.length !== 6)} />{sent ? <Pressable disabled={busy} onPress={() => { setSent(false); setCode(""); }}><Text style={s.link}>Use a different email</Text></Pressable> : null}</GlassCard></AuthBody></Screen>;
}

export function RegisterScreen() {
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const { login } = useAuth();
  const submit = async () => { try { await api.post("/auth/register", { email, name, password }); await login(email, password); } catch (error) { Alert.alert("Registration failed", (error as Error).message); } };
  return <Screen><AuthBody><Lock color={colors.rose} size={36} /><Title>Create your account</Title><Muted>Your private health journey starts here.</Muted><GlassCard contentStyle={s.form}><Field value={name} onChangeText={setName} placeholder="Full name" /><Field value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" placeholder="Email" /><Field value={password} onChangeText={setPassword} secureTextEntry placeholder="Password (12+ characters)" /><Button title="Create Account" onPress={submit} disabled={!name || !email || password.length < 12} /></GlassCard></AuthBody></Screen>;
}

/**
 * Reset is a two-step code flow, not an emailed link: the app already knows how to collect a
 * six-digit code, and a link would need a deep link and a web fallback to be worth anything.
 *
 * The first step answers the same way for every address, so this screen cannot be used to find
 * out who has an account here. That is why the copy says "if that address has an account".
 */
export function ForgotPasswordScreen({ navigation }: any) {
  const { resetPassword } = useAuth();
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  const send = async () => {
    try {
      setBusy(true);
      await api.post("/auth/password/forgot", { email });
      setSent(true);
    } catch (error) {
      Alert.alert("Could not send the code", (error as Error).message);
    } finally { setBusy(false); }
  };

  const finish = async () => {
    try {
      setBusy(true);
      await resetPassword(email, code, password);
    } catch (error) {
      Alert.alert("Could not reset your password", (error as Error).message);
    } finally { setBusy(false); }
  };

  return <Screen><AuthBody>
    <Lock color={colors.rose} size={36} />
    <Title>Reset your password</Title>
    <Muted>{sent
      ? `If ${email} has an account, a six-digit code is on its way. Enter it below with your new password.`
      : "Enter your email and we’ll send you a six-digit code."}</Muted>
    <GlassCard contentStyle={s.form}>
      <Field value={email} onChangeText={setEmail} editable={!sent} autoCapitalize="none" keyboardType="email-address" placeholder="Email address" />
      {sent ? <>
        <Field value={code} onChangeText={value => setCode(value.replace(/\D/g, "").slice(0, 6))} keyboardType="number-pad" autoComplete="one-time-code" importantForAutofill="yes" autoFocus autoCorrect={false} autoCapitalize="none" editable={!busy} maxLength={6} placeholder="6-digit code" style={s.otp} />
        <Field value={password} onChangeText={setPassword} secureTextEntry placeholder="New password (12+ characters)" />
        <Button title={busy ? "Please wait…" : "Set new password"} onPress={finish} disabled={busy || code.length !== 6 || password.length < 12} />
        <Pressable disabled={busy} onPress={() => { setSent(false); setCode(""); setPassword(""); }}><Text style={s.link}>Use a different email</Text></Pressable>
      </> : <Button title={busy ? "Sending…" : "Send code"} onPress={send} disabled={busy || !email} />}
      <Pressable onPress={() => navigation.goBack()}><Text style={s.link}>Back to sign in</Text></Pressable>
    </GlassCard>
  </AuthBody></Screen>;
}

const s = StyleSheet.create({
  safe: { flex: 1 },
  body: { flexGrow: 1, padding: spacing.lg, justifyContent: "center", gap: 14, paddingVertical: spacing.xl },
  brand: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 8 },
  brandText: { color: colors.text, fontSize: 24, fontWeight: "800" },
  form: { gap: 14 },
  link: { color: colors.primary, textAlign: "center", padding: 8, fontWeight: "700" },
  otp: { fontSize: 24, letterSpacing: 8, textAlign: "center" }
});

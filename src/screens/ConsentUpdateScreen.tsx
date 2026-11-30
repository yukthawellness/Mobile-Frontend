import React, { useEffect, useState } from "react";
import { Alert, Pressable, SafeAreaView, ScrollView, StyleSheet, View } from "react-native";
import { Check } from "lucide-react-native";
import { api } from "../api";
import { accountStatus, acceptConsent, ageFromDateOfBirth, MINIMUM_AGE } from "../consent";
import { useAuth } from "../auth";
import { Button, Field, Muted, Screen, Title } from "../components";
import { Text } from "../components/Typography";
import { colors } from "../theme";

type PolicySection = [string, string];
type Policy = { key: string; title: string; version: string; sections: PolicySection[]; disclaimer?: string };

/**
 * Shown once to members who agreed to an older version of the privacy policy or health data
 * consent. The app cannot be used until they agree to the current text (DPDP s.6).
 */
export function ConsentUpdateScreen() {
  const { user, reload, logout } = useAuth();
  const status = accountStatus(user);
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [policies, setPolicies] = useState<Policy[]>([]);
  const [privacyChecked, setPrivacyChecked] = useState(false);
  const [healthChecked, setHealthChecked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([api.get<Policy>("/policies/privacy_policy"), api.get<Policy>("/policies/health_data_terms")])
      .then(loaded => { if (active) setPolicies(loaded); })
      .catch(error => { if (active) setLoadError((error as Error).message); });
    return () => { active = false; };
  }, []);

  const accept = async () => {
    setBusy(true);
    try {
      await acceptConsent("privacy_policy");
      await acceptConsent("health_data_terms");
      await reload();
    } catch (error) {
      Alert.alert("Could not save your consent", (error as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const saveDateOfBirth = async () => {
    setBusy(true);
    try {
      await api.patch("/users/me", { dateOfBirth });
      await reload();
    } catch (error) {
      Alert.alert("Could not save your date of birth", (error as Error).message);
    } finally {
      setBusy(false);
    }
  };

  if (status === "not_eligible") return <Screen><SafeAreaView style={{ flex: 1 }}><ScrollView contentContainerStyle={styles.content}>
    <Title>Yuktha is for members aged 18 and over</Title>
    <Muted>This account cannot use Yuktha. If you believe your date of birth is wrong, contact the grievance officer named in our Privacy Policy.</Muted>
    <Button title="Sign out" onPress={() => { void logout(); }} />
  </ScrollView></SafeAreaView></Screen>;

  if (status === "dob_required") {
    const age = ageFromDateOfBirth(dateOfBirth);
    return <Screen><SafeAreaView style={{ flex: 1 }}><ScrollView contentContainerStyle={styles.content}>
      <Title>Confirm your date of birth</Title>
      <Muted>Yuktha is for members aged 18 and over. Enter your date of birth as YYYY-MM-DD. You cannot change it in the app later.</Muted>
      <Field value={dateOfBirth} onChangeText={value => setDateOfBirth(value.trim())} placeholder="YYYY-MM-DD" keyboardType="numbers-and-punctuation" autoCapitalize="none" maxLength={10} accessibilityLabel="Date of birth" />
      {age !== undefined && age < MINIMUM_AGE ? <Muted>Yuktha is available to members aged {MINIMUM_AGE} and over.</Muted> : null}
      <Button title={busy ? "Saving..." : "Continue"} disabled={busy || age === undefined || age < MINIMUM_AGE} onPress={() => { void saveDateOfBirth(); }} />
      <Button title="Sign out" onPress={() => { void logout(); }} />
    </ScrollView></SafeAreaView></Screen>;
  }

  return <Screen><SafeAreaView style={{ flex: 1 }}><ScrollView contentContainerStyle={styles.content}>
    <Title>We have updated our policies</Title>
    <Muted>Please read the updated Privacy Policy and Health Data Consent. You need to agree to them to keep using Yuktha.</Muted>
    {loadError ? <Muted>{loadError}</Muted> : null}
    {policies.map(policy => <View key={policy.key} style={styles.block}>
      <Text style={styles.heading}>{policy.title}</Text>
      {policy.sections.map(([heading, body]) => <View key={heading} style={styles.section}>
        <Text style={styles.sectionTitle}>{heading}</Text>
        <Muted>{body}</Muted>
      </View>)}
    </View>)}
    <Choice label="I agree to the Privacy Policy and Terms of Use" selected={privacyChecked} onPress={() => setPrivacyChecked(!privacyChecked)} />
    <Choice label="I agree to Yuktha processing my health information to provide the app" selected={healthChecked} onPress={() => setHealthChecked(!healthChecked)} />
    <Button title={busy ? "Saving..." : "Agree and continue"} disabled={busy || !privacyChecked || !healthChecked || policies.length === 0} onPress={() => { void accept(); }} />
    <Button title="Sign out" onPress={() => { void logout(); }} />
  </ScrollView></SafeAreaView></Screen>;
}

function Choice({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  return <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: selected }} onPress={onPress} style={styles.choice}>
    <View style={[styles.box, selected && styles.boxOn]}>{selected ? <Check color="white" size={15} /> : null}</View>
    <Text style={styles.choiceText}>{label}</Text>
  </Pressable>;
}

const styles = StyleSheet.create({
  content: { padding: 20, gap: 14 },
  block: { gap: 8, paddingVertical: 8 },
  heading: { color: colors.text, fontWeight: "800", fontSize: 16 },
  section: { gap: 2 },
  sectionTitle: { color: colors.text, fontWeight: "700" },
  choice: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 48 },
  choiceText: { color: colors.text, flex: 1, fontWeight: "700" },
  box: { width: 23, height: 23, borderRadius: 7, borderWidth: 1.5, borderColor: colors.border, alignItems: "center", justifyContent: "center" },
  boxOn: { backgroundColor: colors.primary, borderColor: colors.primary }
});

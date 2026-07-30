import { Linking } from "react-native";
import { PublicPolicy } from "./legalPolicies";

export { PUBLIC_POLICIES } from "./legalPolicies";

export async function openPublicPolicy(policy: PublicPolicy) {
  const supported = await Linking.canOpenURL(policy.url);
  if (!supported) throw new Error(`Cannot open ${policy.title} on this device.`);
  await Linking.openURL(policy.url);
}

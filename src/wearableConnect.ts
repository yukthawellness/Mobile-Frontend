// What the Devices screen shows for each cloud wearable, and for each outcome of the OAuth
// round trip. The backend's callback sends the browser back to
// yuktha://devices?provider=…&status=connected|denied|error&reason=<ERROR_CODE>.

export const PROVIDER_DESCRIPTIONS: Record<string, string> = {
  google_health: "Fitbit and Pixel Watch data, through your Google account. Steps, heart rate, HRV, sleep, weight and glucose.",
  oura: "Your Oura Ring account. Steps, activity, sleep, heart rate and HRV.",
  fitbit: "Google shut down Fitbit's old connection on 2 November 2026. Remove it here and connect Fitbit through Google Health instead."
};

const REASONS: Record<string, string> = {
  INVALID_OAUTH_STATE: "That sign-in link expired or was already used. Tap Connect to try again.",
  INVALID_OAUTH_CALLBACK: "The provider didn't finish signing in. Tap Connect to try again.",
  HEALTH_CONSENT_REQUIRED: "Accept the health data terms before connecting a wearable.",
  WEARABLE_AUTHORIZATION_CANCELLED: "Your health data settings changed while you were signing in. Tap Connect to try again.",
  WEARABLE_PROVIDER_ERROR: "The provider rejected the sign-in. Tap Connect to try again.",
  WEARABLE_PROVIDER_UNAVAILABLE: "This connection isn't available yet. Please try again later.",
  WEARABLE_PROVIDER_RETIRED: PROVIDER_DESCRIPTIONS.fitbit,
  ACCOUNT_UNAVAILABLE: "Your Yuktha account isn't active, so the wearable can't be linked."
};

export type ReturnOutcome = { provider: string; message: string; syncNow: boolean };

/** Reads the params of the app's return link. Returns null when the screen was opened normally. */
export function readConnectReturn(params: Record<string, unknown> | undefined, labelFor: (provider: string) => string): ReturnOutcome | null {
  const status = typeof params?.status === "string" ? params.status : "";
  if (!["connected", "denied", "error"].includes(status)) return null;
  const provider = typeof params?.provider === "string" ? params.provider : "";
  const label = labelFor(provider) || "your wearable";
  if (status === "connected") return { provider, message: `${label} connected. Fetching your latest data...`, syncNow: true };
  if (status === "denied") return { provider, message: `You didn't allow access to ${label}, so nothing was connected.`, syncNow: false };
  const reason = typeof params?.reason === "string" ? params.reason : "";
  return { provider, message: REASONS[reason] || `We couldn't connect ${label}. Please try again.`, syncNow: false };
}

/** The badge for a provider card. */
export function providerBadge(provider: { configured?: boolean; retired?: boolean; connection?: { status?: string } | null }) {
  if (provider.retired) return { label: "NO LONGER SUPPORTED", tone: "amber" as const };
  const status = provider.connection?.status;
  if (status === "connected") return { label: "CONNECTED", tone: "green" as const };
  if (status === "error") return { label: "SYNC PROBLEM", tone: "amber" as const };
  if (status) return { label: status.toUpperCase(), tone: "amber" as const };
  return provider.configured ? { label: "AVAILABLE", tone: "plain" as const } : { label: "COMING SOON", tone: "amber" as const };
}

/** A member-facing message for a failed sync. */
export function syncErrorMessage(error: unknown, label: string) {
  const code = (error as { code?: string })?.code;
  if (code === "NO_RECENT_HEALTH_DATA") return `${label} is connected but has no recent data yet. Sync your device in its own app, then tap Sync here.`;
  if (code === "WEARABLE_RECONNECT_REQUIRED") return `Access to ${label} has expired. Disconnect it, then connect it again.`;
  if (code === "WEARABLE_RATE_LIMITED") return `${label} is busy right now. Try syncing again in a few minutes.`;
  if (code === "WEARABLE_PROVIDER_RETIRED") return PROVIDER_DESCRIPTIONS.fitbit;
  return (error as Error)?.message || `Couldn't sync ${label}. Please try again.`;
}

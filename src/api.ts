import { secureStorage } from "./secureStorage";

const DEMO_MODE = process.env.EXPO_PUBLIC_DEMO_MODE === "true";
// Pins a demo build offline even when an API URL is present. EAS resolves stored environment
// variables into every build and rejects an empty string, so a demo profile cannot simply
// blank EXPO_PUBLIC_API_URL; without this the demo would wait out a network round trip on
// every screen before falling back to its seeded data.
const DEMO_OFFLINE = process.env.EXPO_PUBLIC_DEMO_OFFLINE === "true";
const API_URL = process.env.EXPO_PUBLIC_API_URL || (__DEV__ ? "http://10.0.2.2:4000/api/v1" : "");
const CHATBOT_URL = process.env.EXPO_PUBLIC_CHATBOT_URL || "https://yuktha.com/api/ask/stream";
const API_TIMEOUT_MS = Math.min(Math.max(Number(process.env.EXPO_PUBLIC_API_TIMEOUT_MS) || 20_000, 5_000), 60_000);
type Envelope<T> = { success: boolean; data: T; error?: { code: string; message: string } };
type CacheEntry = { expiresAt: number; value: unknown };
type ChatbotPayload = { success?: number | boolean; reply?: unknown; error?: { message?: unknown }; message?: unknown };

const responseCache = new Map<string, CacheEntry>();
const inFlightGets = new Map<string, Promise<unknown>>();
let cacheGeneration = 0;
let accessToken: string | null | undefined;
let accessTokenPromise: Promise<string | null> | null = null;

function getAccessToken() {
  if (accessToken !== undefined) return Promise.resolve(accessToken);
  if (!accessTokenPromise) {
    accessTokenPromise = secureStorage.getItemAsync("accessToken")
      .then(token => {
        accessToken = token;
        return token;
      })
      .finally(() => { accessTokenPromise = null; });
  }
  return accessTokenPromise;
}

function resetRequestState(token: string | null) {
  accessToken = token;
  accessTokenPromise = null;
  cacheGeneration += 1;
  responseCache.clear();
  inFlightGets.clear();
}

function cacheTtlFor(path: string) {
  if (/^\/(programs|store\/products|diagnostics\/tests|telehealth\/experts|partners)(\/|$|\?)/.test(path)) return 5 * 60_000;
  if (/^\/(notifications|tracking)(\/|$|\?)/.test(path)) return 10_000;
  if (path === "/users/me" || path.startsWith("/users/me?")) return 0;
  return 30_000;
}

function invalidateForMutation(path: string) {
  cacheGeneration += 1;
  const namespace = `/${path.split("/").filter(Boolean)[0] || ""}`;
  for (const key of responseCache.keys()) if (key.startsWith(namespace)) responseCache.delete(key);
  for (const key of inFlightGets.keys()) if (key.startsWith(namespace)) inFlightGets.delete(key);
}

async function request<T>(path: string, init: RequestInit = {}, retry = true): Promise<T> {
  if (!API_URL && !DEMO_MODE) {
    throw new Error("The app server is not configured. Please install a build with EXPO_PUBLIC_API_URL set.");
  }
  const offlineDemo = DEMO_MODE && (DEMO_OFFLINE || !process.env.EXPO_PUBLIC_API_URL);
  if (offlineDemo) {
    if ((init.method || "GET") === "GET") throw new Error("Using seeded Yuktha demo data");
    return {} as T;
  }
  try {
    const currentAccessToken = await getAccessToken();
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), API_TIMEOUT_MS);
    let response: Response;
    try {
      response = await fetch(`${API_URL}${path}`, {
        ...init,
        signal: controller.signal,
        headers: { Accept: "application/json", "Content-Type": "application/json", ...(currentAccessToken && { Authorization: `Bearer ${currentAccessToken}` }), ...init.headers }
      });
    } finally {
      clearTimeout(timeout);
    }
    if (response.status === 401 && retry && await refreshOnce()) return request<T>(path, init, false);
    const body = await response.json().catch(() => null) as Envelope<T> | null;
    if (!response.ok || !body?.success) throw new Error(body?.error?.message || `Request failed (${response.status})`);
    return body.data;
  } catch (e) {
    if ((e as Error)?.name === "AbortError") throw new Error("The server took too long to respond. Please try again.");
    if (e instanceof Error) throw e;
    throw new Error("Network request failed. Please check your connection and try again.");
  }
}
async function refresh() { const token = await secureStorage.getItemAsync("refreshToken"); if (!token) return false; try { const data = await request<{accessToken:string;refreshToken:string}>("/auth/refresh", { method:"POST", body:JSON.stringify({refreshToken:token}) }, false); await saveTokens(data); return true; } catch { await clearTokens(); return false; } }
let refreshPromise: Promise<boolean> | null = null;
function refreshOnce() {
  if (!refreshPromise) refreshPromise = refresh().finally(() => { refreshPromise = null; });
  return refreshPromise;
}
export async function saveTokens(tokens:{accessToken:string;refreshToken:string}) {
  await Promise.all([secureStorage.setItemAsync("accessToken",tokens.accessToken),secureStorage.setItemAsync("refreshToken",tokens.refreshToken)]);
  resetRequestState(tokens.accessToken);
}
export async function clearTokens() {
  resetRequestState(null);
  await Promise.all([secureStorage.deleteItemAsync("accessToken"),secureStorage.deleteItemAsync("refreshToken")]);
}

async function cachedGet<T>(path: string, fresh = false): Promise<T> {
  const now = Date.now();
  const ttl = cacheTtlFor(path);
  const cached = responseCache.get(path);
  if (!fresh && cached && cached.expiresAt > now) return cached.value as T;

  const existing = inFlightGets.get(path);
  if (existing) return existing as Promise<T>;

  const generation = cacheGeneration;
  const pending = request<T>(path)
    .then(value => {
      if (ttl > 0 && generation === cacheGeneration) responseCache.set(path, { expiresAt: Date.now() + ttl, value });
      return value;
    })
    .finally(() => {
      if (inFlightGets.get(path) === pending) inFlightGets.delete(path);
    });
  inFlightGets.set(path, pending);
  return pending;
}

async function mutate<T>(path: string, init: RequestInit) {
  const result = await request<T>(path, init);
  invalidateForMutation(path);
  return result;
}

function parseChatbotReply(payload: string) {
  const candidates = payload.split(/\r?\n/)
    .map(line => line.trim().replace(/^data:\s*/, ""))
    .filter(Boolean);
  for (const candidate of candidates.reverse()) {
    try {
      const data = JSON.parse(candidate) as ChatbotPayload;
      if (typeof data.reply === "string" && data.reply.trim()) return data.reply.trim();
      if (typeof data.message === "string" && data.message.trim()) return data.message.trim();
      if (typeof data.error?.message === "string") throw new Error(data.error.message);
    } catch (error) {
      if (error instanceof SyntaxError) continue;
      throw error;
    }
  }
  throw new Error("The Yuktha chatbot returned an unreadable response.");
}

export async function sendChatbotMessage(message: string) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), API_TIMEOUT_MS);
  try {
    const accessToken = await getAccessToken();
    const response = await fetch(CHATBOT_URL, {
      method: "POST",
      headers: {
        Accept: "application/json, text/event-stream",
        "Content-Type": "application/json",
        ...(accessToken && { Authorization: `Bearer ${accessToken}` })
      },
      body: JSON.stringify({ message }),
      signal: controller.signal
    });
    const payload = await response.text();
    if (!response.ok) throw new Error(`The Yuktha chatbot is unavailable (${response.status}).`);
    return { text: parseChatbotReply(payload), provider: "yuktha-chatbot", model: "stream" };
  } catch (error) {
    if ((error as Error)?.name === "AbortError") throw new Error("The Yuktha chatbot took too long to respond. Please try again.");
    if (error instanceof Error) throw error;
    throw new Error("The Yuktha chatbot could not be reached. Please check your connection and try again.");
  } finally {
    clearTimeout(timeout);
  }
}

export const api = {
  get: <T>(path: string) => cachedGet<T>(path),
  getFresh: <T>(path: string) => cachedGet<T>(path, true),
  post: <T>(path: string, body?: unknown) => mutate<T>(path, { method: "POST", body: JSON.stringify(body || {}) }),
  patch: <T>(path: string, body: unknown) => mutate<T>(path, { method: "PATCH", body: JSON.stringify(body) }),
  put: <T>(path: string, body: unknown) => mutate<T>(path, { method: "PUT", body: JSON.stringify(body) }),
  delete: <T>(path: string, body?: unknown) => mutate<T>(path, { method: "DELETE", ...(body === undefined ? {} : { body: JSON.stringify(body) }) })
};

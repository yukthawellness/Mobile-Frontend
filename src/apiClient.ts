import { createSessionStore, TokenStorage, Tokens } from "./sessionStore";
import { ApiError, fetchJson, isAuthenticationError } from "./apiTransport";

export function createApiClient({ storage, apiUrl: API_URL, chatbotUrl: CHATBOT_URL = "https://yuktha.com/api/ask/stream", timeoutMs: API_TIMEOUT_MS = 20_000, demoMode: DEMO_MODE = false, demoOffline: DEMO_OFFLINE = false, fetcher = fetch }: { storage: TokenStorage; apiUrl: string; chatbotUrl?: string; timeoutMs?: number; demoMode?: boolean; demoOffline?: boolean; fetcher?: typeof fetch }) {
type CacheEntry = { expiresAt: number; value: unknown };
type ChatbotPayload = { success?: number | boolean; reply?: unknown; error?: { message?: unknown }; message?: unknown };

const responseCache = new Map<string, CacheEntry>();
const inFlightGets = new Map<string, Promise<unknown>>();
let cacheGeneration = 0;
const session = createSessionStore(storage, () => {
  cacheGeneration += 1;
  responseCache.clear();
  inFlightGets.clear();
});
const getAccessToken = () => session.get("accessToken");

function cacheTtlFor(path: string) {
  if (path.endsWith("/slots")) return 0;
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

async function request<T>(path: string, init: RequestInit = {}, retry = true, expectedGeneration?: number): Promise<T> {
  if (!API_URL && !DEMO_MODE) {
    throw new Error("The app server is not configured. Please install a build with EXPO_PUBLIC_API_URL set.");
  }
  const offlineDemo = DEMO_MODE && (DEMO_OFFLINE || !API_URL);
  if (offlineDemo) {
    if ((init.method || "GET") === "GET") throw new Error("Using seeded Yuktha demo data");
    return {} as T;
  }
  const generation = expectedGeneration ?? session.generation();
  if (generation !== session.generation()) throw new ApiError("Session changed", 0, "SESSION_CHANGED");
  const currentAccessToken = await getAccessToken();
  if (generation !== session.generation()) throw new ApiError("Session changed", 0, "SESSION_CHANGED");
  const { response, body } = await fetchJson(`${API_URL}${path}`, {
    ...init,
    headers: { Accept: "application/json", "Content-Type": "application/json", ...(currentAccessToken && { Authorization: `Bearer ${currentAccessToken}` }), ...init.headers }
  }, API_TIMEOUT_MS, fetcher);
  if (generation !== session.generation()) throw new ApiError("Session changed", 0, "SESSION_CHANGED");
  if (response.status === 401 && retry && !path.startsWith("/auth/")) {
    // A second request may return its old 401 after another request rotated tokens.
    const latest = await getAccessToken();
    if ((latest && latest !== currentAccessToken) || await refreshOnce(generation)) return request<T>(path, init, false, generation);
  }
  if (!response.ok || !body?.success) {
    if (response.status === 401 && !path.startsWith("/auth/")) await session.clear(generation);
    throw new ApiError(body?.error?.message || `Request failed (${response.status})`, response.status, body?.error?.code || "API_ERROR");
  }
  return body.data as T;
}

let refreshPromise: { generation: number; pending: Promise<boolean> } | null = null;
function refreshOnce(generation: number) {
  if (refreshPromise?.generation === generation) return refreshPromise.pending;
  const pending = (async () => {
    const token = await session.get("refreshToken");
    if (!token || generation !== session.generation()) return false;
    try {
      const data = await request<Tokens>("/auth/refresh", { method: "POST", body: JSON.stringify({ refreshToken: token }) }, false);
      return await session.save(data, generation);
    } catch (error) {
      if (isAuthenticationError(error)) { await session.clear(generation); return false; }
      throw error; // Offline, timeout and 5xx must not destroy the stored session.
    }
  })().finally(() => { if (refreshPromise?.pending === pending) refreshPromise = null; });
  refreshPromise = { generation, pending };
  return pending;
}
const saveTokens = (tokens: Tokens) => session.save(tokens).then(() => {});
const clearTokens = () => session.clear();

async function cachedGet<T>(path: string, fresh = false): Promise<T> {
  const now = Date.now();
  const ttl = cacheTtlFor(path);
  const cached = responseCache.get(path);
  if (!fresh && cached && cached.expiresAt > now) return cached.value as T;

  const existing = fresh ? undefined : inFlightGets.get(path);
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

async function mutate<T>(path: string, init: RequestInit, expectedGeneration?: number) {
  const result = await request<T>(path, init, true, expectedGeneration);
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

async function sendChatbotMessage(message: string) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), API_TIMEOUT_MS);
  try {
    const accessToken = await getAccessToken();
    const response = await fetcher(CHATBOT_URL, {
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

const api = {
  get: <T>(path: string) => cachedGet<T>(path),
  getFresh: <T>(path: string) => cachedGet<T>(path, true),
  post: <T>(path: string, body?: unknown, expectedGeneration?: number) => mutate<T>(path, { method: "POST", body: JSON.stringify(body || {}) }, expectedGeneration),
  patch: <T>(path: string, body: unknown) => mutate<T>(path, { method: "PATCH", body: JSON.stringify(body) }),
  put: <T>(path: string, body: unknown) => mutate<T>(path, { method: "PUT", body: JSON.stringify(body) }),
  delete: <T>(path: string, body?: unknown) => mutate<T>(path, { method: "DELETE", ...(body === undefined ? {} : { body: JSON.stringify(body) }) })
};

async function signOut() {
  const tokens = await session.end();
  if (tokens.accessToken) {
    const headers = { "Content-Type": "application/json", Authorization: `Bearer ${tokens.accessToken}` };
    // Capture the old credentials once; cleanup cannot refresh or restore this session.
    void Promise.allSettled([
      ...(tokens.pushToken ? [fetchJson(`${API_URL}/push/tokens`, { method: "DELETE", headers, body: JSON.stringify({ token: tokens.pushToken }) }, API_TIMEOUT_MS, fetcher)] : []),
      ...(tokens.refreshToken ? [fetchJson(`${API_URL}/auth/logout`, { method: "POST", headers, body: JSON.stringify({ refreshToken: tokens.refreshToken }) }, API_TIMEOUT_MS, fetcher)] : [])
    ]);
  }
}
return { api, signOut, saveTokens, clearTokens, sendChatbotMessage, getAccessToken, sessionGeneration: session.generation, setHealthSyncOwner: session.setHealthSyncOwner };
}

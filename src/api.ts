import { secureStorage } from "./secureStorage";

const DEMO_MODE = process.env.EXPO_PUBLIC_DEMO_MODE === "true";
const API_URL = process.env.EXPO_PUBLIC_API_URL || (__DEV__ ? "http://10.0.2.2:4000/api/v1" : "");
const API_TIMEOUT_MS = Math.min(Math.max(Number(process.env.EXPO_PUBLIC_API_TIMEOUT_MS) || 20_000, 5_000), 60_000);
type Envelope<T> = { success: boolean; data: T; error?: { code: string; message: string } };

async function request<T>(path: string, init: RequestInit = {}, retry = true): Promise<T> {
  if (!API_URL && !DEMO_MODE) {
    throw new Error("The app server is not configured. Please install a build with EXPO_PUBLIC_API_URL set.");
  }
  const offlineDemo = DEMO_MODE && !process.env.EXPO_PUBLIC_API_URL;
  if (offlineDemo) {
    if ((init.method || "GET") === "GET") throw new Error("Using seeded Yuktha demo data");
    return {} as T;
  }
  try {
    const accessToken = await secureStorage.getItemAsync("accessToken");
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), API_TIMEOUT_MS);
    let response: Response;
    try {
      response = await fetch(`${API_URL}${path}`, {
        ...init,
        signal: controller.signal,
        headers: { Accept: "application/json", "Content-Type": "application/json", ...(accessToken && { Authorization: `Bearer ${accessToken}` }), ...init.headers }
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
export async function saveTokens(tokens:{accessToken:string;refreshToken:string}) { await Promise.all([secureStorage.setItemAsync("accessToken",tokens.accessToken),secureStorage.setItemAsync("refreshToken",tokens.refreshToken)]); }
export async function clearTokens() { await Promise.all([secureStorage.deleteItemAsync("accessToken"),secureStorage.deleteItemAsync("refreshToken")]); }
export const api = {
  get:<T>(p:string)=>request<T>(p), post:<T>(p:string,b?:unknown)=>request<T>(p,{method:"POST",body:JSON.stringify(b||{})}),
  patch:<T>(p:string,b:unknown)=>request<T>(p,{method:"PATCH",body:JSON.stringify(b)}), put:<T>(p:string,b:unknown)=>request<T>(p,{method:"PUT",body:JSON.stringify(b)}),
  delete:<T>(p:string,b?:unknown)=>request<T>(p,{method:"DELETE",...(b === undefined ? {} : {body:JSON.stringify(b)})})
};

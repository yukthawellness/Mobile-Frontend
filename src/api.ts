import { secureStorage } from "./secureStorage";

const DEMO_MODE = process.env.EXPO_PUBLIC_DEMO_MODE === "true";
const API_URL = process.env.EXPO_PUBLIC_API_URL || (__DEV__ ? "http://10.0.2.2:4000/api/v1" : "");
console.log("[API] Initialized with API_URL:", API_URL);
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
    console.log(`[API] Fetching ${init.method || "GET"} ${API_URL}${path}`);
    const accessToken = await secureStorage.getItemAsync("accessToken");
    const response = await fetch(`${API_URL}${path}`, { ...init, headers: { "Content-Type": "application/json", ...(accessToken && { Authorization: `Bearer ${accessToken}` }), ...init.headers } });
    console.log(`[API] Response status: ${response.status}`);
    if (response.status === 401 && retry && await refreshOnce()) return request<T>(path, init, false);
    const body = await response.json() as Envelope<T>;
    if (!response.ok || !body.success) throw new Error(body.error?.message || "Request failed");
    return body.data;
  } catch (e) {
    console.error("[API] Error details:", JSON.stringify(e, Object.getOwnPropertyNames(e)));
    console.error("[API] Error message:", (e as any)?.message);
    console.error("[API] Error name:", (e as any)?.name);
    if (e instanceof Error) throw e;
    throw new Error("Network request failed. Please check your connection and API URL: " + API_URL);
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

import React, { createContext, PropsWithChildren, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { secureStorage } from "./secureStorage";
import { api, clearTokens, saveTokens } from "./api";

export type User = { id: string; email: string; profile?: { name?: string; gender?: string; heightCm?: number; weightKg?: number; goals?: string[]; conditions?: string[]; onboarding?: { completed?: boolean; activity?: string; sleepHours?: number; diet?: string } } };
type AuthValue = { user: User | null; loading: boolean; login: (email: string, password: string) => Promise<void>; guestLogin: () => Promise<void>; verifyOtp: (email: string, code: string) => Promise<void>; resetPassword: (email: string, code: string, password: string) => Promise<void>; reload: () => Promise<void>; logout: () => Promise<void> };
const AuthContext = createContext<AuthValue>({} as AuthValue);
const demoUser: User = {
  id: "demo-user",
  email: "demo@yuktha.app",
  profile: {
    name: "Priya Sharma",
    gender: "female",
    heightCm: 163,
    weightKg: 79,
    goals: ["Hormonal balance", "Metabolic health"],
    conditions: ["PCOS"],
    onboarding: {
      completed: true,
      activity: "Moderate",
      sleepHours: 7.2,
      diet: "Mixed Diet"
    }
  }
};

export function AuthProvider({ children }: PropsWithChildren) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const demoMode = process.env.EXPO_PUBLIC_DEMO_MODE === "true";
  const reload = useCallback(async () => setUser(await api.getFresh<User>("/users/me")), []);

  useEffect(() => {
    secureStorage.getItemAsync("accessToken").then(token => token ? reload().catch(clearTokens) : null).finally(() => setLoading(false));
  }, []);

  const accept = useCallback(async (data: { user: User; accessToken: string; refreshToken: string }) => {
    await saveTokens(data);
    setUser(data.user);
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    if (demoMode) { setUser({ ...demoUser, email: email || demoUser.email }); return; }
    try { await accept(await api.post("/auth/login", { email, password })); }
    catch (error) { if (!demoMode) throw error; setUser({ ...demoUser, email: email || demoUser.email }); }
  }, [accept, demoMode]);

  const logout = useCallback(async () => {
    const [refreshToken, pushToken] = await Promise.all([
      secureStorage.getItemAsync("refreshToken"),
      secureStorage.getItemAsync("pushToken")
    ]);
    try { if (pushToken) await api.delete("/push/tokens", { token: pushToken }); }
    catch (error) { console.warn("Push token cleanup failed", error); }
    try { if (refreshToken) await api.post("/auth/logout", { refreshToken }); }
    catch (error) { console.warn("Server session cleanup failed", error); }
    finally {
      await Promise.all([clearTokens(), secureStorage.deleteItemAsync("pushToken")]);
      setUser(null);
    }
  }, []);

  const guestLogin = useCallback(async () => {
    if (demoMode) { setUser({ ...demoUser, id: "demo-guest", email: "", profile: { ...demoUser.profile, name: "Guest" } }); return; }
    await accept(await api.post("/auth/guest"));
  }, [accept, demoMode]);

  const verifyOtp = useCallback(async (identifier: string, code: string) => {
    await accept(await api.post("/auth/otp/verify", { identifier, code, purpose: "login" }));
  }, [accept]);

  // A reset ends with a session, so the member is not asked to type the password they just set.
  // The server drops every other refresh token at the same time.
  const resetPassword = useCallback(async (email: string, code: string, password: string) => {
    if (demoMode) { setUser({ ...demoUser, email: email || demoUser.email }); return; }
    await accept(await api.post("/auth/password/reset", { email, code, password }));
  }, [accept, demoMode]);

  const value = useMemo(() => ({ user, loading, reload, login, guestLogin, verifyOtp, resetPassword, logout }), [user, loading, reload, login, guestLogin, verifyOtp, resetPassword, logout]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);

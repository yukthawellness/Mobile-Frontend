import React, { createContext, PropsWithChildren, useCallback, useContext, useEffect, useMemo, useState, useRef } from "react";
import { secureStorage } from "./secureStorage";
import { api, signOut, clearTokens, saveTokens, isAuthenticationError, onSessionInvalidated } from "./api";

export type User = {
  id: string;
  email: string;
  profile?: { name?: string; dateOfBirth?: string; gender?: string; heightCm?: number; weightKg?: number; goals?: string[]; conditions?: string[]; onboarding?: { completed?: boolean; activity?: string; sleepHours?: number; diet?: string } };
  consents?: { documentKey: string; version?: string; acceptedAt?: string; grantedBy?: string }[];
};
type AuthValue = { user: User | null; loading: boolean; startupError: string | null; retrySession: () => Promise<void>; login: (email: string, password: string) => Promise<void>; guestLogin: () => Promise<void>; verifyOtp: (email: string, code: string) => Promise<void>; resetPassword: (email: string, code: string, password: string) => Promise<void>; reload: () => Promise<void>; logout: () => Promise<void> };
const AuthContext = createContext<AuthValue>({} as AuthValue);
export function AuthProvider({ children }: PropsWithChildren) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [startupError, setStartupError] = useState<string | null>(null);
  const authGeneration = useRef(0);
  const reload = useCallback(async () => {
    const generation = authGeneration.current;
    const data = await api.getFresh<User>("/users/me");
    if (generation === authGeneration.current) { setUser(data); setStartupError(null); }
  }, []);
  const retrySession = useCallback(async () => {
    const generation = authGeneration.current;
    setLoading(true);
    setStartupError(null);
    try {
      const token = await secureStorage.getItemAsync("refreshToken");
      if (token) await reload();
    } catch (error) {
      if (generation === authGeneration.current) {
        if (isAuthenticationError(error)) { await clearTokens(); setUser(null); }
        else setStartupError("We could not connect to your account. Check your connection and try again.");
      }
    } finally { if (generation === authGeneration.current) setLoading(false); }
  }, [reload]);
  useEffect(() => onSessionInvalidated(() => {
    authGeneration.current += 1;
    setUser(null);
    setStartupError(null);
    setLoading(false);
  }), []);
  useEffect(() => { void retrySession(); }, [retrySession]);

  const accept = useCallback(async (pending: Promise<{ user: User; accessToken: string; refreshToken: string }>) => {
    const generation = authGeneration.current;
    const data = await pending;
    if (generation !== authGeneration.current) return;
    const acceptedGeneration = ++authGeneration.current;
    await saveTokens(data);
    if (acceptedGeneration !== authGeneration.current) return;
    setStartupError(null);
    setUser(data.user);
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    await accept(api.post("/auth/login", { email, password }));
  }, [accept]);

  const logout = useCallback(async () => {
    authGeneration.current += 1;
    await signOut();
    setUser(null);
    setStartupError(null);
    setLoading(false);
  }, []);

  const guestLogin = useCallback(async () => {
    await accept(api.post("/auth/guest"));
  }, [accept]);

  const verifyOtp = useCallback(async (identifier: string, code: string) => {
    await accept(api.post("/auth/otp/verify", { identifier, code, purpose: "login" }));
  }, [accept]);

  // A reset ends with a session, so the member is not asked to type the password they just set.
  // The server drops every other refresh token at the same time.
  const resetPassword = useCallback(async (email: string, code: string, password: string) => {
    await accept(api.post("/auth/password/reset", { email, code, password }));
  }, [accept]);

  const value = useMemo(() => ({ user, loading, startupError, retrySession, reload, login, guestLogin, verifyOtp, resetPassword, logout }), [user, loading, startupError, retrySession, reload, login, guestLogin, verifyOtp, resetPassword, logout]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);

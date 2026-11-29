import axios from "axios";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { TOKEN_STORAGE_KEY, getApiErrorMessage } from "../api/client";
import { getProfile, login as loginRequest, register as registerRequest, type AuthDto } from "../api/services";

const USER_STORAGE_KEY = "shopsphere-user";

export interface AuthUser {
  id: number;
  fullName: string;
  email: string;
  roles: string[];
}

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  error: string;
  login: (email: string, password: string) => Promise<void>;
  register: (fullName: string, email: string, password: string) => Promise<void>;
  logout: () => void;
  clearError: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function isAuthUser(user: unknown): user is AuthUser {
  return typeof user === "object" && user !== null &&
    "id" in user && typeof user.id === "number" &&
    "fullName" in user && typeof user.fullName === "string" &&
    "email" in user && typeof user.email === "string" &&
    "roles" in user && Array.isArray(user.roles) && user.roles.every((role) => typeof role === "string");
}

function parseUser(value: string | null): AuthUser | null {
  if (!value) return null;
  try {
    const user: unknown = JSON.parse(value);
    if (isAuthUser(user)) return user;
    window.localStorage.removeItem(USER_STORAGE_KEY);
  } catch {
    window.localStorage.removeItem(USER_STORAGE_KEY);
  }
  return null;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(() =>
    window.localStorage.getItem(TOKEN_STORAGE_KEY) ? parseUser(window.localStorage.getItem(USER_STORAGE_KEY)) : null,
  );
  const [loading, setLoading] = useState(Boolean(window.localStorage.getItem(TOKEN_STORAGE_KEY)));
  const [error, setError] = useState("");

  const clearSession = useCallback(() => {
    window.localStorage.removeItem(TOKEN_STORAGE_KEY);
    window.localStorage.removeItem(USER_STORAGE_KEY);
    setUser(null);
  }, []);

  useEffect(() => {
    const onUnauthorized = () => clearSession();
    window.addEventListener("shopsphere:unauthorized", onUnauthorized);
    return () => window.removeEventListener("shopsphere:unauthorized", onUnauthorized);
  }, [clearSession]);

  useEffect(() => {
    if (!window.localStorage.getItem(TOKEN_STORAGE_KEY)) return;
    let active = true;
    getProfile()
      .then((profile) => {
        if (!active) return;
        if (!isAuthUser(profile)) {
          clearSession();
          throw new Error("The account service returned an invalid profile. Please sign in again.");
        }
        setUser(profile);
        window.localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(profile));
      })
      .catch((cause) => {
        if (!active) return;
        if (axios.isAxiosError(cause) && cause.response?.status !== 401) {
          setError(getApiErrorMessage(cause));
        } else if (cause instanceof Error) {
          setError(cause.message);
        }
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [clearSession]);

  const acceptSession = useCallback((session: AuthDto) => {
    window.localStorage.setItem(TOKEN_STORAGE_KEY, session.accessToken);
    window.localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(session.user));
    setUser(session.user);
    setError("");
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    try { acceptSession(await loginRequest({ email, password })); }
    catch (cause) { const message = getApiErrorMessage(cause); setError(message); throw new Error(message); }
  }, [acceptSession]);

  const register = useCallback(async (fullName: string, email: string, password: string) => {
    try { acceptSession(await registerRequest({ fullName, email, password })); }
    catch (cause) { const message = getApiErrorMessage(cause); setError(message); throw new Error(message); }
  }, [acceptSession]);

  const logout = useCallback(() => { clearSession(); setError(""); }, [clearSession]);
  const value = useMemo(() => ({ user, loading, error, login, register, logout, clearError: () => setError("") }), [user, loading, error, login, register, logout]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used within AuthProvider.");
  return value;
}

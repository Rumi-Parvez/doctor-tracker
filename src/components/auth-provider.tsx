"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { authClient } from "@/lib/auth-client";
import { clearAuthToken, setAuthToken } from "@/lib/config";
import type { Role, User } from "@/types";

type SignUpRole = Exclude<Role, "admin">;

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (payload: {
    fullName: string;
    email: string;
    password: string;
    phone?: string;
    role: SignUpRole;
  }) => Promise<User>;
  logout: () => Promise<void>;
  refresh: () => Promise<User | null>;
  setUser: (user: User | null) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

async function loadProfile() {
  const session = await authClient.getSession();
  if (session.error) throw new Error(session.error.message || "Unable to check your sign-in status");
  if (!session.data?.user) {
    clearAuthToken();
    return null;
  }
  const sessionToken = (session.data as { session?: { token?: string } })?.session?.token;
  if (sessionToken) setAuthToken(sessionToken);
  try {
    return await api<User>("/auth/me");
  } catch (error) {
    await authClient.signOut().catch(() => {});
    clearAuthToken();
    throw error;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const queryClient = useQueryClient();

  const refresh = useCallback(async () => {
    const profile = await loadProfile();
    setUser(profile);
    return profile;
  }, []);

  useEffect(() => {
    let active = true;
    loadProfile()
      .then((profile) => {
        if (active) setUser(profile);
      })
      .catch((error: unknown) => {
        if (active) {
          setUser(null);
          toast.error(error instanceof Error ? error.message : "Unable to load your account");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const result = await authClient.signIn.email({ email, password });
    if (result.error) throw new Error(result.error.message || "Unable to sign in");
    const responseToken = (result.data as { token?: string } | null)?.token;
    if (responseToken) setAuthToken(responseToken);
    try {
      const profile = await api<User>("/auth/me");
      setUser(profile);
      return profile;
    } catch (error) {
      await authClient.signOut().catch(() => {});
      clearAuthToken();
      throw error;
    }
  }, []);

  const register = useCallback(async (payload: {
    fullName: string;
    email: string;
    password: string;
    phone?: string;
    role: SignUpRole;
  }) => {
    const result = await authClient.signUp.email({
      name: payload.fullName,
      email: payload.email,
      password: payload.password,
      phone: payload.phone || "",
      role: payload.role,
    });
    if (result.error) throw new Error(result.error.message || "Unable to create account");
    const responseToken = (result.data as { token?: string } | null)?.token;
    if (responseToken) setAuthToken(responseToken);
    try {
      const profile = await api<User>("/auth/me");
      setUser(profile);
      return profile;
    } catch (error) {
      await authClient.signOut().catch(() => {});
      clearAuthToken();
      throw error;
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      const result = await authClient.signOut();
      if (result.error) throw new Error(result.error.message || "Unable to sign out");
    } finally {
      clearAuthToken();
      setUser(null);
      queryClient.clear();
    }
  }, [queryClient]);

  const value = useMemo(
    () => ({ user, loading, login, register, logout, refresh, setUser }),
    [user, loading, login, register, logout, refresh]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider");
  return context;
}

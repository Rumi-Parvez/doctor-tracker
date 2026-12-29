"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { api, ApiError, setAuthToken } from "@/lib/api";
import type { Me } from "@/types";

interface AuthContextValue {
  user: Me | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<Me>;
  register: (payload: { fullName: string; email: string; password: string; phone?: string }) => Promise<Me>;
  logout: () => Promise<void>;
  refresh: () => Promise<Me | null>;
  setUser: (user: Me | null) => void;
  can: (permission: string) => boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function isAuthError(error: unknown) {
  return error instanceof ApiError && (error.status === 401 || error.status === 403);
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<Me | null>(null);
  const [loading, setLoading] = useState(true);
  const queryClient = useQueryClient();

  const refresh = useCallback(async () => {
    try {
      const profile = await api<Me>("/auth/me");
      setUser(profile);
      return profile;
    } catch (error) {
      if (isAuthError(error)) {
        setUser(null);
        return null;
      }
      throw error;
    }
  }, []);

  useEffect(() => {
    let active = true;
    api<{ user: Me | null }>("/auth/session")
      .then((res) => {
        if (active) setUser(res?.user ?? null);
      })
      .catch(() => {
        if (active) setUser(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const response = await api<{ user: Me; token: string }>("/auth/login", {
      method: "POST",
      body: { email, password },
    });
    if (response?.token) setAuthToken(response.token);
    const profile = response?.user ?? (await api<Me>("/auth/me"));
    setUser(profile);
    return profile;
  }, []);

  const register = useCallback(
    async (payload: { fullName: string; email: string; password: string; phone?: string }) => {
      const response = await api<{ user: Me; token: string }>("/auth/register", {
        method: "POST",
        body: payload,
      });
      if (response?.token) setAuthToken(response.token);
      const profile = response?.user ?? (await api<Me>("/auth/me"));
      setUser(profile);
      return profile;
    },
    []
  );

  const logout = useCallback(async () => {
    try {
      await api("/auth/logout", { method: "POST" });
    } catch {
      // Even if the network call fails, clear the local session state.
    } finally {
      setAuthToken(null);
      setUser(null);
      queryClient.clear();
    }
  }, [queryClient]);

  const can = useCallback(
    (permission: string) => {
      const perms = user?.permissions || [];
      return perms.includes("*") || perms.includes(permission);
    },
    [user]
  );

  const value = useMemo(
    () => ({ user, loading, login, register, logout, refresh, setUser, can }),
    [user, loading, login, register, logout, refresh, can]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider");
  return context;
}

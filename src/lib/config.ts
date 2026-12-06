const DEFAULT_BACKEND_ORIGIN = "http://localhost:5000";
const DEFAULT_FRONTEND_ORIGIN = "http://localhost:3000";
export const AUTH_TOKEN_COOKIE = "dt_auth_token";
const TOKEN_STORAGE_KEY = AUTH_TOKEN_COOKIE;

function stripTrailingSlashes(value?: string) {
  return value ? value.trim().replace(/\/+$/, "") : "";
}

function resolveApiUrl() {
  const rawApi = stripTrailingSlashes(process.env.NEXT_PUBLIC_API_URL);
  if (rawApi) {
    return rawApi.endsWith("/api/v1") ? rawApi : `${rawApi}/api/v1`;
  }

  return `${DEFAULT_BACKEND_ORIGIN}/api/v1`;
}

function resolveAuthUrl() {
  if (typeof window !== "undefined") {
    return window.location.origin;
  }
  const rawAuth = stripTrailingSlashes(process.env.NEXT_PUBLIC_AUTH_URL);
  if (rawAuth) {
    return rawAuth.replace(/\/api\/auth$/, "");
  }
  const betterAuthUrl = stripTrailingSlashes(process.env.BETTER_AUTH_URL);
  if (betterAuthUrl) {
    return betterAuthUrl.replace(/\/api\/auth$/, "");
  }
  if (process.env.VERCEL_URL) {
    return `https://${process.env.VERCEL_URL}`;
  }
  return DEFAULT_FRONTEND_ORIGIN;
}

export const API_URL = resolveApiUrl();
export const AUTH_URL = resolveAuthUrl();

export function getAuthToken(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setAuthToken(token: string | null | undefined) {
  if (typeof window === "undefined" || !token) return;
  try {
    window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
    const secure = window.location.protocol === "https:" ? "; Secure" : "";
    document.cookie = `${AUTH_TOKEN_COOKIE}=${encodeURIComponent(token)}; Path=/; Max-Age=604800; SameSite=Lax${secure}`;
  } catch {
    // Ignore storage errors (e.g., restricted private browsing).
  }
}

export function clearAuthToken() {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(TOKEN_STORAGE_KEY);
    const secure = window.location.protocol === "https:" ? "; Secure" : "";
    document.cookie = `${AUTH_TOKEN_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax${secure}`;
  } catch {
    // Ignore storage errors.
  }
}

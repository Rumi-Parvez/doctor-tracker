const DEFAULT_BACKEND_ORIGIN = "http://localhost:5000";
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

  const rawAuth = stripTrailingSlashes(process.env.NEXT_PUBLIC_AUTH_URL);
  if (rawAuth) {
    const base = rawAuth.replace(/\/api\/auth$/, "");
    return `${base}/api/v1`;
  }

  return `${DEFAULT_BACKEND_ORIGIN}/api/v1`;
}

function resolveAuthUrl(apiUrl: string) {
  const rawAuth = stripTrailingSlashes(process.env.NEXT_PUBLIC_AUTH_URL);
  if (rawAuth) {
    return rawAuth.replace(/\/api\/auth$/, "");
  }
  return apiUrl.replace(/\/api\/v1$/, "") || DEFAULT_BACKEND_ORIGIN;
}

export const API_URL = resolveApiUrl();
export const AUTH_URL = resolveAuthUrl(API_URL);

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

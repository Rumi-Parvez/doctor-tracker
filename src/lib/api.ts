import { API_URL } from "@/lib/config";

export { API_URL };

const TOKEN_STORAGE_KEY = "carepoint_auth_token";

export function getAuthToken(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setAuthToken(token: string | null) {
  if (typeof window === "undefined") return;
  try {
    if (token) {
      window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
      const secure = window.location.protocol === "https:" ? "; Secure" : "";
      document.cookie = `dt_token=${encodeURIComponent(token)}; Path=/; Max-Age=28800; SameSite=Lax${secure}`;
    } else {
      window.localStorage.removeItem(TOKEN_STORAGE_KEY);
      document.cookie = "dt_token=; Path=/; Max-Age=0; SameSite=Lax";
    }
  } catch {
    // Ignore storage errors (private browsing, etc.)
  }
}

export class ApiError extends Error {
  status: number;
  code?: string;
  errors: { field: string; message: string }[] | null;

  constructor(
    message: string,
    status: number,
    errors: { field: string; message: string }[] | null = null,
    code?: string
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.errors = errors;
    this.code = code;
  }
}

export interface Meta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
  [key: string]: unknown;
}

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  meta: Meta | null;
}

export type QueryValue = string | number | boolean | undefined | null;

export type RequestOptions = Omit<RequestInit, "body"> & {
  body?: unknown;
  query?: Record<string, QueryValue>;
};

export function buildQuery(query?: Record<string, QueryValue>) {
  if (!query) return "";
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== null && value !== "") params.set(key, String(value));
  }
  const text = params.toString();
  return text ? `?${text}` : "";
}

export async function apiFetch<T>(path: string, options: RequestOptions = {}): Promise<ApiResponse<T>> {
  const { body, query, headers, ...rest } = options;
  const url = `${API_URL}${path.startsWith("/") ? path : `/${path}`}${buildQuery(query)}`;

  const token = getAuthToken();
  let response: Response;
  try {
    response = await fetch(url, {
      ...rest,
      credentials: "include",
      headers: {
        ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(headers || {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: "no-store",
    });
  } catch {
    throw new ApiError("Cannot reach the API server. Make sure the backend is running.", 0);
  }

  let payload: (ApiResponse<T> & { code?: string; errors?: { field: string; message: string }[] }) | null = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok || !payload?.success) {
    throw new ApiError(
      payload?.message || `Request failed with status ${response.status}`,
      response.status,
      payload?.errors || null,
      payload?.code
    );
  }

  return payload;
}

export async function api<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const response = await apiFetch<T>(path, options);
  return response.data;
}

export function errorMessage(error: unknown, fallback = "Something went wrong") {
  if (error instanceof ApiError) {
    if (error.errors?.length) return error.errors.map((e) => e.message).join(", ");
    return error.message || fallback;
  }
  if (error instanceof Error) return error.message || fallback;
  return fallback;
}

function trimSlash(value: string) {
  return value.replace(/\/+$/, "");
}

function normalizeUrl(value: string, fallback: string) {
  const cleaned = trimSlash((value || fallback).trim());
  if (!cleaned) return fallback;
  if (cleaned.startsWith("/") || cleaned.startsWith("http://") || cleaned.startsWith("https://")) {
    return cleaned;
  }
  return `https://${cleaned}`;
}

/** API base used from the browser. Defaults to the same-origin Next.js rewrite. */
export const API_URL = normalizeUrl(process.env.NEXT_PUBLIC_API_URL || "", "/api/v1");

/** Absolute Socket.IO server URL (socket.io cannot go through the /api rewrite). */
export const SOCKET_URL = normalizeUrl(process.env.NEXT_PUBLIC_SOCKET_URL || "", "http://localhost:5000");

/** Backend API URL used only on the server (proxy.ts). */
export const BACKEND_API_URL = normalizeUrl(process.env.BACKEND_API_URL || "", "http://localhost:5000/api/v1");

export const AUTH_COOKIE = "dt_token";
export const APP_NAME = process.env.NEXT_PUBLIC_APP_NAME || "CarePoint";

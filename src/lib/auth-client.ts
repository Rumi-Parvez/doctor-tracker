"use client";

import { createAuthClient } from "better-auth/react";
import { inferAdditionalFields } from "better-auth/client/plugins";
import { AUTH_URL, getAuthToken, setAuthToken } from "@/lib/config";

export const authClient = createAuthClient({
  baseURL: typeof window !== "undefined" ? window.location.origin : AUTH_URL,
  basePath: "/api/auth",
  fetchOptions: {
    credentials: "include",
    auth: {
      type: "Bearer",
      token: () => getAuthToken() ?? undefined,
    },
    onSuccess: (context) => {
      const nextToken = context.response.headers.get("set-auth-token");
      if (nextToken) {
        setAuthToken(nextToken);
      }
    },
  },
  plugins: [
    inferAdditionalFields<
      never,
      {
        user: {
          role: { type: "string"; required: true; input: true; defaultValue: "patient" };
          phone: { type: "string"; input: true; defaultValue: "" };
        };
      }
    >(),
  ],
});

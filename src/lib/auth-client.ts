"use client";

import { createAuthClient } from "better-auth/react";
import { inferAdditionalFields } from "better-auth/client/plugins";

export const authClient = createAuthClient({
  baseURL: process.env.NEXT_PUBLIC_AUTH_URL || "http://localhost:5000",
  fetchOptions: { credentials: "include" },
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

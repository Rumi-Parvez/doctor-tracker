import { MongoClient } from "mongodb";
import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { nextCookies } from "better-auth/next-js";
import { bearer, oAuthProxy } from "better-auth/plugins";
import { z } from "zod";

function normalizeUrl(value?: string) {
  return value ? value.trim().replace(/\/+$/, "") : "";
}

function getHostname(url?: string) {
  if (!url) return "";
  try {
    return new URL(url).host;
  } catch {
    return "";
  }
}

function getConfiguredAppUrl() {
  const configured =
    normalizeUrl(process.env.BETTER_AUTH_URL) ||
    normalizeUrl(process.env.NEXT_PUBLIC_AUTH_URL);
  if (configured) return configured;

  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  }
  if (process.env.VERCEL_URL) {
    return `https://${process.env.VERCEL_URL}`;
  }
  return "http://localhost:3000";
}

function getOAuthProxyProductionUrl(fallbackUrl: string) {
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  }
  return fallbackUrl;
}

const globalForAuth = globalThis as typeof globalThis & {
  __dtFrontendAuthMongoClient?: MongoClient;
  __dtFrontendAuthMongoPromise?: Promise<MongoClient>;
  __dtFrontendAuthInstance?: ReturnType<typeof createAuthInstance>;
};

function getMongoClient() {
  const uri =
    process.env.MONGODB_CLIENT_URI ||
    process.env.BETTER_AUTH_MONGODB_URI ||
    process.env.MONGODB_URI;

  if (!uri) {
    throw new Error("MONGODB_CLIENT_URI is required for Better Auth");
  }

  if (!globalForAuth.__dtFrontendAuthMongoClient) {
    globalForAuth.__dtFrontendAuthMongoClient = new MongoClient(uri, {
      serverSelectionTimeoutMS: 15000,
      maxPoolSize: 10,
    });
  }

  return globalForAuth.__dtFrontendAuthMongoClient;
}

export async function ensureAuthDbConnected() {
  const client = getMongoClient();
  if (!globalForAuth.__dtFrontendAuthMongoPromise) {
    globalForAuth.__dtFrontendAuthMongoPromise = client.connect().catch((error) => {
      globalForAuth.__dtFrontendAuthMongoPromise = undefined;
      throw error;
    });
  }
  await globalForAuth.__dtFrontendAuthMongoPromise;
}

function createAuthInstance() {
  const client = getMongoClient();
  const db = client.db();
  const appUrl = getConfiguredAppUrl();
  const proxyProductionUrl = getOAuthProxyProductionUrl(appUrl);
  const isVercelDeployment = Boolean(process.env.VERCEL || process.env.VERCEL_ENV);
  const isVercelPreview = process.env.VERCEL_ENV === "preview";

  const googleClientId = process.env.GOOGLE_CLIENT_ID || "";
  const googleClientSecret = process.env.GOOGLE_CLIENT_SECRET || "";

  const extraTrustedOrigins = (process.env.BETTER_AUTH_TRUSTED_ORIGINS || "")
    .split(",")
    .map(normalizeUrl)
    .filter(Boolean);

  const allowedHosts = Array.from(
    new Set(
      [
        "localhost",
        "localhost:*",
        "127.0.0.1",
        "127.0.0.1:*",
        "*.vercel.app",
        getHostname(appUrl),
        getHostname(process.env.NEXT_PUBLIC_AUTH_URL),
        ...extraTrustedOrigins.map(getHostname),
        process.env.VERCEL_URL || "",
        process.env.VERCEL_PROJECT_PRODUCTION_URL || "",
      ].filter(Boolean)
    )
  );

  return betterAuth({
    appName: process.env.NEXT_PUBLIC_APP_NAME || "Doctor Tracker",
    baseURL: {
      allowedHosts,
      fallback: appUrl,
      protocol: "auto",
    },
    basePath: "/api/auth",
    secret: process.env.BETTER_AUTH_SECRET,
    database: mongodbAdapter(db, { client, transaction: false }),
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 8,
      maxPasswordLength: 72,
      revokeSessionsOnPasswordReset: true,
    },
    socialProviders:
      googleClientId && googleClientSecret
        ? {
            google: {
              clientId: googleClientId,
              clientSecret: googleClientSecret,
            },
          }
        : {},
    account: {
      accountLinking: {
        enabled: true,
        trustedProviders: ["google"],
        requireLocalEmailVerified: false,
      },
    },
    trustedOrigins: async (request) => {
      const origins = new Set<string>([
        appUrl,
        proxyProductionUrl,
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:*",
        "http://127.0.0.1:*",
        "https://*.vercel.app",
        ...extraTrustedOrigins,
      ]);

      if (process.env.NEXT_PUBLIC_AUTH_URL) {
        origins.add(normalizeUrl(process.env.NEXT_PUBLIC_AUTH_URL));
      }
      if (process.env.VERCEL_URL) {
        origins.add(`https://${process.env.VERCEL_URL}`);
      }
      if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
        origins.add(`https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`);
      }

      const reqOrigin = request?.headers?.get("origin");
      if (reqOrigin && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(reqOrigin)) {
        origins.add(reqOrigin);
      }

      return Array.from(origins).filter(Boolean);
    },
    advanced: {
      trustedProxyHeaders: true,
      useSecureCookies: isVercelDeployment,
    },
    user: {
      additionalFields: {
        role: {
          type: "string",
          required: true,
          input: true,
          defaultValue: "patient",
          validator: { input: z.enum(["patient", "doctor"]) },
        },
        phone: {
          type: "string",
          required: false,
          input: true,
          defaultValue: "",
        },
      },
    },
    plugins: [
      bearer(),
      ...(isVercelPreview ? [oAuthProxy({ productionURL: proxyProductionUrl })] : []),
      nextCookies(),
    ],
  });
}

export function getAuth() {
  if (!globalForAuth.__dtFrontendAuthInstance) {
    globalForAuth.__dtFrontendAuthInstance = createAuthInstance();
  }
  return globalForAuth.__dtFrontendAuthInstance;
}

import { toNextJsHandler } from "better-auth/next-js";
import { ensureAuthDbConnected, getAuth } from "@/lib/auth";

export const runtime = "nodejs";

async function handleAuthRequest(request: Request) {
  await ensureAuthDbConnected();
  return getAuth().handler(request);
}

export const { GET, POST, PATCH, PUT, DELETE } = toNextJsHandler(handleAuthRequest);

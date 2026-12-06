import { NextRequest, NextResponse } from "next/server";
import { API_URL, AUTH_TOKEN_COOKIE } from "@/lib/config";

function redirectToLogin(request: NextRequest) {
  const loginUrl = request.nextUrl.clone();
  loginUrl.pathname = "/login";
  loginUrl.search = "";
  return NextResponse.redirect(loginUrl);
}

function authUnavailable() {
  return new NextResponse("Authentication service unavailable.", { status: 503 });
}

export async function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  if (pathname === "/login" || pathname === "/register" || pathname.startsWith("/api/auth")) {
    return NextResponse.next();
  }

  const token = request.cookies.get(AUTH_TOKEN_COOKIE)?.value;
  if (!token) {
    return redirectToLogin(request);
  }

  let response: Response;
  try {
    response = await fetch(`${API_URL}/auth/me`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });
  } catch {
    return authUnavailable();
  }

  if (response.status === 401 || response.status === 403) {
    return redirectToLogin(request);
  }
  if (!response.ok) {
    return authUnavailable();
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    return authUnavailable();
  }

  if (!payload || typeof payload !== "object" || !("success" in payload)) {
    return authUnavailable();
  }
  if (payload.success !== true) {
    return redirectToLogin(request);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|api/auth).*)"],
};

import { NextRequest, NextResponse } from "next/server";
import { AUTH_COOKIE, BACKEND_API_URL } from "@/lib/config";

const PORTAL_ROLES: { prefix: string; roles: string[]; home: string }[] = [
  { prefix: "/admin", roles: ["SUPER_ADMIN"], home: "/admin/dashboard" },
  { prefix: "/manager", roles: ["BRANCH_MANAGER"], home: "/manager/dashboard" },
  { prefix: "/doctor", roles: ["DOCTOR"], home: "/doctor/dashboard" },
  { prefix: "/reception", roles: ["RECEPTIONIST"], home: "/reception/dashboard" },
  { prefix: "/lab-technician", roles: ["LAB_TECHNICIAN"], home: "/lab-technician/dashboard" },
  { prefix: "/lab-reviewer", roles: ["LAB_REVIEWER"], home: "/lab-reviewer/dashboard" },
  { prefix: "/accountant", roles: ["ACCOUNTANT"], home: "/accountant/dashboard" },
  { prefix: "/patient", roles: ["PATIENT"], home: "/patient/dashboard" },
];

const ROLE_HOME: Record<string, string> = {
  SUPER_ADMIN: "/admin/dashboard",
  BRANCH_MANAGER: "/manager/dashboard",
  DOCTOR: "/doctor/dashboard",
  RECEPTIONIST: "/reception/dashboard",
  LAB_TECHNICIAN: "/lab-technician/dashboard",
  LAB_REVIEWER: "/lab-reviewer/dashboard",
  ACCOUNTANT: "/accountant/dashboard",
  PATIENT: "/patient/dashboard",
};

async function roleFromToken(token: string): Promise<string | null> {
  try {
    const response = await fetch(`${BACKEND_API_URL}/auth/me`, {
      headers: { Authorization: `Bearer ${token}`, Cookie: `${AUTH_COOKIE}=${token}` },
      cache: "no-store",
    });
    if (!response.ok) return null;
    const payload = (await response.json()) as { success?: boolean; data?: { role?: string } };
    if (!payload?.success || !payload.data?.role) return null;
    return payload.data.role;
  } catch {
    return null;
  }
}

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const portal = PORTAL_ROLES.find((p) => pathname === p.prefix || pathname.startsWith(`${p.prefix}/`));
  const isAuthPage = pathname === "/login" || pathname === "/register";
  const token = request.cookies.get(AUTH_COOKIE)?.value;

  if (!portal && !isAuthPage) return NextResponse.next();

  const role = token ? await roleFromToken(token) : null;

  if (portal) {
    if (!role) {
      const loginUrl = request.nextUrl.clone();
      loginUrl.pathname = "/login";
      loginUrl.search = `?next=${encodeURIComponent(pathname + search)}`;
      const response = NextResponse.redirect(loginUrl);
      if (token) response.cookies.delete(AUTH_COOKIE);
      return response;
    }
    if (!portal.roles.includes(role)) {
      const homeUrl = request.nextUrl.clone();
      homeUrl.pathname = ROLE_HOME[role] || "/";
      homeUrl.search = "";
      return NextResponse.redirect(homeUrl);
    }
    return NextResponse.next();
  }

  // Already signed in and visiting /login or /register -> go to the role workspace.
  if (role) {
    const homeUrl = request.nextUrl.clone();
    homeUrl.pathname = ROLE_HOME[role] || "/";
    homeUrl.search = "";
    return NextResponse.redirect(homeUrl);
  }
  return NextResponse.next();
}

export const config = {
  matcher: [
    "/login",
    "/register",
    "/admin/:path*",
    "/manager/:path*",
    "/doctor/:path*",
    "/reception/:path*",
    "/lab-technician/:path*",
    "/lab-reviewer/:path*",
    "/accountant/:path*",
    "/patient/:path*",
  ],
};

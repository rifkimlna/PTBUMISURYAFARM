import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { verifyToken, type Role } from "./lib/auth";

// Endpoint yang memang publik. Selain daftar ini, SEMUA /api wajib token.
// Format: prefix path + method yang diizinkan.
const PUBLIC_ROUTES: Array<{ path: string; methods: string[] }> = [
  { path: "/api/auth/login", methods: ["POST"] },
  { path: "/api/auth/register", methods: ["POST"] },
  { path: "/api/auth/logout", methods: ["POST", "GET"] },
  { path: "/api/health", methods: ["GET", "HEAD"] },
  { path: "/api/publik", methods: ["GET", "HEAD"] },
  { path: "/api/karir/lowongan", methods: ["GET", "HEAD"] },
  { path: "/api/karir/lamar", methods: ["POST"] },
];

function isPublicRoute(pathname: string, method: string): boolean {
  return PUBLIC_ROUTES.some(
    (route) =>
      (pathname === route.path || pathname.startsWith(route.path + "/")) &&
      route.methods.includes(method)
  );
}

const PAGE_ROLES: Array<{ prefix: string; roles: Role[] }> = [
  { prefix: "/keuangan", roles: ["SUPER_ADMIN", "ADMIN_KEUANGAN"] },
  { prefix: "/perkebunan", roles: ["SUPER_ADMIN", "ADMIN_PERTANIAN"] },
  { prefix: "/petugas", roles: ["SUPER_ADMIN", "ADMIN_PERTANIAN", "PETUGAS_LAPANGAN"] },
  { prefix: "/admin", roles: ["SUPER_ADMIN"] },
];

function getToken(req: NextRequest): string | null {
  const authHeader = req.headers.get("authorization");
  const bearer = authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : null;
  const cookieToken = req.cookies.get("token")?.value || req.cookies.get("auth-token")?.value;
  return bearer || cookieToken || null;
}

function homeForRole(role: Role): string {
  if (role === "SUPER_ADMIN") return "/admin";
  if (role === "ADMIN_KEUANGAN") return "/keuangan";
  if (role === "ADMIN_PERTANIAN") return "/perkebunan";
  return "/petugas/scan";
}

export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const method = req.method;

  if (!pathname.startsWith("/api")) {
    const pageRule = PAGE_ROLES.find(
      (rule) => pathname === rule.prefix || pathname.startsWith(rule.prefix + "/")
    );
    if (!pageRule) return NextResponse.next();

    const pageToken = getToken(req);
    const pageSession = pageToken ? await verifyToken(pageToken) : null;
    if (!pageSession) {
      return NextResponse.redirect(new URL("/login", req.url));
    }
    if (!pageRule.roles.includes(pageSession.role)) {
      return NextResponse.redirect(new URL(homeForRole(pageSession.role), req.url));
    }
    return NextResponse.next();
  }

  if (method === "OPTIONS") return NextResponse.next();
  if (isPublicRoute(pathname, method)) return NextResponse.next();

  const token = getToken(req);
  if (!token) {
    return NextResponse.json(
      { success: false, message: "Unauthorized - silakan login terlebih dahulu" },
      { status: 401 }
    );
  }

  const payload = await verifyToken(token);
  if (!payload) {
    return NextResponse.json(
      { success: false, message: "Unauthorized - token tidak valid atau expired" },
      { status: 401 }
    );
  }

  const requestHeaders = new Headers(req.headers);
  requestHeaders.set("x-user-id", payload.userId);
  requestHeaders.set("x-user-role", payload.role);
  requestHeaders.set("x-user-email", payload.email);

  return NextResponse.next({
    request: { headers: requestHeaders },
  });
}

export const config = {
  matcher: [
    "/api/:path*",
    "/keuangan/:path*",
    "/perkebunan/:path*",
    "/petugas/:path*",
    "/admin/:path*",
  ],
};

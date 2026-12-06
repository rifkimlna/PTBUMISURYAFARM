import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { extractTokenFromRequest, verifyToken } from "./lib/auth";

/**
 * Middleware for server-side authentication and authorization.
 * Protects all routes under /perkebunan, /keuangan, /petugas, /admin
 * by validating JWT token from cookie or Authorization header.
 */

// Routes that don't require authentication
const PUBLIC_PATHS = [
  "/",
  "/login",
  "/register",
  "/api/auth/login",
  "/api/auth/register",
  "/api/auth/logout",
  "/api/auth/me",
];

// Role-based route access mapping
const ROLE_ROUTES: Record<string, string[]> = {
  "/perkebunan": ["SUPER_ADMIN", "ADMIN_PERTANIAN", "PETUGAS_LAPANGAN"],
  "/keuangan": ["SUPER_ADMIN", "ADMIN"],
  "/petugas": ["SUPER_ADMIN", "ADMIN_PERTANIAN", "PETUGAS_LAPANGAN"],
  "/admin": ["SUPER_ADMIN"],
};

// Helper to check if path matches a protected prefix
function getProtectedPrefix(pathname: string): string | null {
  for (const prefix of Object.keys(ROLE_ROUTES)) {
    if (pathname === prefix || pathname.startsWith(prefix + "/")) {
      return prefix;
    }
  }
  return null;
}

// Helper to check if path is public
function isPublicPath(pathname: string): boolean {
  return PUBLIC_PATHS.some((p) => pathname === p || pathname.startsWith(p + "/"));
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Skip static files and Next.js internals
  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/static") ||
    pathname.startsWith("/favicon") ||
    pathname.includes(".")
  ) {
    return NextResponse.next();
  }

  // Allow public paths
  if (isPublicPath(pathname)) {
    return NextResponse.next();
  }

  // Check if path is protected
  const protectedPrefix = getProtectedPrefix(pathname);
  if (!protectedPrefix) {
    // Not a protected route, allow (e.g., other public pages)
    return NextResponse.next();
  }

  const allowedRoles = ROLE_ROUTES[protectedPrefix];

  // Extract and verify token
  const token = extractTokenFromRequest(request);
  if (!token) {
    // No token - redirect to login with redirect parameter
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("redirect", pathname);
    return NextResponse.redirect(loginUrl);
  }

  const payload = await verifyToken(token);
  if (!payload) {
    // Invalid/expired token - redirect to login
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("redirect", pathname);
    return NextResponse.redirect(loginUrl);
  }

  // Check role authorization
  if (!allowedRoles.includes(payload.role)) {
    // Unauthorized role - redirect to unauthorized page or home
    const unauthorizedUrl = new URL("/unauthorized", request.url);
    unauthorizedUrl.searchParams.set("required", allowedRoles.join(","));
    return NextResponse.redirect(unauthorizedUrl);
  }

  // Add user info to headers for downstream use (Server Components can read via headers)
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-user-id", payload.userId);
  requestHeaders.set("x-user-email", payload.email);
  requestHeaders.set("x-user-nama", payload.nama);
  requestHeaders.set("x-user-role", payload.role);

  return NextResponse.next({
    request: { headers: requestHeaders },
  });
}

export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public files (public folder)
     */
    "/((?!_next/static|_next/image|favicon.ico|.*\\.png$|.*\\.jpg$|.*\\.svg$|.*\\.ico$|public).*)",
  ],
};
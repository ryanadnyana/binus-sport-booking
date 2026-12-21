import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/auth";

const AUTH_GUEST_ONLY_ROUTES = ["/login", "/register"];
const ADMIN_ONLY_ROUTES = ["/admin"];
const USER_ONLY_ROUTES = ["/home", "/booking", "/history", "/join"];
const AUTH_REQUIRED_ROUTES = ["/booking", "/history", "/profile", "/admin", "/join"];

function matchesRoute(pathname: string, routes: string[]): boolean {
  return routes.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`)
  );
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = token ? await verifySessionToken(token) : null;

  // 1. Block already-authenticated users from /login & /register
  if (matchesRoute(pathname, AUTH_GUEST_ONLY_ROUTES)) {
    if (session) {
      const destination = session.role === "ADMIN" ? "/admin" : "/home";
      return NextResponse.redirect(new URL(destination, request.url));
    }
    return NextResponse.next();
  }

  // 2. Lock ADMIN strictly to /admin, /profile, and / (block /home, /booking, /history, /join/*)
  if (session?.role === "ADMIN" && matchesRoute(pathname, USER_ONLY_ROUTES)) {
    return NextResponse.redirect(new URL("/admin", request.url));
  }

  // 3. Require authentication for protected routes (/booking, /history, /profile, /admin, /join/*)
  if (matchesRoute(pathname, AUTH_REQUIRED_ROUTES)) {
    if (!session) {
      const loginUrl = new URL("/login", request.url);
      if (!matchesRoute(pathname, ADMIN_ONLY_ROUTES)) {
        loginUrl.searchParams.set("redirect", pathname);
      }
      return NextResponse.redirect(loginUrl);
    }

    // 4. Prevent non-admins from accessing /admin
    if (matchesRoute(pathname, ADMIN_ONLY_ROUTES) && session.role !== "ADMIN") {
      return NextResponse.redirect(new URL("/home", request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/login",
    "/register",
    "/home",
    "/booking/:path*",
    "/history/:path*",
    "/profile/:path*",
    "/admin/:path*",
    "/join/:path*",
  ],
};

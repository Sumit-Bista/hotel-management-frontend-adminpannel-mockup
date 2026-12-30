import { NextRequest, NextResponse } from "next/server";
import {
  getStaffDashboardRoute,
  STAFF_DESIGNATIONS,
  STAFF_ROLE_COOKIE,
  STAFF_TOKEN_COOKIE,
  type StaffDesignation,
} from "@/lib/auth-tokens";

function getValidRole(raw: string | undefined): StaffDesignation | null {
  if (!raw) return null;
  return STAFF_DESIGNATIONS.includes(raw as StaffDesignation)
    ? (raw as StaffDesignation)
    : null;
}

function getRoleFromJwtFallback(token: string | undefined): StaffDesignation | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 3 || !parts[1]) return null;
  try {
    const padded = parts[1].replace(/-/g, "+").replace(/_/g, "/") + "===".slice((parts[1].length + 3) % 4);
    const decoded = JSON.parse(atob(padded)) as { designation?: string; role?: string };
    return getValidRole(decoded.designation ?? decoded.role);
  } catch {
    return null;
  }
}

function getStaffDesignationFromPath(pathname: string): StaffDesignation | null {
  if (pathname.startsWith("/staff/waiter")) return "waiter";
  if (pathname.startsWith("/staff/cook")) return "cook";
  if (pathname.startsWith("/staff/room-cleaners")) return "room_cleaners";
  return null;
}

export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const isAdminPath = pathname.startsWith("/admin");
  const isStaffPath = pathname.startsWith("/staff");

  if (!isAdminPath && !isStaffPath) {
    return NextResponse.next();
  }

  const staffJwt = req.cookies.get(STAFF_TOKEN_COOKIE)?.value;
  const staffRole =
    getValidRole(req.cookies.get(STAFF_ROLE_COOKIE)?.value) ?? getRoleFromJwtFallback(staffJwt);
  const hasStaffJwt = Boolean(staffJwt && staffJwt.split(".").length === 3);
  const isAuthenticated = hasStaffJwt;
  const isRoleRestrictedToStaff =
    hasStaffJwt && Boolean(staffRole && staffRole !== "admin");

  if (pathname === "/admin/login") {
    if (isAuthenticated) {
      const dest = isRoleRestrictedToStaff
        ? getStaffDashboardRoute(staffRole)
        : "/admin";
      return NextResponse.redirect(new URL(dest, req.url));
    }
    return NextResponse.next();
  }

  if (pathname === "/staff/login") {
    if (hasStaffJwt && staffRole) {
      return NextResponse.redirect(new URL(getStaffDashboardRoute(staffRole), req.url));
    }
    return NextResponse.next();
  }

  if (isAdminPath) {
    if (!isAuthenticated) {
      const loginUrl = new URL("/admin/login", req.url);
      if (pathname !== "/admin") {
        loginUrl.searchParams.set("next", pathname);
      }
      return NextResponse.redirect(loginUrl);
    }
    if (isRoleRestrictedToStaff) {
      return NextResponse.redirect(new URL(getStaffDashboardRoute(staffRole), req.url));
    }
    return NextResponse.next();
  }

  // /staff routes
  if (pathname === "/staff") {
    const dest =
      hasStaffJwt && staffRole ? getStaffDashboardRoute(staffRole) : "/staff/login";
    return NextResponse.redirect(new URL(dest, req.url));
  }

  if (!isAuthenticated) {
    const inferredRole = getStaffDesignationFromPath(pathname);
    const loginUrl = new URL("/admin/login", req.url);
    if (inferredRole) {
      loginUrl.searchParams.set("designation", inferredRole);
    }
    return NextResponse.redirect(loginUrl);
  }

  if (isRoleRestrictedToStaff) {
    const expectedRoute = getStaffDashboardRoute(staffRole);
    if (pathname !== expectedRoute && !pathname.startsWith(`${expectedRoute}/`)) {
      return NextResponse.redirect(new URL(expectedRoute, req.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin", "/admin/:path*", "/staff", "/staff/:path*"],
};

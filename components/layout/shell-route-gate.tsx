"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";

export function ShellRouteGate({
  guestFallback,
  adminShell,
}: {
  guestFallback: ReactNode;
  adminShell: ReactNode;
}) {
  const pathname = usePathname() || "/";
  if (
    pathname === "/" ||
    pathname === "/guest" ||
    pathname.startsWith("/guest/") ||
    pathname === "/admin/login" ||
    pathname === "/staff" ||
    pathname.startsWith("/staff/")
  ) {
    return <>{guestFallback}</>;
  }
  return <>{adminShell}</>;
}

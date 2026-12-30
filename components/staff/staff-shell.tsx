"use client";

import { useSyncExternalStore, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import {
  clearStaffAuth,
  getServerStaffUserSnapshot,
  getStaffUser,
  STAFF_DESIGNATION_LABELS,
  subscribeStaffAuth,
  type StaffDesignation,
} from "@/lib/auth-tokens";
import { Button } from "@/components/ui/button";

export function StaffShell({
  role,
  title,
  subtitle,
  onRefresh,
  refreshing = false,
  children,
}: {
  role: Exclude<StaffDesignation, "admin">;
  title: string;
  subtitle: string;
  onRefresh?: () => void;
  refreshing?: boolean;
  children: ReactNode;
}) {
  const router = useRouter();
  const user = useSyncExternalStore(
    subscribeStaffAuth,
    getStaffUser,
    getServerStaffUserSnapshot,
  );

  const staffName = user ? `${user.firstName} ${user.lastName}`.trim() : null;
  const roleLabel = STAFF_DESIGNATION_LABELS[role];

  return (
    <div className="min-h-screen bg-[#F8F7F4] text-[#18181B]">
      <header className="sticky top-0 z-20 border-b border-[#E6E4DF] bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-[#0F766E] font-mono text-[13px] font-bold text-white">
              GH
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="truncate text-[18px] font-semibold tracking-tight text-[#18181B]">
                  {title}
                </h1>
                <span className="rounded border border-[#0F766E]/25 bg-[#F0FDFA] px-2 py-0.5 text-[11.5px] font-semibold text-[#0F766E]">
                  {roleLabel}
                </span>
              </div>
              <p className="mt-0.5 truncate text-[12.5px] text-[#6B6A65]">{subtitle}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {staffName ? (
              <div className="hidden text-right sm:block">
                <p className="text-[13px] font-medium text-[#18181B]">{staffName}</p>
                {user?.email ? (
                  <p className="font-mono text-[11.5px] text-[#6B6A65]">{user.email}</p>
                ) : null}
              </div>
            ) : null}

            {onRefresh ? (
              <Button
                type="button"
                variant="secondary"
                disabled={refreshing}
                onClick={onRefresh}
              >
                {refreshing ? "Refreshing..." : "Refresh"}
              </Button>
            ) : null}

            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                clearStaffAuth();
                router.replace(`/admin/login?designation=${encodeURIComponent(role)}`);
                router.refresh();
              }}
            >
              Sign Out
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl space-y-5 px-4 py-5 sm:px-6 sm:py-6">
        {children}
      </main>
    </div>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { clearStaffAuth } from "@/lib/auth-tokens";
import {
  ArrowRightIcon,
  BedIcon,
  BellIcon,
  BikeRideIcon,
  CalendarIcon,
  ClockBadgeIcon,
  CloseIcon,
  DeskIcon,
  EventsIcon,
  FileCheckIcon,
  GridCalendarIcon,
  MenuIcon,
  ReceiptIcon,
  SettingsIcon,
  SparkleCleanIcon,
  UsersIcon,
  UtensilsIcon,
} from "@/components/icons";
import { formatTicketLocation } from "@/lib/dining-tables";
import { guestActions, useGuestPortalStore } from "@/lib/guest-store";
import { hotelActions, useHotelStore } from "@/lib/hotel-store";
import { formatShortDate } from "@/lib/hotel-utils";
import type { UserRole } from "@/lib/types";
import { NAV_ITEMS, type NavItem } from "./nav-config";

const ALL_ROLES: UserRole[] = [
  "Owner",
  "GM",
  "Front Desk Officer",
  "Night Auditor",
  "F&B Cashier",
  "Captain/Waiter",
  "Storekeeper",
  "Housekeeping Supervisor",
  "Accountant",
];

function NavIcon({ iconKey }: { iconKey: NavItem["iconKey"] }) {
  const cls = "h-4 w-4 shrink-0";
  switch (iconKey) {
    case "desk":
      return <DeskIcon className={cls} />;
    case "tape":
      return <GridCalendarIcon className={cls} />;
    case "calendar":
      return <CalendarIcon className={cls} />;
    case "bed":
      return <BedIcon className={cls} />;
    case "users":
      return <UsersIcon className={cls} />;
    case "pos":
      return <UtensilsIcon className={cls} />;
    case "events":
      return <EventsIcon className={cls} />;
    case "bike":
      return <BikeRideIcon className={cls} />;
    case "clean":
      return <SparkleCleanIcon className={cls} />;
    case "receipt":
      return <ReceiptIcon className={cls} />;
    case "compliance":
      return <FileCheckIcon className={cls} />;
    case "hr":
      return <ClockBadgeIcon className={cls} />;
    case "settings":
      return <SettingsIcon className={cls} />;
  }
}

function isRouteActive(pathname: string, href: string): boolean {
  if (href === "/admin") return pathname === "/admin";
  return pathname === href || pathname.startsWith(`${href}/`);
}

function NavList({
  pathname,
  badges,
  onNavigate,
}: {
  pathname: string;
  badges: Record<string, number>;
  onNavigate?: () => void;
}) {
  const sections = Array.from(new Set(NAV_ITEMS.map((i) => i.section)));

  return (
    <nav aria-label="Main navigation" className="flex flex-col gap-3 px-3 py-4">
      {sections.map((section) => {
        const items = NAV_ITEMS.filter((i) => i.section === section);
        return (
          <div key={section}>
            <p className="px-2.5 pb-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#6B6A65]">
              {section}
            </p>
            <div className="flex flex-col gap-0.5">
              {items.map((item) => {
                const active = isRouteActive(pathname, item.href);
                const count = badges[item.href] ?? 0;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={onNavigate}
                    aria-current={active ? "page" : undefined}
                    className={`flex items-center justify-between gap-2 rounded-r-lg border-l-2 px-3 py-2.5 text-[14px] transition-colors ${
                      active
                        ? "border-[#0F766E] bg-[#F0FDFA] font-semibold text-[#0F766E]"
                        : "border-transparent font-medium text-[#18181B]/80 hover:bg-[#F8F7F4] hover:text-[#18181B]"
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      <span className={active ? "text-[#0F766E]" : "text-[#6B6A65]"}>
                        <NavIcon iconKey={item.iconKey} />
                      </span>
                      <span className="truncate">{item.label}</span>
                    </span>
                    {count > 0 ? (
                      <span
                        className={`shrink-0 font-mono text-[12.5px] font-semibold leading-none tabular-nums ${
                          active ? "text-[#0F766E]" : "text-[#6B6A65]"
                        }`}
                      >
                        {count}
                      </span>
                    ) : null}
                  </Link>
                );
              })}
            </div>
          </div>
        );
      })}
    </nav>
  );
}

export function ShellNavigation() {
  const pathname = usePathname() || "/";
  const router = useRouter();
  const state = useHotelStore();
  const guestPortal = useGuestPortalStore();
  const {
    settings,
    today,
    rooms,
    bookings,
    housekeeping,
    maintenanceTickets,
    kitchenTickets,
    banquetEvents,
    properties,
    offlineQueue,
  } = state;
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);
  const bellRef = useRef<HTMLDivElement | null>(null);

  const activeItem =
    NAV_ITEMS.find((item) => isRouteActive(pathname, item.href)) ?? NAV_ITEMS[0];
  const activeProperty =
    properties.find((p) => p.id === settings.activePropertyId) ?? properties[0];

  const occupiedCount = rooms.filter((r) => r.status === "Occupied").length;
  const occupancyPct = rooms.length > 0 ? Math.round((occupiedCount / rooms.length) * 100) : 0;

  const pendingArrivals = bookings.filter(
    (b) => b.checkInDate === today && b.bookingStatus === "Confirmed",
  ).length;
  const guestFoodPending = kitchenTickets.filter(
    (k) =>
      k.source === "In-Room QR" &&
      (k.status === "Pending" || k.status === "Preparing" || k.status === "Ready"),
  );
  const unreadGuestChatCount = guestPortal.unreadGuestChatCount ?? 0;
  const latestGuestChat = [...guestPortal.chatMessages]
    .reverse()
    .find((m) => m.sender === "guest");
  const pendingRoomRequestsCount = guestPortal.roomRequests.filter(
    (r) => r.status === "Pending",
  ).length;
  const pendingFacilityCount = guestPortal.facilityBookings.filter(
    (f) => f.status === "Pending" || f.status === "Requested",
  ).length;
  const dutyFeedbackCount = guestPortal.feedbackEntries.filter(
    (f) => f.dutyManagerAlerted,
  ).length;
  const unreadFeedbackCount = guestPortal.feedbackEntries.filter(
    (f) => !f.dutyManagerAlerted && !f.resolved,
  ).length;
  const pendingExtensionCount = guestPortal.extensionRequests.filter(
    (e) => e.status === "Pending Approval",
  ).length;
  const pendingPaymentCount = (guestPortal.paymentSubmissions ?? []).filter(
    (p) => p.status === "Pending Verification",
  ).length;
  const pendingExpressCheckoutCount = (guestPortal.expressCheckouts ?? []).filter(
    (e) => !e.acknowledged,
  ).length;
  const pendingCheckInCount = Object.values(guestPortal.checkIns).filter(
    (c) => Boolean(c.submittedAt) && c.reviewed === false,
  ).length;
  const pendingAmenityCount = guestPortal.amenityRequests.filter(
    (a) => a.status !== "Completed",
  ).length;
  const pendingLaundryCount = guestPortal.laundryRequests.filter(
    (l) => l.status !== "Returned",
  ).length;
  const pendingServiceCount = pendingAmenityCount + pendingLaundryCount;
  const openGuestRepairCount = maintenanceTickets.filter(
    (m) => m.status !== "Resolved" && m.issue.startsWith("Guest Report:"),
  ).length;
  const openConciergeCount = guestPortal.conciergeRequests.filter(
    (c) => c.status !== "Completed",
  ).length;
  const pendingTravelCount = guestPortal.travelInquiries.filter(
    (t) => t.status === "Requested",
  ).length;
  const openConciergeAndTravelCount = openConciergeCount + pendingTravelCount;
  const openLostFoundCount = guestPortal.lostFoundClaims.filter(
    (l) => l.status === "Logged",
  ).length;
  const pendingExternalEventsCount = (guestPortal.externalEventRequests ?? []).filter(
    (r) => r.status === "Pending",
  ).length;
  const pendingRentalCount = (guestPortal.rentalRequests ?? []).filter(
    (r) => r.status === "Pending",
  ).length;
  const dndRooms = Object.entries(guestPortal.dndByRoom)
    .filter(([, on]) => on)
    .map(([roomNumber]) => roomNumber);

  const pendingHk = housekeeping.filter(
    (t) => t.condition !== "Clean" && t.condition !== "Inspected",
  ).length;

  const alertTotal =
    unreadGuestChatCount +
    guestFoodPending.length +
    pendingRoomRequestsCount +
    pendingFacilityCount +
    pendingExtensionCount +
    pendingPaymentCount +
    pendingExpressCheckoutCount +
    pendingCheckInCount +
    pendingServiceCount +
    openGuestRepairCount +
    openConciergeAndTravelCount +
    openLostFoundCount +
    pendingExternalEventsCount +
    pendingRentalCount +
    dutyFeedbackCount +
    unreadFeedbackCount +
    pendingArrivals +
    pendingHk;
  const openGuestPortalCount =
    unreadGuestChatCount +
    pendingRoomRequestsCount +
    pendingFacilityCount +
    dutyFeedbackCount +
    unreadFeedbackCount +
    pendingExtensionCount +
    pendingPaymentCount +
    pendingExpressCheckoutCount +
    pendingCheckInCount +
    openConciergeAndTravelCount +
    pendingServiceCount +
    openGuestRepairCount +
    openLostFoundCount +
    pendingExternalEventsCount +
    pendingRentalCount;

  const todayEventBookingsCount =
    guestPortal.facilityBookings.filter(
      (f) =>
        f.date === today &&
        f.status !== "Rejected" &&
        f.facilityType !== "Restaurant Table" &&
        f.facilityType !== "Spa Treatment" &&
        f.facilityType !== "Gym Slot",
    ).length +
    banquetEvents.filter((e) => e.eventDate === today && e.status !== "Cancelled").length;

  const navBadges: Record<string, number> = {
    "/admin/bookings": pendingArrivals + pendingRoomRequestsCount + pendingCheckInCount,
    "/admin/guests": dutyFeedbackCount + unreadFeedbackCount,
    "/admin/pos": guestFoodPending.length + pendingFacilityCount,
    "/admin/events": todayEventBookingsCount + pendingExternalEventsCount,
    "/admin/rentals": pendingRentalCount + pendingTravelCount,
    "/admin/housekeeping": pendingServiceCount + openGuestRepairCount + openLostFoundCount,
    "/admin/billing": pendingExtensionCount + pendingPaymentCount,
  };

  useEffect(() => {
    if (!bellOpen) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setBellOpen(false);
    }
    function onDocClick(e: MouseEvent) {
      if (bellRef.current && !bellRef.current.contains(e.target as Node)) {
        setBellOpen(false);
      }
    }
    window.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onDocClick);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onDocClick);
    };
  }, [bellOpen]);

  useEffect(() => {
    if (!drawerOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setDrawerOpen(false);
    }
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [drawerOpen]);

  function openGuestPortalContext() {
    const firstStay = bookings.find(
      (b) => b.bookingStatus === "Checked-In" || b.bookingStatus === "Confirmed",
    );
    if (!guestPortal.activeBookingId && firstStay) {
      guestActions.setActiveBookingId(firstStay.id);
    }
  }

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="no-print fixed inset-y-0 left-0 z-30 hidden w-[248px] flex-col border-r border-[#E6E4DF] bg-white lg:flex">
        <div className="border-b border-[#E6E4DF] px-4 py-4">
          <div className="min-w-0">
            <p className="truncate text-[15px] font-semibold leading-snug text-[#18181B]">
              {settings.hotelName}
            </p>
            <p className="mt-0.5 truncate text-[13px] text-[#6B6A65]">
              {activeProperty?.location ?? "Sarlahi, Terai, Nepal"}
            </p>
          </div>

          <div className="mt-3">
            <label htmlFor="sidebar-property-select" className="sr-only">
              Active property branch
            </label>
            <select
              id="sidebar-property-select"
              name="activeProperty"
              value={settings.activePropertyId}
              onChange={(e) => hotelActions.switchProperty(e.target.value)}
              className="select-chevron w-full rounded-md border border-[#D5D2CA] bg-white py-1.5 pl-2.5 pr-8 text-[13.5px] font-medium text-[#18181B] transition-colors focus:border-[#0F766E] focus:outline-none"
            >
              {properties.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          <NavList pathname={pathname} badges={navBadges} />
        </div>

        <div className="space-y-3 border-t border-[#E6E4DF] p-4">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[13px]">
              <span className="font-medium text-[#6B6A65]">Rooms Occupied</span>
              <span className="font-mono font-semibold tabular-nums text-[#18181B]">
                {occupiedCount}/{rooms.length} ({occupancyPct}%)
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-sm bg-[#E6E4DF]">
              <div
                className="h-full bg-[#0F766E] transition-all"
                style={{ width: `${occupancyPct}%` }}
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="sidebar-role-select"
              className="block text-[12.5px] font-medium text-[#6B6A65]"
            >
              Staff Role
            </label>
            <select
              id="sidebar-role-select"
              name="activeRole"
              value={settings.activeRole}
              onChange={(e) => hotelActions.setActiveRole(e.target.value as UserRole)}
              className="select-chevron mt-1 w-full rounded-md border border-[#D5D2CA] bg-white py-1.5 pl-2.5 pr-8 text-[13.5px] font-medium text-[#18181B] focus:border-[#0F766E] focus:outline-none"
            >
              {ALL_ROLES.map((role) => (
                <option key={role} value={role}>
                  {role}
                </option>
              ))}
            </select>
          </div>

          <Link
            href="/guest"
            onClick={openGuestPortalContext}
            className="group flex items-center justify-between rounded-md border border-[#E6E4DF] bg-white px-3 py-2 text-[14px] font-medium text-[#18181B] transition-colors hover:border-[#D5D2CA] hover:bg-[#F8F7F4]"
          >
            <span>Guest Stay Portal</span>
            <span className="flex items-center gap-1.5">
              {openGuestPortalCount > 0 ? (
                <span className="font-mono text-[13px] font-semibold tabular-nums text-[#0F766E]">
                  {openGuestPortalCount}
                </span>
              ) : null}
              <ArrowRightIcon className="h-4 w-4 text-[#6B6A65] transition-transform group-hover:translate-x-0.5 group-hover:text-[#18181B]" />
            </span>
          </Link>

          <button
            type="button"
            onClick={() => {
              clearStaffAuth();
              router.replace("/admin/login");
              router.refresh();
            }}
            className="w-full rounded-md border border-[#E6E4DF] bg-white px-3 py-2 text-left text-[14px] font-medium text-[#B91C1C] transition-colors hover:border-[#FECACA] hover:bg-[#FEF2F2]"
          >
            Sign Out
          </button>
        </div>
      </aside>

      {/* Top Operational Utility Bar */}
      <header className="no-print sticky top-0 z-20 border-b border-[#E6E4DF] bg-white lg:pl-[248px]">
        <div className="mx-auto flex h-13 max-w-[1320px] items-center justify-between gap-2 px-3 sm:gap-3 sm:px-6 lg:px-7">
          <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-2.5">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open navigation menu"
              className="inline-flex h-8.5 w-8.5 shrink-0 items-center justify-center rounded-md border border-[#E6E4DF] bg-white text-[#18181B] hover:bg-[#F8F7F4] lg:hidden"
            >
              <MenuIcon className="h-4 w-4 text-[#6B6A65]" />
            </button>

            <div className="flex min-w-0 items-center gap-2 text-[14.5px]">
              <span className="truncate font-semibold text-[#18181B]">
                {activeItem.shortLabel}
              </span>
              <span className="hidden text-[#D5D2CA] sm:inline">/</span>
              <span className="hidden shrink-0 font-mono text-[13.5px] tabular-nums text-[#6B6A65] sm:inline">
                {formatShortDate(today, settings.calendarMode)}
              </span>
            </div>

            {settings.offlineMode ? (
              <button
                type="button"
                onClick={() => hotelActions.toggleOfflineMode()}
                aria-label={`Offline Queue (${offlineQueue.length}). Switch back to online ledger`}
                className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border border-[#E6E4DF] bg-white px-2.5 py-1 font-mono text-[13px] font-medium text-[#18181B]"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-[#D97706]" aria-hidden="true" />
                Offline ({offlineQueue.length})
              </button>
            ) : null}
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <div
              className="inline-flex rounded-md border border-[#E6E4DF] bg-[#F8F7F4] p-0.5 font-mono text-[13px] font-medium"
              role="group"
              aria-label="Calendar mode"
            >
              {(["AD", "BS"] as const).map((mode) => {
                const active = settings.calendarMode === mode;
                return (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => {
                      if (settings.calendarMode !== mode) {
                        hotelActions.toggleCalendarMode();
                      }
                    }}
                    className={`rounded-sm px-2.5 py-0.5 transition-colors ${
                      active
                        ? "bg-white text-[#18181B]"
                        : "text-[#6B6A65] hover:text-[#18181B]"
                    }`}
                  >
                    {mode}
                  </button>
                );
              })}
            </div>

            <div ref={bellRef} className="relative">
              <button
                type="button"
                onClick={() => setBellOpen((prev) => !prev)}
                aria-expanded={bellOpen}
                aria-label={`Notifications (${alertTotal})`}
                className="inline-flex h-8.5 items-center gap-1.5 rounded-md border border-[#E6E4DF] bg-white px-3 text-[#6B6A65] transition-colors hover:bg-[#F8F7F4] hover:text-[#18181B]"
              >
                <BellIcon className="h-4 w-4" />
                {alertTotal > 0 ? (
                  <span className="font-mono text-[13px] font-semibold tabular-nums text-[#0F766E]">
                    {alertTotal}
                  </span>
                ) : null}
              </button>

              {bellOpen ? (
                <div
                  role="dialog"
                  aria-label="Admin notifications"
                  className="fixed inset-x-3 top-14 z-50 rounded-md border border-[#E6E4DF] bg-white p-4 sm:absolute sm:inset-x-auto sm:right-0 sm:top-10 sm:w-80 sm:max-w-[90vw]"
                >
                  <div className="flex items-center justify-between border-b border-[#E6E4DF] pb-2">
                    <span className="text-[14.5px] font-semibold text-[#18181B]">
                      Notifications{" "}
                      <span className="font-mono font-normal text-[#6B6A65]">({alertTotal})</span>
                    </span>
                    {unreadGuestChatCount > 0 ? (
                      <button
                        type="button"
                        onClick={() => guestActions.markChatRead()}
                        className="text-[13px] font-medium text-[#0F766E] hover:underline"
                      >
                        Mark read
                      </button>
                    ) : null}
                  </div>

                  <div className="mt-1 max-h-80 divide-y divide-[#E6E4DF] overflow-y-auto text-[14px]">
                    {alertTotal === 0 && dndRooms.length === 0 ? (
                      <p className="py-4 text-center text-[#6B6A65]">No new notifications.</p>
                    ) : (
                      <>
                        {unreadGuestChatCount > 0 ? (
                          <Link
                            href="/admin"
                            onClick={() => setBellOpen(false)}
                            className="block py-2 hover:text-[#0F766E]"
                          >
                            <p className="font-medium text-[#18181B]">
                              Guest Chat{" "}
                              <span className="font-mono text-[#0F766E]">
                                ({unreadGuestChatCount})
                              </span>
                            </p>
                            {latestGuestChat ? (
                              <p className="mt-0.5 truncate text-[12px] text-[#6B6A65]">
                                {latestGuestChat.senderName}: {latestGuestChat.text}
                              </p>
                            ) : null}
                          </Link>
                        ) : null}

                        {guestFoodPending.length > 0 ? (
                          <Link
                            href="/admin/pos?tab=kds"
                            onClick={() => setBellOpen(false)}
                            className="block py-2 hover:text-[#0F766E]"
                          >
                            <p className="font-medium text-[#18181B]">
                              Room Food Orders{" "}
                              <span className="font-mono text-[#D97706]">
                                ({guestFoodPending.length})
                              </span>
                            </p>
                            <p className="mt-0.5 truncate font-mono text-[12px] text-[#6B6A65]">
                              {guestFoodPending
                                .slice(0, 2)
                                .map((o) => `${formatTicketLocation(o).primary} (${o.status})`)
                                .join(", ")}
                            </p>
                          </Link>
                        ) : null}

                        {pendingRoomRequestsCount > 0 ? (
                          <Link
                            href="/admin/bookings"
                            onClick={() => setBellOpen(false)}
                            className="block py-2 hover:text-[#0F766E]"
                          >
                            <p className="font-medium text-[#18181B]">
                              Room Requests{" "}
                              <span className="font-mono text-[#0F766E]">
                                ({pendingRoomRequestsCount})
                              </span>
                            </p>
                            <p className="mt-0.5 text-[12px] text-[#6B6A65]">
                              Review on Bookings
                            </p>
                          </Link>
                        ) : null}

                        {pendingFacilityCount > 0 ? (
                          <Link
                            href="/admin/pos?tab=banquets"
                            onClick={() => setBellOpen(false)}
                            className="block py-2 hover:text-[#0F766E]"
                          >
                            <p className="font-medium text-[#18181B]">
                              Facility Bookings{" "}
                              <span className="font-mono text-[#0F766E]">
                                ({pendingFacilityCount})
                              </span>
                            </p>
                            <p className="mt-0.5 text-[12px] text-[#6B6A65]">
                              Tables, spa, and gym requests
                            </p>
                          </Link>
                        ) : null}

                        {pendingExtensionCount > 0 ? (
                          <Link
                            href="/admin/billing"
                            onClick={() => setBellOpen(false)}
                            className="block py-2 hover:text-[#0F766E]"
                          >
                            <p className="font-medium text-[#18181B]">
                              Late Check-Out &amp; Extensions{" "}
                              <span className="font-mono text-[#D97706]">
                                ({pendingExtensionCount})
                              </span>
                            </p>
                            <p className="mt-0.5 text-[12px] text-[#6B6A65]">
                              Approve extra nights or late checkout
                            </p>
                          </Link>
                        ) : null}

                        {pendingPaymentCount > 0 ? (
                          <Link
                            href="/admin/billing"
                            onClick={() => setBellOpen(false)}
                            className="block py-2 hover:text-[#0F766E]"
                          >
                            <p className="font-medium text-[#18181B]">
                              Guest Payments to Verify{" "}
                              <span className="font-mono text-[#0F766E]">
                                ({pendingPaymentCount})
                              </span>
                            </p>
                            <p className="mt-0.5 text-[12px] text-[#6B6A65]">
                              Online payments &amp; QR receipt proofs
                            </p>
                          </Link>
                        ) : null}

                        {pendingExpressCheckoutCount > 0 ? (
                          <Link
                            href="/admin"
                            onClick={() => setBellOpen(false)}
                            className="block py-2 hover:text-[#0F766E]"
                          >
                            <p className="font-medium text-[#18181B]">
                              Quick Check-Outs{" "}
                              <span className="font-mono text-[#0F766E]">
                                ({pendingExpressCheckoutCount})
                              </span>
                            </p>
                            <p className="mt-0.5 text-[12px] text-[#6B6A65]">
                              Guest checked out / bag pickup notices
                            </p>
                          </Link>
                        ) : null}

                        {pendingCheckInCount > 0 ? (
                          <Link
                            href="/admin/bookings"
                            onClick={() => setBellOpen(false)}
                            className="block py-2 hover:text-[#0F766E]"
                          >
                            <p className="font-medium text-[#18181B]">
                              Online Check-In / ID{" "}
                              <span className="font-mono text-[#0F766E]">
                                ({pendingCheckInCount})
                              </span>
                            </p>
                            <p className="mt-0.5 text-[12px] text-[#6B6A65]">
                              Check guest ID, extra guests &amp; arrival time
                            </p>
                          </Link>
                        ) : null}

                        {pendingServiceCount > 0 ? (
                          <Link
                            href="/admin/housekeeping?tab=turnover"
                            onClick={() => setBellOpen(false)}
                            className="block py-2 hover:text-[#0F766E]"
                          >
                            <p className="font-medium text-[#18181B]">
                              Room Supplies &amp; Laundry{" "}
                              <span className="font-mono text-[#0F766E]">
                                ({pendingServiceCount})
                              </span>
                            </p>
                            <p className="mt-0.5 text-[12px] text-[#6B6A65]">
                              Supplies, room cleaning &amp; laundry
                            </p>
                          </Link>
                        ) : null}

                        {openGuestRepairCount > 0 ? (
                          <Link
                            href="/admin/housekeeping?tab=engineering"
                            onClick={() => setBellOpen(false)}
                            className="block py-2 hover:text-[#0F766E]"
                          >
                            <p className="font-medium text-[#DC2626]">
                              Guest Room Repairs ({openGuestRepairCount})
                            </p>
                            <p className="mt-0.5 text-[12px] text-[#6B6A65]">
                              Problems reported by guests
                            </p>
                          </Link>
                        ) : null}

                        {pendingRentalCount > 0 ? (
                          <Link
                            href="/admin/rentals?tab=rentals"
                            onClick={() => setBellOpen(false)}
                            className="block py-2 hover:text-[#0F766E]"
                          >
                            <p className="font-medium text-[#18181B]">
                              Vehicle Rentals{" "}
                              <span className="font-mono text-[#0F766E]">
                                ({pendingRentalCount})
                              </span>
                            </p>
                            <p className="mt-0.5 text-[12px] text-[#6B6A65]">
                              Bike, car, scooter &amp; bicycle requests
                            </p>
                          </Link>
                        ) : null}

                        {pendingTravelCount > 0 ? (
                          <Link
                            href="/admin/rentals?tab=rides"
                            onClick={() => setBellOpen(false)}
                            className="block py-2 hover:text-[#0F766E]"
                          >
                            <p className="font-medium text-[#18181B]">
                              Ride &amp; Guide Requests{" "}
                              <span className="font-mono text-[#0F766E]">
                                ({pendingTravelCount})
                              </span>
                            </p>
                            <p className="mt-0.5 text-[12px] text-[#6B6A65]">
                              Local rides &amp; tour guide bookings
                            </p>
                          </Link>
                        ) : null}

                        {openConciergeCount > 0 ? (
                          <Link
                            href="/admin"
                            onClick={() => setBellOpen(false)}
                            className="block py-2 hover:text-[#0F766E]"
                          >
                            <p className="font-medium text-[#18181B]">
                              Help Desk Requests{" "}
                              <span className="font-mono text-[#0F766E]">
                                ({openConciergeCount})
                              </span>
                            </p>
                            <p className="mt-0.5 text-[12px] text-[#6B6A65]">
                              Wake-up calls, bags &amp; transfers
                            </p>
                          </Link>
                        ) : null}

                        {pendingExternalEventsCount > 0 ? (
                          <Link
                            href="/admin/events?tab=requests"
                            onClick={() => setBellOpen(false)}
                            className="block py-2 hover:text-[#0F766E]"
                          >
                            <p className="font-medium text-[#18181B]">
                              External Event Requests{" "}
                              <span className="font-mono text-[#0F766E]">
                                ({pendingExternalEventsCount})
                              </span>
                            </p>
                            <p className="mt-0.5 text-[12px] text-[#6B6A65]">
                              Concerts, puja &amp; local games
                            </p>
                          </Link>
                        ) : null}

                        {openLostFoundCount > 0 ? (
                          <Link
                            href="/admin/housekeeping?tab=lostfound"
                            onClick={() => setBellOpen(false)}
                            className="block py-2 hover:text-[#0F766E]"
                          >
                            <p className="font-medium text-[#18181B]">
                              Lost &amp; Found{" "}
                              <span className="font-mono text-[#D97706]">
                                ({openLostFoundCount})
                              </span>
                            </p>
                            <p className="mt-0.5 text-[12px] text-[#6B6A65]">
                              Lost item reports from guests
                            </p>
                          </Link>
                        ) : null}

                        {dutyFeedbackCount > 0 ? (
                          <Link
                            href="/admin/guests?tab=feedback"
                            onClick={() => setBellOpen(false)}
                            className="block py-2 hover:text-[#0F766E]"
                          >
                            <p className="font-medium text-[#DC2626]">
                              Low Ratings ({dutyFeedbackCount})
                            </p>
                            <p className="mt-0.5 text-[12px] text-[#6B6A65]">
                              Follow-up required
                            </p>
                          </Link>
                        ) : null}

                        {unreadFeedbackCount > 0 ? (
                          <Link
                            href="/admin/guests?tab=feedback"
                            onClick={() => setBellOpen(false)}
                            className="block py-2 hover:text-[#0F766E]"
                          >
                            <p className="font-medium text-[#18181B]">
                              New Guest Feedback{" "}
                              <span className="font-mono text-[#0F766E]">
                                ({unreadFeedbackCount})
                              </span>
                            </p>
                            <p className="mt-0.5 text-[12px] text-[#6B6A65]">
                              Review stay ratings &amp; notes
                            </p>
                          </Link>
                        ) : null}

                        {dndRooms.length > 0 ? (
                          <Link
                            href="/admin/housekeeping"
                            onClick={() => setBellOpen(false)}
                            className="flex items-center justify-between py-2 hover:text-[#0F766E]"
                          >
                            <span className="text-[#18181B]">Do Not Disturb active</span>
                            <span className="font-mono font-medium tabular-nums text-[#DC2626]">
                              Rm {dndRooms.join(", ")}
                            </span>
                          </Link>
                        ) : null}

                        {pendingArrivals > 0 ? (
                          <Link
                            href="/admin/bookings"
                            onClick={() => setBellOpen(false)}
                            className="flex items-center justify-between py-2 hover:text-[#0F766E]"
                          >
                            <span className="text-[#18181B]">Arrivals due today</span>
                            <span className="font-mono font-medium tabular-nums text-[#6B6A65]">
                              {pendingArrivals}
                            </span>
                          </Link>
                        ) : null}

                        {pendingHk > 0 ? (
                          <Link
                            href="/admin/housekeeping"
                            onClick={() => setBellOpen(false)}
                            className="flex items-center justify-between py-2 hover:text-[#0F766E]"
                          >
                            <span className="text-[#18181B]">Rooms needing cleaning</span>
                            <span className="font-mono font-medium tabular-nums text-[#6B6A65]">
                              {pendingHk}
                            </span>
                          </Link>
                        ) : null}
                      </>
                    )}
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </header>

      {/* Mobile Navigation Drawer */}
      {drawerOpen ? (
        <div
          className="no-print fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
        >
          <div
            className="fixed inset-0 bg-[#18181B]/40"
            onClick={() => setDrawerOpen(false)}
            aria-hidden="true"
          />
          <div className="relative z-10 flex h-full w-64 max-w-[85vw] flex-col border-r border-[#E6E4DF] bg-white">
            <div className="flex items-center justify-between gap-2 border-b border-[#E6E4DF] px-4 py-4">
              <div className="min-w-0">
                <p className="truncate text-[15px] font-semibold text-[#18181B]">
                  {settings.hotelName}
                </p>
                <p className="text-[13px] text-[#6B6A65]">{settings.activeRole}</p>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close navigation menu"
                className="rounded-md border border-[#E6E4DF] bg-white p-1.5 text-[#6B6A65] hover:text-[#18181B]"
              >
                <CloseIcon className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">
              <NavList
                pathname={pathname}
                badges={navBadges}
                onNavigate={() => setDrawerOpen(false)}
              />
            </div>
            <div className="space-y-2.5 border-t border-[#E6E4DF] p-4">
              <select
                id="mobile-property-select"
                aria-label="Switch property branch"
                value={settings.activePropertyId}
                onChange={(e) => hotelActions.switchProperty(e.target.value)}
                className="select-chevron w-full rounded-md border border-[#D5D2CA] bg-white py-1.5 pl-2.5 pr-8 text-[13.5px] font-medium text-[#18181B]"
              >
                {properties.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
              <select
                id="mobile-role-select"
                aria-label="Switch active role"
                value={settings.activeRole}
                onChange={(e) => hotelActions.setActiveRole(e.target.value as UserRole)}
                className="select-chevron w-full rounded-md border border-[#D5D2CA] bg-white py-1.5 pl-2.5 pr-8 text-[13.5px] font-medium text-[#18181B]"
              >
                {ALL_ROLES.map((role) => (
                  <option key={role} value={role}>
                    Role: {role}
                  </option>
                ))}
              </select>
              <Link
                href="/guest"
                onClick={() => {
                  openGuestPortalContext();
                  setDrawerOpen(false);
                }}
                className="flex items-center justify-between rounded-md border border-[#E6E4DF] bg-white px-3 py-2 text-[14px] font-medium text-[#18181B] hover:border-[#D5D2CA] hover:bg-[#F8F7F4]"
              >
                <span>Guest Stay Portal</span>
                {openGuestPortalCount > 0 ? (
                  <span className="font-mono text-[13px] font-semibold tabular-nums text-[#0F766E]">
                    {openGuestPortalCount}
                  </span>
                ) : null}
              </Link>
              <button
                type="button"
                onClick={() => {
                  setDrawerOpen(false);
                  clearStaffAuth();
                  router.replace("/admin/login");
                  router.refresh();
                }}
                className="w-full rounded-md border border-[#E6E4DF] bg-white px-3 py-2 text-left text-[14px] font-medium text-[#B91C1C] hover:border-[#FECACA] hover:bg-[#FEF2F2]"
              >
                Sign Out
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}

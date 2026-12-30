"use client";

import { useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { BookingDrawer } from "@/components/bookings/booking-drawer";
import { BookingRequestDetailPanel } from "@/components/bookings/booking-request-reviewer";
import {
  ArrowRightIcon,
} from "@/components/icons";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
import {
  compactActionButtonClass,
  compactDangerActionClass,
  compactPrimaryActionClass,
  controlBaseClass,
  NoticeBanner,
  primaryButtonClass,
  SearchInput,
  secondaryButtonClass,
} from "@/components/ui/form-field";
import { PageHeader } from "@/components/ui/page-header";
import { SlideOver } from "@/components/ui/slide-over";
import { StatusBadge } from "@/components/ui/status-badge";
import { formatTicketLocation } from "@/lib/dining-tables";
import { guestActions, useGuestPortalStore } from "@/lib/guest-store";
import { hotelActions, useHotelStore } from "@/lib/hotel-store";
import {
  calculateInvoiceTotals,
  addDaysISO,
  formatCompactDate,
  formatMoneyFromNpr,
  sortRoomsByNumber,
} from "@/lib/hotel-utils";
import type {
  GuestCheckInDetails,
  GuestExpressCheckoutNotice,
  GuestExtensionRequest,
  GuestExternalEventRequest,
  GuestFacilityBooking,
  GuestPaymentSubmission,
  GuestRentalRequest,
  GuestRoomRequest,
  GuestTravelInquiry,
} from "@/lib/guest-types";
import type { Booking, RoomStatus } from "@/lib/types";

type MovementFilter = "all" | "arrivals" | "departures" | "in-house";

type DashboardQueueSelection =
  | { kind: "facility"; item: GuestFacilityBooking }
  | { kind: "extension"; item: GuestExtensionRequest }
  | { kind: "payment"; item: GuestPaymentSubmission }
  | { kind: "checkout"; item: GuestExpressCheckoutNotice }
  | { kind: "checkin"; item: GuestCheckInDetails }
  | { kind: "external"; item: GuestExternalEventRequest }
  | { kind: "rental"; item: GuestRentalRequest }
  | { kind: "travel"; item: GuestTravelInquiry };

interface MovementRow {
  booking: Booking;
  movementKind: "Arrival" | "Departure" | "In-House";
  roomStatus: RoomStatus;
}

export function FrontDeskView() {
  const {
    today,
    rooms,
    bookings,
    invoices,
    kitchenTickets,
    maintenanceTickets,
    nightAudit,
    settings,
  } = useHotelStore();

  const guestPortal = useGuestPortalStore();
  const [movementFilter, setMovementFilter] = useState<MovementFilter>("all");
  const [query, setQuery] = useState("");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingBooking, setEditingBooking] = useState<Booking | null>(null);
  const [selectedRoomRequest, setSelectedRoomRequest] = useState<GuestRoomRequest | null>(null);
  const [selectedQueueItem, setSelectedQueueItem] = useState<DashboardQueueSelection | null>(null);
  const [notice, setNotice] = useState("");
  const [quickReply, setQuickReply] = useState("");

  const roomByNumber = useMemo(
    () => new Map(rooms.map((r) => [r.roomNumber, r])),
    [rooms],
  );

  const floorsGrouped = useMemo(() => {
    const sorted = sortRoomsByNumber(rooms);
    const map = new Map<number, typeof rooms>();
    for (const r of sorted) {
      const list = map.get(r.floor) ?? [];
      list.push(r);
      map.set(r.floor, list);
    }
    return Array.from(map.entries()).sort((a, b) => a[0] - b[0]);
  }, [rooms]);

  const metrics = useMemo(() => {
    const totalRooms = rooms.length;
    const occupiedRooms = rooms.filter((r) => r.status === "Occupied").length;
    const walkInReady = rooms.filter(
      (r) => r.status === "Vacant Clean" || r.status === "Inspected",
    ).length;
    const occupancyRate = totalRooms > 0 ? Math.round((occupiedRooms / totalRooms) * 100) : 0;

    const arrivals = bookings.filter(
      (b) => b.checkInDate === today && b.bookingStatus !== "Cancelled",
    );

    const departures = bookings.filter(
      (b) =>
        b.checkOutDate === today &&
        (b.bookingStatus === "Checked-In" || b.bookingStatus === "Checked-Out"),
    );

    return {
      totalRooms,
      occupiedRooms,
      walkInReady,
      occupancyRate,
      arrivalsCount: arrivals.length,
      departuresCount: departures.length,
    };
  }, [bookings, rooms, today]);

  const redFlagAlerts = useMemo(() => {
    const alerts: Array<{
      id: string;
      severity: "critical" | "warning" | "info";
      label: string;
      detail: string;
      href: string;
    }> = [];

    const pastCheckout = bookings.filter(
      (b) => b.bookingStatus === "Checked-In" && b.checkOutDate < today,
    );
    const unpaidOverdue = invoices.filter((inv) => {
      const t = calculateInvoiceTotals(
        inv,
        settings.vatRate,
        settings.luxuryTaxRate,
        settings.luxuryTaxEnabled,
      );
      return t.balanceDueNpr > 50000;
    });
    if (pastCheckout.length > 0 || unpaidOverdue.length > 0) {
      alerts.push({
        id: "overstay",
        severity: "critical",
        label: "Overdue Check-Outs & Balances",
        detail: `${pastCheckout.length} overdue · ${unpaidOverdue.length} high balances`,
        href: "/admin/billing",
      });
    }

    const dutyAlerts = guestPortal.feedbackEntries.filter((f) => f.dutyManagerAlerted);
    if (dutyAlerts.length > 0) {
      alerts.push({
        id: "guest-pulse",
        severity: "critical",
        label: "Guest Complaint Alert",
        detail: `${dutyAlerts.length} low rating${dutyAlerts.length > 1 ? "s" : ""} reported`,
        href: "/admin/guests?tab=feedback",
      });
    }

    if (nightAudit.status === "Open") {
      alerts.push({
        id: "daily-close",
        severity: "info",
        label: "End-of-Day Not Closed",
        detail: `Status: ${nightAudit.status}`,
        href: "/admin/billing?tab=nightaudit",
      });
    }

    return alerts.slice(0, 3);
  }, [
    bookings,
    guestPortal.feedbackEntries,
    invoices,
    nightAudit.status,
    settings.luxuryTaxEnabled,
    settings.luxuryTaxRate,
    settings.vatRate,
    today,
  ]);

  const movementCounts = useMemo(() => {
    let all = 0;
    let arrivals = 0;
    let departures = 0;
    let inHouse = 0;
    for (const b of bookings) {
      if (b.bookingStatus === "Cancelled") continue;
      const isArr = b.checkInDate === today;
      const isDep =
        b.checkOutDate === today &&
        (b.bookingStatus === "Checked-In" || b.bookingStatus === "Checked-Out");
      const isIn = b.bookingStatus === "Checked-In";
      if (!isArr && !isDep && !isIn) continue;
      all += 1;
      if (isArr) arrivals += 1;
      if (isDep) departures += 1;
      if (isIn) inHouse += 1;
    }
    return { all, arrivals, departures, inHouse };
  }, [bookings, today]);

  const movementRows = useMemo<MovementRow[]>(() => {
    const rows: MovementRow[] = [];
    for (const b of bookings) {
      if (b.bookingStatus === "Cancelled") continue;
      let movementKind: MovementRow["movementKind"] | null = null;
      if (b.checkInDate === today) movementKind = "Arrival";
      else if (
        b.checkOutDate === today &&
        (b.bookingStatus === "Checked-In" || b.bookingStatus === "Checked-Out")
      )
        movementKind = "Departure";
      else if (b.checkOutDate === today && b.bookingStatus === "Confirmed")
        movementKind = "Not checked in" as MovementRow["movementKind"];
      else if (b.bookingStatus === "Checked-In") movementKind = "In-House";
      if (!movementKind) continue;

      if (movementFilter === "arrivals" && movementKind !== "Arrival") continue;
      if (movementFilter === "departures" && movementKind !== "Departure") continue;
      if (movementFilter === "in-house" && b.bookingStatus !== "Checked-In") continue;

      const q = query.trim().toLowerCase();
      if (
        q &&
        !b.guestName.toLowerCase().includes(q) &&
        !b.id.toLowerCase().includes(q) &&
        !b.roomNumber.toLowerCase().includes(q)
      ) {
        continue;
      }

      rows.push({
        booking: b,
        movementKind,
        roomStatus: roomByNumber.get(b.roomNumber)?.status ?? "Vacant Clean",
      });
    }
    return rows;
  }, [bookings, movementFilter, query, roomByNumber, today]);

  const weeklyArrivals = useMemo(
    () => Array.from({ length: 7 }, (_, index) => {
      const date = addDaysISO(today, index - 6);
      const count = bookings.filter((booking) => booking.checkInDate === date && booking.bookingStatus !== "Cancelled").length;
      return { date, count, label: new Date(`${date}T12:00:00`).toLocaleDateString("en-US", { weekday: "short" }) };
    }),
    [bookings, today],
  );

  const recentActivity = useMemo(
    () => [...bookings]
      .filter((booking) => booking.bookingStatus !== "Cancelled")
      .sort((a, b) => b.checkInDate.localeCompare(a.checkInDate))
      .slice(0, 4),
    [bookings],
  );

  const pendingRoomRequests = useMemo(
    () => guestPortal.roomRequests.filter((r) => r.status === "Pending"),
    [guestPortal.roomRequests],
  );
  const pendingFacilities = useMemo(
    () =>
      guestPortal.facilityBookings.filter(
        (f) => f.status === "Pending" || f.status === "Requested",
      ),
    [guestPortal.facilityBookings],
  );
  const pendingExtensions = useMemo(
    () => guestPortal.extensionRequests.filter((e) => e.status === "Pending Approval"),
    [guestPortal.extensionRequests],
  );
  const pendingPayments = useMemo(
    () =>
      (guestPortal.paymentSubmissions ?? []).filter(
        (p) => p.status === "Pending Verification",
      ),
    [guestPortal.paymentSubmissions],
  );
  const pendingExpressCheckouts = useMemo(
    () => (guestPortal.expressCheckouts ?? []).filter((e) => !e.acknowledged),
    [guestPortal.expressCheckouts],
  );
  const pendingCheckIns = useMemo(
    () =>
      Object.values(guestPortal.checkIns).filter(
        (c) => Boolean(c.submittedAt) && c.reviewed === false,
      ),
    [guestPortal.checkIns],
  );
  const openAmenities = useMemo(
    () => guestPortal.amenityRequests.filter((a) => a.status !== "Completed"),
    [guestPortal.amenityRequests],
  );
  const openLaundry = useMemo(
    () => guestPortal.laundryRequests.filter((l) => l.status !== "Returned"),
    [guestPortal.laundryRequests],
  );
  const openGuestRepairs = useMemo(
    () =>
      maintenanceTickets.filter(
        (m) => m.status !== "Resolved" && m.issue.startsWith("Guest Report:"),
      ),
    [maintenanceTickets],
  );
  const openConcierge = useMemo(
    () => guestPortal.conciergeRequests.filter((c) => c.status !== "Completed"),
    [guestPortal.conciergeRequests],
  );
  const pendingTravel = useMemo(
    () => guestPortal.travelInquiries.filter((t) => t.status === "Requested"),
    [guestPortal.travelInquiries],
  );
  const openLostFound = useMemo(
    () => guestPortal.lostFoundClaims.filter((l) => l.status === "Logged"),
    [guestPortal.lostFoundClaims],
  );
  const pendingExternalEvents = useMemo(
    () =>
      (guestPortal.externalEventRequests ?? []).filter(
        (r) => r.status === "Pending",
      ),
    [guestPortal.externalEventRequests],
  );
  const pendingRentals = useMemo(
    () =>
      (guestPortal.rentalRequests ?? []).filter((r) => r.status === "Pending"),
    [guestPortal.rentalRequests],
  );
  const totalReviewQueueCount =
    pendingRoomRequests.length +
    pendingFacilities.length +
    pendingExtensions.length +
    pendingPayments.length +
    pendingExpressCheckouts.length +
    pendingCheckIns.length +
    pendingExternalEvents.length +
    pendingRentals.length +
    pendingTravel.length;
  const hasServiceQueueItems =
    openGuestRepairs.length > 0 ||
    openAmenities.length > 0 ||
    openLaundry.length > 0 ||
    openConcierge.length > 0 ||
    openLostFound.length > 0;

  const unreadChatCount = guestPortal.unreadGuestChatCount ?? 0;
  const guestMessages = useMemo(
    () => guestPortal.chatMessages.filter((m) => m.sender === "guest").slice(-2).reverse(),
    [guestPortal.chatMessages],
  );

  const guestFoodOrders = useMemo(
    () =>
      kitchenTickets.filter(
        (k) =>
          k.source === "In-Room QR" &&
          (k.status === "Pending" || k.status === "Preparing" || k.status === "Ready"),
      ),
    [kitchenTickets],
  );

  function handleQuickChatReply(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!quickReply.trim()) return;
    guestActions.sendAdminChatReply(quickReply, `${settings.activeRole} Desk`);
    setQuickReply("");
  }

  const movementColumns: DataTableColumn<MovementRow>[] = useMemo(
    () => [
      {
        key: "guest",
        header: "Guest",
        sortValue: (row) => row.booking.guestName,
        render: (row) => (
          <div className="min-w-[165px]">
            <p className="text-[15px] font-semibold text-[#18181B]">{row.booking.guestName}</p>
            <p className="mt-0.5 whitespace-nowrap text-[13px] text-[#6B6A65]">
              <span>{row.movementKind}</span> ·{" "}
              <span className="font-mono tabular-nums">
                {formatCompactDate(row.booking.checkInDate, settings.calendarMode)}–
                {formatCompactDate(row.booking.checkOutDate, settings.calendarMode)}
              </span>
            </p>
          </div>
        ),
      },
      {
        key: "room",
        header: "Room",
        sortValue: (row) => row.booking.roomNumber,
        render: (row) => (
          <div className="flex flex-col items-start gap-1 whitespace-nowrap">
            <span className="font-mono text-[14.5px] font-medium tabular-nums text-[#18181B]">
              Room {row.booking.roomNumber}
            </span>
            <StatusBadge label={row.roomStatus} />
          </div>
        ),
      },
      {
        key: "folio",
        header: "Stay & Bill",
        sortValue: (row) => row.booking.totalAmountNpr,
        render: (row) => (
          <div className="flex flex-col items-start gap-1 whitespace-nowrap">
            <StatusBadge label={row.booking.bookingStatus} />
            <span className="font-mono text-[13.5px] tabular-nums text-[#6B6A65]">
              {formatMoneyFromNpr(row.booking.totalAmountNpr, settings.currency, settings.nrbRates)}
            </span>
          </div>
        ),
      },
      {
        key: "actions",
        header: "Actions",
        align: "right",
        render: (row) => (
          <div className="flex items-center justify-end gap-2 whitespace-nowrap">
            {row.booking.bookingStatus === "Confirmed" ? (
              <button
                type="button"
                onClick={() => hotelActions.checkInBooking(row.booking.id)}
                className={compactPrimaryActionClass}
              >
                Check In
              </button>
            ) : null}
            {row.booking.bookingStatus === "Checked-In" ? (
              <button
                type="button"
                onClick={() => hotelActions.checkOutBooking(row.booking.id)}
                className={compactActionButtonClass}
              >
                Check Out
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => {
                setEditingBooking(row.booking);
                setDrawerOpen(true);
              }}
              className={compactActionButtonClass}
            >
              Details
            </button>
          </div>
        ),
      },
    ],
    [settings.calendarMode, settings.currency, settings.nrbRates],
  );

  return (
    <div className="grid grid-cols-1 gap-5">
      <PageHeader
        title="Front Desk Dashboard"
        actions={
          <Link href="/admin/calendar" className={secondaryButtonClass}>
            Room Calendar
          </Link>
        }
      />

      <NoticeBanner message={notice} onDismiss={() => setNotice("")} />

      <section
        aria-label="Daily hotel overview"
        className="grid grid-cols-1 overflow-hidden rounded-md border border-[#E6E4DF] bg-white sm:grid-cols-2 xl:grid-cols-4"
      >
        {[
          { label: "Pending Requests", value: String(totalReviewQueueCount), detail: "Need review", href: "/admin/bookings" },
          { label: "Rooms Ready", value: `${metrics.walkInReady} / ${metrics.totalRooms}`, detail: "Ready for guests", href: "/admin/rooms" },
          { label: "Occupied Rooms", value: String(metrics.occupiedRooms), detail: `${metrics.occupancyRate}% of rooms filled`, href: "/admin/rooms" },
          { label: "Payments Received", value: formatMoneyFromNpr(invoices.reduce((total, invoice) => total + invoice.paidAmountNpr, 0), settings.currency, settings.nrbRates), detail: "Total payments recorded", href: "/admin/billing" },
        ].map((item) => (
          <Link
            key={item.label}
            href={item.href}
            className="group block min-w-0 border-b border-[#E6E4DF] transition-colors hover:bg-[#F8F7F4] focus-visible:outline-offset-[-3px] last:border-b-0 sm:[&:nth-child(odd)]:border-r sm:[&:nth-last-child(-n+2)]:border-b-0 xl:border-b-0 xl:border-r xl:last:border-r-0"
          >
            <article className="h-full min-w-0 px-5 py-4">
              <p className="text-[13.5px] font-medium text-[#6B6A65]">{item.label}</p>
              <p className="mt-1.5 truncate font-mono text-[24px] font-semibold leading-tight tabular-nums text-[#18181B]">
                {item.value}
              </p>
              <p className="mt-1 truncate text-[13px] text-[#6B6A65]">{item.detail}</p>
            </article>
          </Link>
        ))}
      </section>

      <section className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <article className="min-w-0 rounded-md border border-[#E6E4DF] bg-white p-5 xl:col-span-7">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-[16.5px] font-semibold text-[#18181B]">Upcoming arrivals</h2>
            <span className="font-mono text-[13px] text-[#6B6A65]">Next 7 days</span>
          </div>
          <div className="mt-5 flex h-36 items-end justify-between gap-1.5 border-b border-[#E6E4DF] px-0.5 sm:gap-3 sm:px-1">
            {weeklyArrivals.map((day) => {
              const peak = Math.max(...weeklyArrivals.map((item) => item.count), 1);
              return (
                <div key={day.date} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-2">
                  <span className="font-mono text-[12.5px] font-medium tabular-nums text-[#6B6A65]">{day.count}</span>
                  <div
                    className={`w-full max-w-9 rounded-t-sm ${day.date === today ? "bg-[#0F766E]" : "bg-[#D5D2CA]"}`}
                    style={{ height: `${Math.max(10, (day.count / peak) * 78)}%` }}
                  />
                  <span className="max-w-full truncate pb-2 text-[12.5px] text-[#6B6A65]">{day.label}</span>
                </div>
              );
            })}
          </div>
        </article>

        <article className="min-w-0 rounded-md border border-[#E6E4DF] bg-white p-5 xl:col-span-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-[16.5px] font-semibold text-[#18181B]">Recent reservations</h2>
            <Link href="/admin/bookings" className="text-[14px] font-medium text-[#0F766E] hover:underline">
              View all →
            </Link>
          </div>
          <div className="mt-3 divide-y divide-[#E6E4DF]">
            {recentActivity.map((booking) => (
              <div key={booking.id} className="flex items-center justify-between gap-3 py-3 first:pt-1">
                <div className="min-w-0">
                  <p className="truncate text-[15px] font-medium text-[#18181B]">{booking.guestName}</p>
                  <p className="mt-0.5 truncate text-[13.5px] text-[#6B6A65]">
                    <span className="font-mono tabular-nums">Room {booking.roomNumber}</span> · {booking.roomType}
                  </p>
                </div>
                <StatusBadge label={booking.bookingStatus} />
              </div>
            ))}
          </div>
        </article>
      </section>

      {/* Asymmetric 8/4 Operational Workspace */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <div className="min-w-0 space-y-4 xl:col-span-8">
          {totalReviewQueueCount > 0 ? (
            <section className="rounded-md border border-[#E6E4DF] bg-white p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E6E4DF] pb-3">
                <div>
                  <h2 className="text-[16.5px] font-semibold text-[#18181B]">Guest requests</h2>
                  <p className="mt-0.5 text-[13.5px] text-[#6B6A65]">
                    Open a request to review the details.
                  </p>
                </div>
                <Link
                  href="/admin/bookings"
                  className="text-[14px] font-medium text-[#0F766E] hover:underline"
                >
                  View bookings →
                </Link>
              </div>

              <div className="divide-y divide-[#E6E4DF]">
                {pendingRoomRequests.map((req) => (
                  <div
                    key={req.id}
                    className="flex flex-wrap items-center justify-between gap-3 py-3.5 last:pb-0"
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedRoomRequest(req)}
                      className="group min-w-0 flex-1 rounded px-1.5 py-1 -mx-1.5 text-left transition-colors hover:bg-[#F8F7F4]"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[15px] font-semibold text-[#18181B] group-hover:text-[#0F766E]">
                          {req.guestName}
                        </span>
                        <span className="font-mono text-[13.5px] font-medium tabular-nums text-[#18181B]">
                          Room {req.requestedRoomNumber}
                        </span>
                        <span className="text-[13.5px] text-[#6B6A65]">
                          {req.requestType}
                        </span>
                      </div>
                      <p className="mt-1 text-[13.5px] text-[#6B6A65]">
                        {req.requestedRoomName || req.roomCategory ? `${req.requestedRoomName || req.roomCategory} · ` : ""}
                        {req.checkInDate && req.checkOutDate ? (
                          <span className="font-mono tabular-nums">
                            {formatCompactDate(req.checkInDate, settings.calendarMode)} –{" "}
                            {formatCompactDate(req.checkOutDate, settings.calendarMode)}
                          </span>
                        ) : null}
                        {req.phone ? ` · ${req.phone}` : ""}
                        {" · "}

                      </p>
                    </button>

                    <div className="flex shrink-0 items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedRoomRequest(req)}
                        className={compactActionButtonClass}
                      >
                        Details
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          guestActions.resolveRoomRequest(req.id, "Accepted", {
                            roomNumber: req.requestedRoomNumber,
                          });
                          setNotice(`Accepted ${req.guestName} for Room #${req.requestedRoomNumber}.`);
                        }}
                        className={compactPrimaryActionClass}
                      >
                        Accept
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          guestActions.resolveRoomRequest(req.id, "Rejected");
                          setNotice(`Rejected booking request ${req.id} for ${req.guestName}.`);
                        }}
                        className={compactDangerActionClass}
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                ))}

                {pendingFacilities.map((fac) => {
                  const linkedBooking = bookings.find((b) => b.id === fac.bookingId);
                  const guestDisplay =
                    fac.guestName || linkedBooking?.guestName || fac.bookingId || "Guest";
                  const roomDisplay = fac.roomNumber || linkedBooking?.roomNumber;
                  return (
                    <div
                      key={fac.id}
                      className="flex flex-wrap items-center justify-between gap-3 py-3.5 last:pb-0"
                    >
                      <button
                        type="button"
                        onClick={() => setSelectedQueueItem({ kind: "facility", item: fac })}
                        className="group min-w-0 flex-1 rounded px-1.5 py-1 -mx-1.5 text-left transition-colors hover:bg-[#F8F7F4]"
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[15px] font-semibold text-[#18181B] group-hover:text-[#0F766E]">
                            {fac.facilityType}: {fac.title}
                          </span>
                          {roomDisplay ? (
                            <span className="font-mono text-[13.5px] text-[#6B6A65]">
                              Room {roomDisplay}
                            </span>
                          ) : null}
                        </div>
                        <p className="mt-1 text-[13.5px] text-[#6B6A65]">
                          {guestDisplay} ·{" "}
                          <span className="font-mono tabular-nums">
                            {formatCompactDate(fac.date, settings.calendarMode)} at {fac.timeSlot}
                          </span>
                          {" · "}

                        </p>
                      </button>
                      <div className="flex shrink-0 items-center gap-2">
                        <button
                          type="button"
                          onClick={() => guestActions.resolveFacilityBooking(fac.id, "Accepted")}
                          className={compactPrimaryActionClass}
                        >
                          Accept
                        </button>
                        <button
                          type="button"
                          onClick={() => guestActions.resolveFacilityBooking(fac.id, "Rejected")}
                          className={compactDangerActionClass}
                        >
                          Reject
                        </button>
                      </div>
                    </div>
                  );
                })}

                {pendingExtensions.map((ext) => {
                  const stay = bookings.find((b) => b.id === ext.bookingId);
                  return (
                    <div
                      key={ext.id}
                      className="flex flex-wrap items-center justify-between gap-3 py-3.5 last:pb-0"
                    >
                      <button
                        type="button"
                        onClick={() => setSelectedQueueItem({ kind: "extension", item: ext })}
                        className="group min-w-0 flex-1 rounded px-1.5 py-1 -mx-1.5 text-left transition-colors hover:bg-[#F8F7F4]"
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[15px] font-semibold text-[#18181B] group-hover:text-[#0F766E]">
                            {ext.option}
                          </span>
                          {stay?.roomNumber ? (
                            <span className="font-mono text-[13.5px] text-[#6B6A65]">
                              Room {stay.roomNumber}
                            </span>
                          ) : null}
                        </div>
                        <p className="mt-1 text-[13.5px] text-[#6B6A65]">
                          {stay?.guestName ?? ext.bookingId} ·{" "}
                          <span className="font-mono tabular-nums">
                            Estimated{" "}
                            {formatMoneyFromNpr(
                              ext.estimatedCostNpr,
                              settings.currency,
                              settings.nrbRates,
                            )}
                          </span>
                          {" · "}

                        </p>
                      </button>
                      <div className="flex shrink-0 items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            guestActions.resolveExtensionRequest(
                              ext.id,
                              "Approved",
                              ext.bookingId,
                              ext.estimatedCostNpr,
                              ext.option,
                            )
                          }
                          className={compactPrimaryActionClass}
                        >
                          Approve &amp; Post
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            guestActions.resolveExtensionRequest(ext.id, "Declined")
                          }
                          className={compactDangerActionClass}
                        >
                          Decline
                        </button>
                      </div>
                    </div>
                  );
                })}

                {pendingPayments.map((pmt) => (
                  <div
                    key={pmt.id}
                    className="flex flex-wrap items-center justify-between gap-3 py-3.5 last:pb-0"
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedQueueItem({ kind: "payment", item: pmt })}
                      className="group min-w-0 flex-1 rounded px-1.5 py-1 -mx-1.5 text-left transition-colors hover:bg-[#F8F7F4]"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[15px] font-semibold text-[#18181B] group-hover:text-[#0F766E]">
                          Guest Payment · {pmt.paymentMethod}
                        </span>
                        <span className="font-mono text-[13.5px] text-[#6B6A65]">
                          Room {pmt.roomNumber}
                        </span>
                      </div>
                      <p className="mt-1 text-[13.5px] text-[#6B6A65]">
                        {pmt.guestName} ·{" "}
                        <span className="font-mono tabular-nums">
                          {formatMoneyFromNpr(pmt.amountNpr, settings.currency, settings.nrbRates)}
                          {pmt.tipNpr > 0 ? ` (+Rs. ${pmt.tipNpr} tip)` : ""}
                        </span>
                        {" · "}
                        <span className="font-medium text-[#0F766E]">Inspect receipt →</span>
                      </p>
                    </button>
                    <div className="flex shrink-0 items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedQueueItem({ kind: "payment", item: pmt })}
                        className={compactActionButtonClass}
                      >
                        Inspect
                      </button>
                      <button
                        type="button"
                        onClick={() => guestActions.verifyPaymentSubmission(pmt.id)}
                        className={compactPrimaryActionClass}
                      >
                        Verify
                      </button>
                    </div>
                  </div>
                ))}

                {pendingExpressCheckouts.map((exc) => (
                  <div
                    key={exc.id}
                    className="flex flex-wrap items-center justify-between gap-3 py-3.5 last:pb-0"
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedQueueItem({ kind: "checkout", item: exc })}
                      className="group min-w-0 flex-1 rounded px-1.5 py-1 -mx-1.5 text-left transition-colors hover:bg-[#F8F7F4]"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[15px] font-semibold text-[#18181B] group-hover:text-[#0F766E]">
                          Quick Check-Out Request
                        </span>
                        <span className="font-mono text-[13.5px] text-[#6B6A65]">
                          Room {exc.roomNumber}
                        </span>
                      </div>
                      <p className="mt-1 text-[13.5px] text-[#6B6A65]">
                        {exc.guestName} ·{" "}
                        {exc.needBellboy
                          ? "Bag pickup needed"
                          : "No bag help needed"}{" "}
                        · <span className="font-mono tabular-nums">{exc.submittedAt}</span>
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => guestActions.acknowledgeExpressCheckout(exc.id)}
                      className={compactPrimaryActionClass}
                    >
                      Acknowledge
                    </button>
                  </div>
                ))}

                {pendingCheckIns.map((chk) => {
                  const stay = bookings.find((b) => b.id === chk.bookingId);
                  return (
                    <div
                      key={chk.bookingId}
                      className="flex flex-wrap items-center justify-between gap-3 py-3.5 last:pb-0"
                    >
                      <button
                        type="button"
                        onClick={() => setSelectedQueueItem({ kind: "checkin", item: chk })}
                        className="group min-w-0 flex-1 rounded px-1.5 py-1 -mx-1.5 text-left transition-colors hover:bg-[#F8F7F4]"
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[15px] font-semibold text-[#18181B] group-hover:text-[#0F766E]">
                            Online Check-In &amp; ID Sent
                          </span>
                          {stay?.roomNumber ? (
                            <span className="font-mono text-[13.5px] text-[#6B6A65]">
                              Room {stay.roomNumber}
                            </span>
                          ) : null}
                        </div>
                        <p className="mt-1 text-[13.5px] text-[#6B6A65]">
                          {stay?.guestName ?? chk.bookingId} · Arrival Time{" "}
                          <span className="font-mono tabular-nums">{chk.etaTime}</span> ·{" "}
                          {chk.bedSetup} ({chk.companions.length} extra guest
                          {chk.companions.length === 1 ? "" : "s"})
                          {" · "}

                        </p>
                      </button>
                      <div className="flex shrink-0 items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setSelectedQueueItem({ kind: "checkin", item: chk })}
                          className={compactActionButtonClass}
                        >
                          Details
                        </button>
                        <button
                          type="button"
                          onClick={() => guestActions.markCheckInReviewed(chk.bookingId)}
                          className={compactPrimaryActionClass}
                        >
                          Verify ID
                        </button>
                      </div>
                    </div>
                  );
                })}

                {pendingExternalEvents.map((extEv) => (
                  <div
                    key={extEv.id}
                    className="flex flex-wrap items-center justify-between gap-3 py-3.5 last:pb-0"
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedQueueItem({ kind: "external", item: extEv })}
                      className="group min-w-0 flex-1 rounded px-1.5 py-1 -mx-1.5 text-left transition-colors hover:bg-[#F8F7F4]"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[15px] font-semibold text-[#18181B] group-hover:text-[#0F766E]">
                          External Event: {extEv.eventTitle}
                        </span>
                        {extEv.roomNumber ? (
                          <span className="font-mono text-[13.5px] text-[#6B6A65]">
                            Room {extEv.roomNumber}
                          </span>
                        ) : null}
                      </div>
                      <p className="mt-1 text-[13.5px] text-[#6B6A65]">
                        {extEv.guestName} · {extEv.requestType} ·{" "}
                        <span className="font-mono tabular-nums">
                          {formatCompactDate(extEv.eventDate, settings.calendarMode)} ·{" "}
                          {extEv.eventTime}
                        </span>
                        {" · "}

                      </p>
                    </button>
                    <div className="flex shrink-0 items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          guestActions.resolveExternalEventRequest(extEv.id, "Confirmed");
                          setNotice(
                            `Confirmed external event request for ${extEv.guestName}.`,
                          );
                        }}
                        className={compactPrimaryActionClass}
                      >
                        Confirm
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          guestActions.resolveExternalEventRequest(extEv.id, "Declined");
                          setNotice(
                            `Declined external event request for ${extEv.guestName}.`,
                          );
                        }}
                        className={compactDangerActionClass}
                      >
                        Decline
                      </button>
                    </div>
                  </div>
                ))}

                {pendingRentals.map((rnt) => (
                  <div
                    key={rnt.id}
                    className="flex flex-wrap items-center justify-between gap-3 py-3.5 last:pb-0"
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedQueueItem({ kind: "rental", item: rnt })}
                      className="group min-w-0 flex-1 rounded px-1.5 py-1 -mx-1.5 text-left transition-colors hover:bg-[#F8F7F4]"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[15px] font-semibold text-[#18181B] group-hover:text-[#0F766E]">
                          Rent {rnt.vehicleType} · {rnt.modelLabel}
                        </span>
                        {rnt.roomNumber ? (
                          <span className="font-mono text-[13.5px] text-[#6B6A65]">
                            Room {rnt.roomNumber}
                          </span>
                        ) : null}
                      </div>
                      <p className="mt-1 text-[13.5px] text-[#6B6A65]">
                        {rnt.guestName} ·{" "}
                        <span className="font-mono tabular-nums">
                          {formatCompactDate(rnt.pickupDate, settings.calendarMode)} at{" "}
                          {rnt.pickupTime}
                        </span>{" "}
                        · {rnt.durationLabel}
                      </p>
                    </button>
                    <div className="flex shrink-0 items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          guestActions.resolveRentalRequest(rnt.id, "Accepted");
                          setNotice(
                            `Accepted ${rnt.vehicleType} rental for ${rnt.guestName}.`,
                          );
                        }}
                        className={compactPrimaryActionClass}
                      >
                        Accept
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          guestActions.resolveRentalRequest(rnt.id, "Rejected");
                          setNotice(
                            `Declined ${rnt.vehicleType} rental for ${rnt.guestName}.`,
                          );
                        }}
                        className={compactDangerActionClass}
                      >
                        Decline
                      </button>
                    </div>
                  </div>
                ))}

                {pendingTravel.map((tr) => {
                  const stay = bookings.find((b) => b.id === tr.bookingId);
                  const guestDisplay = stay?.guestName ?? tr.bookingId;
                  return (
                    <div
                      key={tr.id}
                      className="flex flex-wrap items-center justify-between gap-3 py-3.5 last:pb-0"
                    >
                      <button
                        type="button"
                        onClick={() => setSelectedQueueItem({ kind: "travel", item: tr })}
                        className="group min-w-0 flex-1 rounded px-1.5 py-1 -mx-1.5 text-left transition-colors hover:bg-[#F8F7F4]"
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[15px] font-semibold text-[#18181B] group-hover:text-[#0F766E]">
                            {tr.service}
                          </span>
                          {stay?.roomNumber ? (
                            <span className="font-mono text-[13.5px] text-[#6B6A65]">
                              Room {stay.roomNumber}
                            </span>
                          ) : null}
                        </div>
                        <p className="mt-1 text-[13.5px] text-[#6B6A65]">
                          {guestDisplay} ·{" "}
                          <span className="font-mono tabular-nums">
                            {formatCompactDate(tr.travelDate, settings.calendarMode)} ·{" "}
                            {tr.pax} {tr.pax === 1 ? "guest" : "guests"}
                          </span>
                        </p>
                      </button>
                      <div className="flex shrink-0 items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            guestActions.updateTravelInquiryStatus(tr.id, "Confirmed");
                            setNotice(`Accepted ${tr.service} for ${guestDisplay}.`);
                          }}
                          className={compactPrimaryActionClass}
                        >
                          Accept
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            guestActions.updateTravelInquiryStatus(tr.id, "Declined");
                            setNotice(`Declined ${tr.service} for ${guestDisplay}.`);
                          }}
                          className={compactDangerActionClass}
                        >
                          Decline
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          ) : null}

          <section className="flex min-w-0 flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-0.5 rounded-md border border-[#E6E4DF] bg-[#F8F7F4] p-0.5">
                {(
                  [
                    { key: "all", label: "All Stays", count: movementCounts.all },
                    { key: "arrivals", label: "Arrivals Today", count: movementCounts.arrivals },
                    { key: "departures", label: "Departures Today", count: movementCounts.departures },
                    { key: "in-house", label: "Currently In-House", count: movementCounts.inHouse },
                  ] as const
                ).map((tab) => {
                  const active = movementFilter === tab.key;
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => setMovementFilter(tab.key)}
                      className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-[14px] font-medium transition-colors ${
                        active
                          ? "bg-white text-[#18181B]"
                          : "text-[#6B6A65] hover:text-[#18181B]"
                      }`}
                    >
                      <span>{tab.label}</span>
                      <span className="font-mono text-[13px] tabular-nums text-[#6B6A65]">
                        {tab.count}
                      </span>
                    </button>
                  );
                })}
              </div>

              <SearchInput
                id="frontdesk-movement-search"
                value={query}
                onChange={setQuery}
                placeholder="Search guest or room..."
                ariaLabel="Filter today's movement"
                className="w-full sm:w-64"
              />
            </div>

            <DataTable
              data={movementRows}
              columns={movementColumns}
              getRowKey={(row) => row.booking.id}
              emptyTitle="No stays matching filter"
              emptyDescription="Switch filter or create a booking."
            />
          </section>
        </div>

        {/* Clean 4-Col Right Rail */}
        <div className="min-w-0 space-y-4 xl:col-span-4">
          {guestFoodOrders.length > 0 || unreadChatCount > 0 ? (
            <section className="space-y-4 rounded-md border border-[#E6E4DF] bg-white p-5">
              {guestFoodOrders.length > 0 ? (
                <div>
                  <div className="flex items-center justify-between gap-2 border-b border-[#E6E4DF] pb-2.5">
                    <h2 className="text-[16.5px] font-semibold text-[#18181B]">
                      Room Food Orders{" "}
                      <span className="font-mono text-[14px] font-normal text-[#6B6A65]">({guestFoodOrders.length})</span>
                    </h2>
                    <Link
                      href="/admin/pos?tab=kds"
                      className="shrink-0 whitespace-nowrap text-[14px] font-medium text-[#0F766E] hover:underline"
                    >
                      Kitchen Display →
                    </Link>
                  </div>
                  <div className="divide-y divide-[#E6E4DF]">
                    {guestFoodOrders.map((ord) => {
                      const loc = formatTicketLocation(ord);
                      return (
                        <div
                          key={ord.id}
                          className="flex items-center justify-between gap-3 py-3 last:pb-0"
                        >
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-[14.5px] font-semibold text-[#18181B]">
                                {loc.primary}
                              </span>
                              {loc.roomLabel ? (
                                <span className="rounded border border-[#E6E4DF] bg-[#F8F7F4] px-1.5 py-0.5 font-mono text-[12px] font-medium text-[#52525B]">
                                  {loc.roomLabel}
                                </span>
                              ) : null}
                              <StatusBadge label={ord.status} />
                            </div>
                            <p className="mt-0.5 truncate text-[13.5px] text-[#6B6A65]">
                              {loc.guestLabel ? `${loc.guestLabel} · ` : ""}
                              {ord.items.map((i) => `${i.qty}x ${i.name}`).join(", ")}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              hotelActions.advanceTicketStatus(
                                ord.id,
                                ord.status === "Pending"
                                  ? "Preparing"
                                  : ord.status === "Preparing"
                                    ? "Ready"
                                    : "Served",
                              )
                            }
                            className={compactPrimaryActionClass}
                          >
                            {ord.status === "Pending"
                              ? "Prepare"
                              : ord.status === "Preparing"
                                ? "Ready"
                                : "Delivered"}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : null}

              {unreadChatCount > 0 ? (
                <div className={guestFoodOrders.length > 0 ? "border-t border-[#E6E4DF] pt-4" : ""}>
                  <div className="flex items-center justify-between gap-2 pb-2.5">
                    <h2 className="text-[16.5px] font-semibold text-[#18181B]">
                      Guest Messages{" "}
                      <span className="font-mono text-[14px] font-normal text-[#6B6A65]">({unreadChatCount})</span>
                    </h2>
                    <div className="flex shrink-0 items-center gap-3 whitespace-nowrap text-[13.5px]">
                      <button
                        type="button"
                        onClick={() => guestActions.markChatRead()}
                        className="font-medium text-[#6B6A65] hover:text-[#18181B]"
                      >
                        Dismiss
                      </button>
                    </div>
                  </div>
                  {guestMessages.slice(0, 1).map((msg) => (
                    <div key={msg.id} className="rounded border border-[#E6E4DF] bg-[#F8F7F4] p-3 text-[14px]">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-[#18181B]">{msg.senderName}</span>
                        <span className="font-mono text-[12.5px] tabular-nums text-[#6B6A65]">
                          {msg.time}
                        </span>
                      </div>
                      <p className="mt-1 text-[#6B6A65]">{msg.text}</p>
                    </div>
                  ))}
                  <form onSubmit={handleQuickChatReply} className="mt-2.5 flex min-w-0 gap-2">
                    <input
                      type="text"
                      value={quickReply}
                      onChange={(e) => setQuickReply(e.target.value)}
                      placeholder="Reply to guest..."
                      aria-label="Quick reply to guest"
                      className={`${controlBaseClass} min-w-0 flex-1`}
                    />
                    <button type="submit" className={`${primaryButtonClass} shrink-0`}>
                      Reply
                    </button>
                  </form>
                </div>
              ) : null}
            </section>
          ) : null}

          {/* Guest Room Services, Repairs, Concierge & Lost/Found */}
          {hasServiceQueueItems ? (
            <section className="rounded-md border border-[#E6E4DF] bg-white p-5">
              <div className="flex items-center justify-between gap-2 border-b border-[#E6E4DF] pb-2.5">
                <h2 className="text-[16.5px] font-semibold text-[#18181B]">
                  Room Services Queue
                </h2>
                <Link
                  href="/admin/housekeeping"
                  className="shrink-0 whitespace-nowrap text-[13.5px] font-medium text-[#0F766E] hover:underline"
                >
                  Housekeeping →
                </Link>
              </div>
              <div className="divide-y divide-[#E6E4DF]">
                {openGuestRepairs.map((mt) => (
                  <div
                    key={mt.id}
                    className="flex items-center justify-between gap-3 py-3 last:pb-0"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-[14.5px] font-medium text-[#18181B]">
                        <span className="font-mono text-[#B91C1C]">
                          Room {mt.roomNumber ?? "—"}
                        </span>{" "}
                        · {mt.equipment} Repair
                      </p>
                      <p className="truncate text-[13.5px] text-[#6B6A65]">{mt.issue}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        hotelActions.upsertMaintenanceTicket({ ...mt, status: "Resolved" })
                      }
                      className={compactPrimaryActionClass}
                    >
                      Resolve
                    </button>
                  </div>
                ))}

                {openAmenities.map((am) => (
                  <div
                    key={am.id}
                    className="flex items-center justify-between gap-3 py-3 last:pb-0"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-[14.5px] font-medium text-[#18181B]">
                        <span className="font-mono">Room {am.roomNumber}</span> · Room Supplies
                      </p>
                      <p className="truncate text-[13.5px] text-[#6B6A65]">
                        {am.itemsSummary} · {am.preferredSlot}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => guestActions.updateAmenityStatus(am.id, "Completed")}
                      className={compactPrimaryActionClass}
                    >
                      Done
                    </button>
                  </div>
                ))}

                {openLaundry.map((lnd) => (
                  <div
                    key={lnd.id}
                    className="flex items-center justify-between gap-3 py-3 last:pb-0"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-[14.5px] font-medium text-[#18181B]">
                        <span className="font-mono">Room {lnd.roomNumber}</span> · Laundry Pickup
                      </p>
                      <p className="truncate text-[13.5px] text-[#6B6A65]">
                        {lnd.speed} · {lnd.pickupTime}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => guestActions.updateLaundryStatus(lnd.id, "Returned")}
                      className={compactActionButtonClass}
                    >
                      Returned
                    </button>
                  </div>
                ))}

                {openConcierge.map((con) => (
                  <div
                    key={con.id}
                    className="flex items-center justify-between gap-3 py-3 last:pb-0"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-[14.5px] font-medium text-[#18181B]">
                        <span className="font-mono">Room {con.roomNumber}</span> · {con.kind}
                      </p>
                      <p className="truncate text-[13.5px] text-[#6B6A65]">
                        {con.scheduledFor} · {con.detail}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => guestActions.updateConciergeStatus(con.id, "Completed")}
                      className={compactActionButtonClass}
                    >
                      Complete
                    </button>
                  </div>
                ))}

                {openLostFound.map((lf) => (
                  <div
                    key={lf.id}
                    className="flex items-center justify-between gap-3 py-3 last:pb-0"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-[14.5px] font-medium text-[#18181B]">
                        Lost &amp; Found · {lf.itemDescription}
                      </p>
                      <p className="truncate text-[13.5px] text-[#6B6A65]">
                        {lf.lastSeenLocation} · {lf.deliveryPreference}
                      </p>
                    </div>
                    <Link
                      href="/admin/housekeeping?tab=lostfound"
                      className={compactActionButtonClass}
                    >
                      Review
                    </Link>
                  </div>
                ))}
              </div>
            </section>
          ) : null}

          {/* Floor-Grouped Room Board */}
          <section className="rounded-md border border-[#E6E4DF] bg-white p-5">
            <div className="flex items-center justify-between border-b border-[#E6E4DF] pb-2.5">
              <h2 className="text-[16.5px] font-semibold text-[#18181B]">Room Status Board</h2>
              <Link
                href="/admin/rooms"
                className="shrink-0 whitespace-nowrap text-[14px] font-medium text-[#0F766E] hover:underline"
              >
                Manage Rooms →
              </Link>
            </div>

            <div className="mt-3.5 space-y-3">
              {floorsGrouped.map(([floor, floorRooms]) => (
                <div key={floor} className="flex items-center gap-3">
                  <span className="w-12 shrink-0 font-mono text-[13px] font-medium text-[#6B6A65]">
                    Fl {floor}
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {floorRooms.map((r) => {
                      const dotCls =
                        r.status === "Occupied"
                          ? "bg-[#2563EB]"
                          : r.status === "Out of Order"
                            ? "bg-[#DC2626]"
                            : r.status === "Vacant Dirty"
                              ? "bg-[#D97706]"
                              : "bg-[#0F766E]";
                      const isDnd = Boolean(guestPortal.dndByRoom[r.roomNumber]);
                      return (
                        <Link
                          key={r.id}
                          href="/admin/rooms"
                          aria-label={`Room ${r.roomNumber} (${r.category}) — ${r.status}`}
                          className="inline-flex items-center gap-1.5 rounded border border-[#E6E4DF] bg-white px-3 py-1.5 font-mono text-[13.5px] font-medium tabular-nums text-[#18181B] transition-colors hover:border-[#D5D2CA] hover:bg-[#F8F7F4]"
                        >
                          <span className={`h-2 w-2 rounded-full ${dotCls}`} aria-hidden="true" />
                          <span>{r.roomNumber}</span>
                          {isDnd ? (
                            <span className="font-sans text-[11.5px] font-semibold text-[#DC2626]">
                              DND
                            </span>
                          ) : null}
                        </Link>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Important Alerts */}
          {redFlagAlerts.length > 0 ? (
            <section className="rounded-md border border-[#E6E4DF] bg-white p-5">
              <div className="flex items-center justify-between border-b border-[#E6E4DF] pb-2.5">
                <h2 className="text-[16.5px] font-semibold text-[#18181B]">
                  Important Alerts{" "}
                  <span className="font-mono text-[14px] font-normal text-[#6B6A65]">({redFlagAlerts.length})</span>
                </h2>
                <Link
                  href="/admin/settings?tab=audit"
                  className="shrink-0 whitespace-nowrap text-[14px] font-medium text-[#0F766E] hover:underline"
                >
                  Activity Log →
                </Link>
              </div>
              <div className="divide-y divide-[#E6E4DF]">
                {redFlagAlerts.map((alert) => {
                  const dotCls =
                    alert.severity === "critical"
                      ? "bg-[#DC2626]"
                      : alert.severity === "warning"
                        ? "bg-[#D97706]"
                        : "bg-[#A1A1AA]";
                  return (
                    <Link
                      key={alert.id}
                      href={alert.href}
                      className="group flex items-center justify-between gap-2.5 py-3 transition-colors last:pb-0 hover:text-[#0F766E]"
                    >
                      <div className="flex min-w-0 items-start gap-2.5">
                        <span
                          className={`mt-2 h-2 w-2 shrink-0 rounded-full ${dotCls}`}
                          aria-hidden="true"
                        />
                        <div className="min-w-0">
                          <p className="text-[14.5px] font-medium text-[#18181B] group-hover:text-[#0F766E]">
                            {alert.label}
                          </p>
                          <p className="text-[13px] text-[#6B6A65]">{alert.detail}</p>
                        </div>
                      </div>
                      <ArrowRightIcon className="h-4 w-4 shrink-0 text-[#6B6A65] transition-transform group-hover:translate-x-0.5 group-hover:text-[#0F766E]" />
                    </Link>
                  );
                })}
              </div>
            </section>
          ) : null}
        </div>
      </div>

      {/* Full Website Booking Request Detail Drawer (matching Booking page inspector) */}
      <SlideOver
        open={Boolean(selectedRoomRequest)}
        onClose={() => setSelectedRoomRequest(null)}
        title={selectedRoomRequest ? `Booking Request · ${selectedRoomRequest.id}` : "Booking Request"}
        subtitle={
          selectedRoomRequest
            ? `${selectedRoomRequest.guestName} · Room #${selectedRoomRequest.requestedRoomNumber}`
            : undefined
        }
        size="xl"
      >
        {selectedRoomRequest ? (
          <BookingRequestDetailPanel
            key={selectedRoomRequest.id}
            request={selectedRoomRequest}
            rooms={rooms}
            currency={settings.currency}
            nrbRates={settings.nrbRates}
            calendarMode={settings.calendarMode}
            onAccept={(req, assignedRoomNumber) => {
              guestActions.resolveRoomRequest(req.id, "Accepted", {
                roomNumber: assignedRoomNumber,
              });
              setNotice(
                `Accepted ${req.guestName} (${req.id}) for Room #${assignedRoomNumber} — moved to Check-In.`,
              );
            }}
            onReject={(req) => {
              guestActions.resolveRoomRequest(req.id, "Rejected");
              setNotice(`Rejected booking request ${req.id} for ${req.guestName}.`);
            }}
            onAfterAction={() => setSelectedRoomRequest(null)}
          />
        ) : null}
      </SlideOver>

      {/* Supporting Queue Item Details Drawer (Facilities, Extensions, Payments, Express Check-Out, Online Check-In) */}
      <SlideOver
        open={Boolean(selectedQueueItem)}
        onClose={() => setSelectedQueueItem(null)}
        title={
          selectedQueueItem?.kind === "facility"
            ? `${selectedQueueItem.item.facilityType} Request`
            : selectedQueueItem?.kind === "extension"
              ? "Stay Extension Request"
              : selectedQueueItem?.kind === "payment"
                ? `Payment Receipt Verification`
                : selectedQueueItem?.kind === "checkout"
                  ? "Quick Check-Out Request"
                  : selectedQueueItem?.kind === "checkin"
                    ? "Online Check-In & ID Details"
                    : selectedQueueItem?.kind === "external"
                      ? "External Event Request"
                      : "Request Details"
        }
        size="lg"
      >
        {selectedQueueItem?.kind === "facility" ? (() => {
          const fac = selectedQueueItem.item;
          const linked = bookings.find((b) => b.id === fac.bookingId);
          return (
            <div className="space-y-4 text-[14.5px]">
              <div className="grid grid-cols-2 gap-3 border-b border-[#E6E4DF] pb-4">
                <div>
                  <p className="text-[13px] text-[#6B6A65]">Guest</p>
                  <p className="mt-0.5 font-semibold text-[#18181B]">
                    {fac.guestName || linked?.guestName || fac.bookingId}
                  </p>
                </div>
                <div>
                  <p className="text-[13px] text-[#6B6A65]">Room Number</p>
                  <p className="mt-0.5 font-mono font-medium text-[#18181B]">
                    {fac.roomNumber || linked?.roomNumber || "Visitor"}
                  </p>
                </div>
                <div>
                  <p className="text-[13px] text-[#6B6A65]">Requested Spot / Service</p>
                  <p className="mt-0.5 font-medium text-[#18181B]">{fac.title}</p>
                </div>
                <div>
                  <p className="text-[13px] text-[#6B6A65]">Date &amp; Time</p>
                  <p className="mt-0.5 font-mono text-[#18181B]">
                    {formatCompactDate(fac.date, settings.calendarMode)} · {fac.timeSlot}
                  </p>
                </div>
                <div>
                  <p className="text-[13px] text-[#6B6A65]">Guests</p>
                  <p className="mt-0.5 font-mono text-[#18181B]">{fac.guests}</p>
                </div>
                <div>
                  <p className="text-[13px] text-[#6B6A65]">Estimated Fee</p>
                  <p className="mt-0.5 font-mono font-semibold text-[#18181B]">
                    {(fac.feeNpr ?? 0) > 0
                      ? formatMoneyFromNpr(fac.feeNpr ?? 0, settings.currency, settings.nrbRates)
                      : "Included / Free"}
                  </p>
                </div>
              </div>
              {fac.providerOrNote ? (
                <div className="rounded-md border border-[#E6E4DF] bg-[#F8F7F4] p-3">
                  <p className="text-[13px] font-medium text-[#6B6A65]">Notes / Preferences</p>
                  <p className="mt-1 text-[#18181B]">{fac.providerOrNote}</p>
                </div>
              ) : null}
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    guestActions.resolveFacilityBooking(fac.id, "Rejected");
                    setSelectedQueueItem(null);
                    setNotice(`Rejected ${fac.title} request.`);
                  }}
                  className="inline-flex items-center justify-center rounded-md border border-[#FECACA] bg-white px-4 py-2 text-[14px] font-medium text-[#B91C1C] hover:bg-[#FEF2F2]"
                >
                  Reject
                </button>
                <button
                  type="button"
                  onClick={() => {
                    guestActions.resolveFacilityBooking(fac.id, "Accepted");
                    setSelectedQueueItem(null);
                    setNotice(`Accepted ${fac.title} request.`);
                  }}
                  className={primaryButtonClass}
                >
                  Accept Booking
                </button>
              </div>
            </div>
          );
        })() : selectedQueueItem?.kind === "extension" ? (() => {
          const ext = selectedQueueItem.item;
          const stay = bookings.find((b) => b.id === ext.bookingId);
          return (
            <div className="space-y-4 text-[14.5px]">
              <div className="grid grid-cols-2 gap-3 border-b border-[#E6E4DF] pb-4">
                <div>
                  <p className="text-[13px] text-[#6B6A65]">Guest &amp; Stay</p>
                  <p className="mt-0.5 font-semibold text-[#18181B]">{stay?.guestName ?? ext.bookingId}</p>
                  <p className="font-mono text-[13px] text-[#6B6A65]">
                    Room {stay?.roomNumber ?? "—"} · {ext.bookingId}
                  </p>
                </div>
                <div>
                  <p className="text-[13px] text-[#6B6A65]">Requested Option</p>
                  <p className="mt-0.5 font-semibold text-[#18181B]">{ext.option}</p>
                </div>
                <div>
                  <p className="text-[13px] text-[#6B6A65]">Estimated Charge</p>
                  <p className="mt-0.5 font-mono font-semibold text-[#18181B]">
                    {formatMoneyFromNpr(ext.estimatedCostNpr, settings.currency, settings.nrbRates)}
                  </p>
                </div>
                <div>
                  <p className="text-[13px] text-[#6B6A65]">Current Check-Out</p>
                  <p className="mt-0.5 font-mono text-[#18181B]">
                    {stay ? formatCompactDate(stay.checkOutDate, settings.calendarMode) : "—"}
                  </p>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    guestActions.resolveExtensionRequest(ext.id, "Declined");
                    setSelectedQueueItem(null);
                  }}
                  className="inline-flex items-center justify-center rounded-md border border-[#FECACA] bg-white px-4 py-2 text-[14px] font-medium text-[#B91C1C] hover:bg-[#FEF2F2]"
                >
                  Decline
                </button>
                <button
                  type="button"
                  onClick={() => {
                    guestActions.resolveExtensionRequest(
                      ext.id,
                      "Approved",
                      ext.bookingId,
                      ext.estimatedCostNpr,
                      ext.option,
                    );
                    setSelectedQueueItem(null);
                  }}
                  className={primaryButtonClass}
                >
                  Approve &amp; Post Charge
                </button>
              </div>
            </div>
          );
        })() : selectedQueueItem?.kind === "payment" ? (() => {
          const pmt = selectedQueueItem.item;
          return (
            <div className="space-y-4 text-[14.5px]">
              <div className="grid grid-cols-2 gap-3 border-b border-[#E6E4DF] pb-4">
                <div>
                  <p className="text-[13px] text-[#6B6A65]">Guest &amp; Room</p>
                  <p className="mt-0.5 font-semibold text-[#18181B]">{pmt.guestName}</p>
                  <p className="font-mono text-[13px] text-[#6B6A65]">Room {pmt.roomNumber}</p>
                </div>
                <div>
                  <p className="text-[13px] text-[#6B6A65]">Method &amp; Submitted</p>
                  <p className="mt-0.5 font-medium text-[#18181B]">{pmt.paymentMethod}</p>
                  <p className="font-mono text-[13px] text-[#6B6A65]">{pmt.submittedAt}</p>
                </div>
                <div>
                  <p className="text-[13px] text-[#6B6A65]">Payment Amount</p>
                  <p className="mt-0.5 font-mono text-[16px] font-semibold text-[#18181B]">
                    {formatMoneyFromNpr(pmt.amountNpr, settings.currency, settings.nrbRates)}
                  </p>
                </div>
                <div>
                  <p className="text-[13px] text-[#6B6A65]">Staff Tip</p>
                  <p className="mt-0.5 font-mono text-[#18181B]">
                    {pmt.tipNpr > 0 ? formatMoneyFromNpr(pmt.tipNpr, settings.currency, settings.nrbRates) : "None"}
                  </p>
                </div>
              </div>
              {pmt.proofDataUrl ? (
                <div className="space-y-1.5">
                  <p className="text-[13px] font-medium text-[#6B6A65]">
                    Uploaded Proof ({pmt.proofFileName})
                  </p>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={pmt.proofDataUrl}
                    alt={`Payment receipt for ${pmt.guestName}`}
                    className="max-h-72 w-full rounded-md border border-[#E6E4DF] bg-[#F8F7F4] object-contain"
                  />
                </div>
              ) : null}
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    guestActions.verifyPaymentSubmission(pmt.id);
                    setSelectedQueueItem(null);
                  }}
                  className={primaryButtonClass}
                >
                  Verify &amp; Apply Payment
                </button>
              </div>
            </div>
          );
        })() : selectedQueueItem?.kind === "checkout" ? (() => {
          const exc = selectedQueueItem.item;
          return (
            <div className="space-y-4 text-[14.5px]">
              <div className="grid grid-cols-2 gap-3 border-b border-[#E6E4DF] pb-4">
                <div>
                  <p className="text-[13px] text-[#6B6A65]">Guest &amp; Room</p>
                  <p className="mt-0.5 font-semibold text-[#18181B]">{exc.guestName}</p>
                  <p className="font-mono text-[13px] text-[#6B6A65]">Room {exc.roomNumber}</p>
                </div>
                <div>
                  <p className="text-[13px] text-[#6B6A65]">Submitted</p>
                  <p className="mt-0.5 font-mono text-[#18181B]">{exc.submittedAt}</p>
                </div>
                <div className="col-span-2">
                  <p className="text-[13px] text-[#6B6A65]">Luggage Assistance</p>
                  <p className="mt-0.5 font-medium text-[#18181B]">
                    {exc.needBellboy
                      ? "Yes — Bellboy requested for luggage collection"
                      : "No luggage help needed"}
                  </p>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    guestActions.acknowledgeExpressCheckout(exc.id);
                    setSelectedQueueItem(null);
                  }}
                  className={primaryButtonClass}
                >
                  Acknowledge Check-Out
                </button>
              </div>
            </div>
          );
        })() : selectedQueueItem?.kind === "checkin" ? (() => {
          const chk = selectedQueueItem.item;
          const stay = bookings.find((b) => b.id === chk.bookingId);
          return (
            <div className="space-y-4 text-[14.5px]">
              <div className="grid grid-cols-2 gap-3 border-b border-[#E6E4DF] pb-4">
                <div>
                  <p className="text-[13px] text-[#6B6A65]">Guest &amp; Booking</p>
                  <p className="mt-0.5 font-semibold text-[#18181B]">{stay?.guestName ?? chk.bookingId}</p>
                  <p className="font-mono text-[13px] text-[#6B6A65]">
                    Room {stay?.roomNumber ?? "—"} · {chk.bookingId}
                  </p>
                </div>
                <div>
                  <p className="text-[13px] text-[#6B6A65]">Estimated Arrival Time</p>
                  <p className="mt-0.5 font-mono font-semibold text-[#18181B]">{chk.etaTime}</p>
                </div>
                <div>
                  <p className="text-[13px] text-[#6B6A65]">Bed Setup Preference</p>
                  <p className="mt-0.5 font-medium text-[#18181B]">
                    {chk.bedSetup} · {chk.pillowPref}
                  </p>
                </div>
                <div>
                  <p className="text-[13px] text-[#6B6A65]">Flight &amp; Occasion</p>
                  <p className="mt-0.5 font-medium text-[#18181B]">
                    {chk.flightNumber || "No flight info"} · {chk.specialOccasion}
                  </p>
                </div>
              </div>
              {chk.companions.length > 0 ? (
                <div className="space-y-2">
                  <p className="text-[14px] font-semibold text-[#18181B]">Companions</p>
                  <ul className="divide-y divide-[#E6E4DF] rounded-md border border-[#E6E4DF]">
                    {chk.companions.map((c, idx) => (
                      <li key={c.id || idx} className="flex items-center justify-between px-3 py-2">
                        <span className="font-medium text-[#18181B]">{c.fullName}</span>
                        <span className="font-mono text-[13px] text-[#6B6A65]">
                          {c.relation} · {c.nationality}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
              {chk.signatureDataUrl ? (
                <div className="space-y-1.5">
                  <p className="text-[13px] font-medium text-[#6B6A65]">Guest Signature</p>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={chk.signatureDataUrl}
                    alt={`Signature for ${stay?.guestName ?? chk.bookingId}`}
                    className="h-24 w-full rounded-md border border-[#E6E4DF] bg-[#F8F7F4] object-contain p-2"
                  />
                </div>
              ) : null}
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    guestActions.markCheckInReviewed(chk.bookingId);
                    setSelectedQueueItem(null);
                  }}
                  className={primaryButtonClass}
                >
                  Verify Online Check-In
                </button>
              </div>
            </div>
          );
        })() : selectedQueueItem?.kind === "external" ? (() => {
          const extEv = selectedQueueItem.item;
          return (
            <div className="space-y-4 text-[14.5px]">
              <div className="grid grid-cols-2 gap-3 border-b border-[#E6E4DF] pb-4">
                <div>
                  <p className="text-[13px] text-[#6B6A65]">Guest</p>
                  <p className="mt-0.5 font-semibold text-[#18181B]">
                    {extEv.guestName}
                  </p>
                  {extEv.roomNumber ? (
                    <p className="font-mono text-[13px] text-[#6B6A65]">
                      Room {extEv.roomNumber}
                    </p>
                  ) : null}
                </div>
                <div>
                  <p className="text-[13px] text-[#6B6A65]">Event</p>
                  <p className="mt-0.5 font-semibold text-[#18181B]">{extEv.eventTitle}</p>
                  <p className="text-[13px] text-[#6B6A65]">
                    {extEv.category} · {extEv.requestType}
                  </p>
                </div>
                <div>
                  <p className="text-[13px] text-[#6B6A65]">Venue</p>
                  <p className="mt-0.5 font-medium text-[#18181B]">{extEv.venue}</p>
                </div>
                <div>
                  <p className="text-[13px] text-[#6B6A65]">Date &amp; Time</p>
                  <p className="mt-0.5 font-mono text-[#18181B]">
                    {formatCompactDate(extEv.eventDate, settings.calendarMode)} ·{" "}
                    {extEv.eventTime}
                  </p>
                </div>
                <div>
                  <p className="text-[13px] text-[#6B6A65]">Guests</p>
                  <p className="mt-0.5 font-mono text-[#18181B]">{extEv.guests}</p>
                </div>
                {extEv.phone ? (
                  <div>
                    <p className="text-[13px] text-[#6B6A65]">Phone</p>
                    <p className="mt-0.5 font-mono text-[#18181B]">{extEv.phone}</p>
                  </div>
                ) : null}
              </div>
              {extEv.notes ? (
                <div className="rounded-md border border-[#E6E4DF] bg-[#F8F7F4] p-3">
                  <p className="text-[13px] font-medium text-[#6B6A65]">Guest Request Note</p>
                  <p className="mt-1 text-[#18181B]">{extEv.notes}</p>
                </div>
              ) : null}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                <Link
                  href="/admin/events?tab=requests"
                  className="text-[13.5px] font-medium text-[#0F766E] hover:underline"
                >
                  Manage in Events →
                </Link>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      guestActions.resolveExternalEventRequest(extEv.id, "Declined");
                      setSelectedQueueItem(null);
                      setNotice(`Declined external event request for ${extEv.guestName}.`);
                    }}
                    className="inline-flex items-center justify-center rounded-md border border-[#FECACA] bg-white px-4 py-2 text-[14px] font-medium text-[#B91C1C] hover:bg-[#FEF2F2]"
                  >
                    Decline
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      guestActions.resolveExternalEventRequest(extEv.id, "Confirmed");
                      setSelectedQueueItem(null);
                      setNotice(`Confirmed external event request for ${extEv.guestName}.`);
                    }}
                    className={primaryButtonClass}
                  >
                    Confirm &amp; Arrange
                  </button>
                </div>
              </div>
            </div>
          );
        })() : selectedQueueItem?.kind === "rental" ? (() => {
          const rnt = selectedQueueItem.item;
          return (
            <div className="space-y-4 text-[14.5px]">
              <div className="grid grid-cols-2 gap-3 border-b border-[#E6E4DF] pb-4">
                <div>
                  <p className="text-[13px] text-[#6B6A65]">Guest</p>
                  <p className="mt-0.5 font-semibold text-[#18181B]">{rnt.guestName}</p>
                  {rnt.roomNumber ? (
                    <p className="font-mono text-[13px] text-[#6B6A65]">
                      Room {rnt.roomNumber}
                    </p>
                  ) : null}
                </div>
                <div>
                  <p className="text-[13px] text-[#6B6A65]">Vehicle</p>
                  <p className="mt-0.5 font-semibold text-[#18181B]">
                    {rnt.vehicleType} · {rnt.modelLabel}
                  </p>
                  <p className="font-mono text-[13px] text-[#6B6A65]">
                    Qty {rnt.quantity} · {rnt.durationLabel}
                  </p>
                </div>
                <div>
                  <p className="text-[13px] text-[#6B6A65]">Pickup Date &amp; Time</p>
                  <p className="mt-0.5 font-mono text-[#18181B]">
                    {formatCompactDate(rnt.pickupDate, settings.calendarMode)} at{" "}
                    {rnt.pickupTime}
                  </p>
                </div>
                {rnt.phone ? (
                  <div>
                    <p className="text-[13px] text-[#6B6A65]">Phone</p>
                    <p className="mt-0.5 font-mono text-[#18181B]">{rnt.phone}</p>
                  </div>
                ) : null}
              </div>
              {rnt.notes ? (
                <div className="rounded-md border border-[#E6E4DF] bg-[#F8F7F4] p-3">
                  <p className="text-[13px] font-medium text-[#6B6A65]">Guest Note</p>
                  <p className="mt-1 text-[#18181B]">{rnt.notes}</p>
                </div>
              ) : null}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                <Link
                  href="/admin/rentals?tab=rentals"
                  className="text-[13.5px] font-medium text-[#0F766E] hover:underline"
                >
                  Manage in Rentals &amp; Rides →
                </Link>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      guestActions.resolveRentalRequest(rnt.id, "Rejected");
                      setSelectedQueueItem(null);
                      setNotice(`Declined ${rnt.vehicleType} rental for ${rnt.guestName}.`);
                    }}
                    className="inline-flex items-center justify-center rounded-md border border-[#FECACA] bg-white px-4 py-2 text-[14px] font-medium text-[#B91C1C] hover:bg-[#FEF2F2]"
                  >
                    Decline
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      guestActions.resolveRentalRequest(rnt.id, "Accepted");
                      setSelectedQueueItem(null);
                      setNotice(`Accepted ${rnt.vehicleType} rental for ${rnt.guestName}.`);
                    }}
                    className={primaryButtonClass}
                  >
                    Accept Rental
                  </button>
                </div>
              </div>
            </div>
          );
        })() : selectedQueueItem?.kind === "travel" ? (() => {
          const tr = selectedQueueItem.item;
          const stay = bookings.find((b) => b.id === tr.bookingId);
          return (
            <div className="space-y-4 text-[14.5px]">
              <div className="grid grid-cols-2 gap-3 border-b border-[#E6E4DF] pb-4">
                <div>
                  <p className="text-[13px] text-[#6B6A65]">Guest</p>
                  <p className="mt-0.5 font-semibold text-[#18181B]">
                    {stay?.guestName ?? tr.bookingId}
                  </p>
                  {stay?.roomNumber ? (
                    <p className="font-mono text-[13px] text-[#6B6A65]">
                      Room {stay.roomNumber}
                    </p>
                  ) : null}
                </div>
                <div>
                  <p className="text-[13px] text-[#6B6A65]">Service</p>
                  <p className="mt-0.5 font-semibold text-[#18181B]">{tr.service}</p>
                </div>
                <div>
                  <p className="text-[13px] text-[#6B6A65]">Date &amp; Guests</p>
                  <p className="mt-0.5 font-mono text-[#18181B]">
                    {formatCompactDate(tr.travelDate, settings.calendarMode)} · {tr.pax} pax
                  </p>
                </div>
                {stay?.phone ? (
                  <div>
                    <p className="text-[13px] text-[#6B6A65]">Phone</p>
                    <p className="mt-0.5 font-mono text-[#18181B]">{stay.phone}</p>
                  </div>
                ) : null}
              </div>
              {tr.notes ? (
                <div className="rounded-md border border-[#E6E4DF] bg-[#F8F7F4] p-3">
                  <p className="text-[13px] font-medium text-[#6B6A65]">Guest Details</p>
                  <p className="mt-1 text-[#18181B]">{tr.notes}</p>
                </div>
              ) : null}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                <Link
                  href="/admin/rentals?tab=rides"
                  className="text-[13.5px] font-medium text-[#0F766E] hover:underline"
                >
                  Manage in Rentals &amp; Rides →
                </Link>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      guestActions.updateTravelInquiryStatus(tr.id, "Declined");
                      setSelectedQueueItem(null);
                      setNotice(`Declined ${tr.service}.`);
                    }}
                    className="inline-flex items-center justify-center rounded-md border border-[#FECACA] bg-white px-4 py-2 text-[14px] font-medium text-[#B91C1C] hover:bg-[#FEF2F2]"
                  >
                    Decline
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      guestActions.updateTravelInquiryStatus(tr.id, "Confirmed");
                      setSelectedQueueItem(null);
                      setNotice(`Accepted ${tr.service}.`);
                    }}
                    className={primaryButtonClass}
                  >
                    Accept &amp; Confirm
                  </button>
                </div>
              </div>
            </div>
          );
        })() : null}
      </SlideOver>

      <BookingDrawer
        open={drawerOpen}
        booking={editingBooking}
        onClose={() => setDrawerOpen(false)}
      />
    </div>
  );
}

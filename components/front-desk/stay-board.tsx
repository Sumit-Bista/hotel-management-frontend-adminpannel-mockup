"use client";

import { useEffect, useMemo, useState } from "react";
import { PhoneIcon } from "@/components/icons";
import {
  compactActionButtonClass,
  compactPrimaryActionClass,
} from "@/components/ui/form-field";
import { StatusBadge, type StatusTone } from "@/components/ui/status-badge";
import { formatCompactDate } from "@/lib/hotel-utils";
import type { GuestPortalState } from "@/lib/guest-types";
import type {
  Booking,
  CalendarMode,
  KitchenTicket,
  MaintenanceTicket,
  Room,
} from "@/lib/types";

type StayBoardMobileLane = "in-house" | "arriving";

interface CardAlert {
  label: string;
  tone: StatusTone;
}

interface StayBoardProps {
  today: string;
  defaultCheckInTime?: string;
  calendarMode: CalendarMode;
  bookings: Booking[];
  rooms: Room[];
  kitchenTickets: KitchenTicket[];
  maintenanceTickets: MaintenanceTicket[];
  guestPortal: GuestPortalState;
  onCheckIn: (booking: Booking) => void;
  onSelectBooking: (booking: Booking) => void;
}

function compareRoomNumbers(a: string, b: string): number {
  return a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" });
}

export function StayBoard({
  today,
  defaultCheckInTime = "14:00",
  calendarMode,
  bookings,
  rooms,
  kitchenTickets,
  maintenanceTickets,
  guestPortal,
  onCheckIn,
  onSelectBooking,
}: StayBoardProps) {
  const [mobileLane, setMobileLane] = useState<StayBoardMobileLane>("in-house");
  const [nowHHMM, setNowHHMM] = useState<string | null>(null);

  useEffect(() => {
    const syncTime = () => {
      const now = new Date();
      setNowHHMM(
        `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`,
      );
    };
    syncTime();
    const timer = window.setInterval(syncTime, 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const roomByNumber = useMemo(
    () => new Map(rooms.map((r) => [r.roomNumber, r])),
    [rooms],
  );

  const roomsReadyCount = useMemo(
    () =>
      rooms.filter((r) => r.status === "Vacant Clean" || r.status === "Inspected").length,
    [rooms],
  );

  const inHouseGuests = useMemo(
    () =>
      bookings
        .filter(
          (b) =>
            b.bookingStatus === "Checked-In" ||
            (b.bookingStatus === "Checked-Out" && b.paymentStatus !== "Paid"),
        )
        .sort(
          (a, b) =>
            a.checkOutDate.localeCompare(b.checkOutDate) ||
            compareRoomNumbers(a.roomNumber, b.roomNumber),
        ),
    [bookings],
  );

  const arrivingToday = useMemo(
    () =>
      bookings
        .filter((b) => b.bookingStatus === "Confirmed" && b.checkInDate <= today)
        .sort(
          (a, b) =>
            a.checkInDate.localeCompare(b.checkInDate) ||
            compareRoomNumbers(a.roomNumber, b.roomNumber),
        ),
    [bookings, today],
  );

  const arrivingUpcoming = useMemo(
    () =>
      bookings
        .filter((b) => b.bookingStatus === "Confirmed" && b.checkInDate > today)
        .sort(
          (a, b) =>
            a.checkInDate.localeCompare(b.checkInDate) ||
            compareRoomNumbers(a.roomNumber, b.roomNumber),
        ),
    [bookings, today],
  );

  const totalArriving = arrivingToday.length + arrivingUpcoming.length;

  function getInHouseSignals(booking: Booking): CardAlert[] {
    const signals: CardAlert[] = [];

    if (booking.bookingStatus === "Checked-Out" && booking.paymentStatus !== "Paid") {
      signals.push({
        label: `Checked Out · ${booking.paymentStatus}`,
        tone: "red",
      });
    } else if (booking.paymentStatus === "Unpaid") {
      signals.push({ label: "Unpaid", tone: "red" });
    } else if (booking.paymentStatus === "Partial") {
      signals.push({ label: "Partial Paid", tone: "amber" });
    }

    if (booking.bookingStatus === "Checked-In") {
      if (booking.checkOutDate < today) {
        signals.push({ label: "Overdue Check-Out", tone: "red" });
      } else if (booking.checkOutDate === today) {
        signals.push({ label: "Checks Out Today", tone: "amber" });
      }
    }

    const hasExpressCheckout = (guestPortal.expressCheckouts ?? []).some(
      (e) => e.bookingId === booking.id && !e.acknowledged,
    );
    if (hasExpressCheckout) {
      signals.push({ label: "Express Check-Out", tone: "amber" });
    }

    if (guestPortal.dndByRoom[booking.roomNumber]) {
      signals.push({ label: "DND Active", tone: "red" });
    }

    const hasExtension = guestPortal.extensionRequests.some(
      (e) => e.bookingId === booking.id && e.status === "Pending Approval",
    );
    if (hasExtension) {
      signals.push({ label: "Extension Request", tone: "amber" });
    }

    const openRepairs = maintenanceTickets.filter(
      (m) => m.roomNumber === booking.roomNumber && m.status !== "Resolved",
    ).length;
    if (openRepairs > 0) {
      signals.push({
        label: openRepairs === 1 ? "Repair Open" : `${openRepairs} Repairs Open`,
        tone: "red",
      });
    }

    const activeFoodOrders = kitchenTickets.filter(
      (k) =>
        k.roomNumber === booking.roomNumber &&
        (k.status === "Pending" || k.status === "Preparing" || k.status === "Ready"),
    ).length;
    if (activeFoodOrders > 0) {
      signals.push({
        label: activeFoodOrders === 1 ? "Food Order Active" : `${activeFoodOrders} Food Orders`,
        tone: "blue",
      });
    }

    const openSupplies = guestPortal.amenityRequests.filter(
      (a) => a.bookingId === booking.id && a.status !== "Completed",
    ).length;
    if (openSupplies > 0) {
      signals.push({ label: "Supplies Request", tone: "blue" });
    }

    const openLaundry = guestPortal.laundryRequests.filter(
      (l) => l.bookingId === booking.id && l.status !== "Returned",
    ).length;
    if (openLaundry > 0) {
      signals.push({ label: "Laundry Active", tone: "blue" });
    }

    const openRoomChange = guestPortal.roomRequests.some(
      (r) => r.bookingId === booking.id && r.status === "Pending",
    );
    if (openRoomChange) {
      signals.push({ label: "Room Request", tone: "amber" });
    }

    const openFeedbackAlert = guestPortal.feedbackEntries.some(
      (f) => f.bookingId === booking.id && f.dutyManagerAlerted && !f.resolved,
    );
    if (openFeedbackAlert) {
      signals.push({ label: "Service Alert", tone: "red" });
    }

    return signals;
  }

  function renderArrivingCard(booking: Booking) {
    const assignedRoom = roomByNumber.get(booking.roomNumber);
    const roomReadiness = assignedRoom?.status;
    const checkInDetails = guestPortal.checkIns[booking.id];
    const checkInTime = checkInDetails?.etaTime?.trim() || defaultCheckInTime;
    const isLate =
      booking.checkInDate < today ||
      (booking.checkInDate === today && nowHHMM !== null && nowHHMM > checkInTime);

    return (
      <article
        key={booking.id}
        className="flex flex-col gap-3 rounded-md border border-[#E6E4DF] bg-white p-3.5 sm:flex-row sm:items-center sm:justify-between"
      >
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <h4 className="truncate text-[15px] font-semibold text-[#18181B]">
              {booking.guestName}
            </h4>
            <span className="font-mono text-[13.5px] font-medium tabular-nums text-[#18181B]">
              {booking.roomNumber ? `Room ${booking.roomNumber}` : "Unassigned"}
            </span>
            <span className="text-[13.5px] text-[#6B6A65]">{booking.roomType}</span>
          </div>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[13.5px] text-[#6B6A65]">
            <span className="font-mono tabular-nums">
              Check-in {formatCompactDate(booking.checkInDate, calendarMode)} · {checkInTime}
            </span>
            {isLate ? <StatusBadge label="Late" tone="red" /> : null}
            {roomReadiness ? <StatusBadge label={roomReadiness} /> : null}
          </div>

          {booking.phone ? (
            <div className="flex flex-wrap items-center gap-x-2 text-[13.5px]">
              <a
                href={`tel:${booking.phone.replace(/[^\d+]/g, "")}`}
                aria-label={`Call ${booking.guestName} at ${booking.phone}`}
                className="inline-flex items-center gap-1.5 font-mono font-medium tabular-nums text-[#0F766E] hover:underline"
              >
                <PhoneIcon className="h-3.5 w-3.5 shrink-0" />
                <span>{booking.phone}</span>
              </a>
            </div>
          ) : null}
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onCheckIn(booking)}
            aria-label={
              booking.roomNumber
                ? `Check in ${booking.guestName} to Room ${booking.roomNumber}`
                : `Check in ${booking.guestName}`
            }
            className={compactPrimaryActionClass}
          >
            Check in
          </button>
          <button
            type="button"
            onClick={() => onSelectBooking(booking)}
            aria-label={`View booking details for ${booking.guestName}`}
            className={compactActionButtonClass}
          >
            Details
          </button>
        </div>
      </article>
    );
  }

  return (
    <section
      aria-labelledby="stay-board-heading"
      className="rounded-md border border-[#E6E4DF] bg-white p-5"
    >
      {/* Header & Compact Top Counts */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E6E4DF] pb-3.5">
        <h2
          id="stay-board-heading"
          className="text-[18px] font-semibold tracking-tight text-[#18181B]"
        >
          Stay Board
        </h2>

        <div
          aria-label="Stay board summary counts"
          className="flex flex-wrap items-center gap-x-3.5 gap-y-1 text-[14px] text-[#6B6A65]"
        >
          <span>
            <strong className="font-mono font-semibold tabular-nums text-[#18181B]">
              {inHouseGuests.length}
            </strong>{" "}
            in house
          </span>
          <span className="text-[#D5D2CA]" aria-hidden="true">
            ·
          </span>
          <span>
            <strong className="font-mono font-semibold tabular-nums text-[#0F766E]">
              {arrivingToday.length}
            </strong>{" "}
            arrivals today
          </span>
          <span className="text-[#D5D2CA]" aria-hidden="true">
            ·
          </span>
          <span>
            <strong className="font-mono font-semibold tabular-nums text-[#18181B]">
              {roomsReadyCount}/{rooms.length}
            </strong>{" "}
            rooms ready
          </span>
        </div>
      </div>

      {/* Compact Lane Switcher on Mobile / Tablet */}
      <div
        role="tablist"
        aria-label="Stay Board lanes"
        className="mt-4 inline-flex w-full rounded-md border border-[#E6E4DF] bg-[#F8F7F4] p-0.5 lg:hidden"
      >
        <button
          id="stay-board-tab-in-house"
          type="button"
          role="tab"
          aria-selected={mobileLane === "in-house"}
          aria-controls="stay-board-lane-in-house"
          onClick={() => setMobileLane("in-house")}
          className={`flex-1 rounded px-3 py-2 text-[14px] font-medium transition-colors ${
            mobileLane === "in-house"
              ? "bg-white font-semibold text-[#18181B]"
              : "text-[#6B6A65] hover:text-[#18181B]"
          }`}
        >
          In house{" "}
          <span className="ml-1 font-mono text-[13px] tabular-nums text-[#6B6A65]">
            ({inHouseGuests.length})
          </span>
        </button>
        <button
          id="stay-board-tab-arriving"
          type="button"
          role="tab"
          aria-selected={mobileLane === "arriving"}
          aria-controls="stay-board-lane-arriving"
          onClick={() => setMobileLane("arriving")}
          className={`flex-1 rounded px-3 py-2 text-[14px] font-medium transition-colors ${
            mobileLane === "arriving"
              ? "bg-white font-semibold text-[#18181B]"
              : "text-[#6B6A65] hover:text-[#18181B]"
          }`}
        >
          Arriving{" "}
          <span className="ml-1 font-mono text-[13px] tabular-nums text-[#6B6A65]">
            ({totalArriving})
          </span>
        </button>
      </div>

      {/* Two Side-by-Side Lanes on Desktop */}
      <div className="mt-4 grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Lane 1: In House */}
        <div
          id="stay-board-lane-in-house"
          role="tabpanel"
          aria-labelledby="stay-board-tab-in-house"
          className={`min-w-0 space-y-3 ${mobileLane === "in-house" ? "block" : "hidden lg:block"}`}
        >
          <div className="flex items-center justify-between border-b border-[#E6E4DF] pb-2">
            <h3 className="text-[15.5px] font-semibold text-[#18181B]">In house</h3>
            <span className="font-mono text-[13.5px] font-medium tabular-nums text-[#6B6A65]">
              {inHouseGuests.length}
            </span>
          </div>

          {inHouseGuests.length === 0 ? (
            <p className="rounded-md border border-dashed border-[#E6E4DF] px-4 py-6 text-center text-[14px] text-[#6B6A65]">
              No unpaid or in-house stays right now.
            </p>
          ) : (
            <div className="space-y-2.5">
              {inHouseGuests.map((booking) => {
                const signals = getInHouseSignals(booking);
                const visibleSignals = signals.slice(0, 3);
                const hiddenCount = Math.max(0, signals.length - visibleSignals.length);

                return (
                  <article
                    key={booking.id}
                    className="flex flex-col gap-3 rounded-md border border-[#E6E4DF] bg-white p-3.5 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                        <h4 className="truncate text-[15px] font-semibold text-[#18181B]">
                          {booking.guestName}
                        </h4>
                        <span className="font-mono text-[13.5px] font-medium tabular-nums text-[#18181B]">
                          Room {booking.roomNumber}
                        </span>
                        <span className="text-[13.5px] text-[#6B6A65]">{booking.roomType}</span>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[13.5px] text-[#6B6A65]">
                        <span className="font-mono tabular-nums">
                          Check-out {formatCompactDate(booking.checkOutDate, calendarMode)}
                        </span>
                        {visibleSignals.map((sig) => (
                          <StatusBadge key={sig.label} label={sig.label} tone={sig.tone} />
                        ))}
                        {hiddenCount > 0 ? (
                          <span className="font-mono text-[13px] text-[#6B6A65]">
                            +{hiddenCount} more
                          </span>
                        ) : null}
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center">
                      <button
                        type="button"
                        onClick={() => onSelectBooking(booking)}
                        aria-label={`View booking details for ${booking.guestName}`}
                        className={compactActionButtonClass}
                      >
                        Details
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>

        {/* Lane 2: Arriving (Grouped by Today & Upcoming) */}
        <div
          id="stay-board-lane-arriving"
          role="tabpanel"
          aria-labelledby="stay-board-tab-arriving"
          className={`min-w-0 space-y-3 ${mobileLane === "arriving" ? "block" : "hidden lg:block"}`}
        >
          <div className="flex items-center justify-between border-b border-[#E6E4DF] pb-2">
            <h3 className="text-[15.5px] font-semibold text-[#18181B]">Arriving</h3>
            <span className="font-mono text-[13.5px] font-medium tabular-nums text-[#6B6A65]">
              {totalArriving}
            </span>
          </div>

          {totalArriving === 0 ? (
            <p className="rounded-md border border-dashed border-[#E6E4DF] px-4 py-6 text-center text-[14px] text-[#6B6A65]">
              No confirmed arrivals scheduled.
            </p>
          ) : (
            <div className="space-y-4">
              {arrivingToday.length > 0 ? (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h4 className="text-[13.5px] font-semibold text-[#0F766E]">Today</h4>
                    <span className="font-mono text-[13px] tabular-nums text-[#6B6A65]">
                      {arrivingToday.length}
                    </span>
                  </div>
                  <div className="space-y-2.5">
                    {arrivingToday.map((booking) => renderArrivingCard(booking))}
                  </div>
                </div>
              ) : null}

              {arrivingUpcoming.length > 0 ? (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h4 className="text-[13.5px] font-semibold text-[#6B6A65]">Upcoming</h4>
                    <span className="font-mono text-[13px] tabular-nums text-[#6B6A65]">
                      {arrivingUpcoming.length}
                    </span>
                  </div>
                  <div className="space-y-2.5">
                    {arrivingUpcoming.map((booking) => renderArrivingCard(booking))}
                  </div>
                </div>
              ) : null}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

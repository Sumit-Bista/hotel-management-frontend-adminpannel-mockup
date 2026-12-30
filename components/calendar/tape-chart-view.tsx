"use client";

import { useMemo, useState, type ReactNode } from "react";
import { BookingDrawer } from "@/components/bookings/booking-drawer";
import { ChevronLeftIcon, ChevronRightIcon } from "@/components/icons";
import { selectBaseClass } from "@/components/ui/form-field";
import { PageHeader } from "@/components/ui/page-header";
import { StatusBadge } from "@/components/ui/status-badge";
import { hotelActions, useHotelStore } from "@/lib/hotel-store";
import {
  addDaysISO,
  formatCompactDate,
  sortRoomsByNumber,
} from "@/lib/hotel-utils";
import type { Booking } from "@/lib/types";

export function TapeChartView() {
  const { rooms, bookings, today, settings } = useHotelStore();

  const [startOffset, setStartOffset] = useState(-1);
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [dragBookingId, setDragBookingId] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingBooking, setEditingBooking] = useState<Booking | null>(null);

  const days = useMemo(
    () => Array.from({ length: 8 }, (_, idx) => addDaysISO(today, startOffset + idx)),
    [startOffset, today],
  );

  const filteredRooms = useMemo(
    () =>
      sortRoomsByNumber(rooms).filter(
        (r) => categoryFilter === "All" || r.category === categoryFilter,
      ),
    [categoryFilter, rooms],
  );

  const activeBookings = useMemo(
    () => bookings.filter((b) => b.bookingStatus !== "Cancelled"),
    [bookings],
  );

  function getEffectiveCheckOutExclusive(b: Booking): string {
    // Keep overdue in-house guests visible through today so occupied rooms never look empty
    if (b.bookingStatus === "Checked-In" && b.checkOutDate < today) {
      return addDaysISO(today, 1);
    }
    return b.checkOutDate;
  }

  function findBookingForCell(roomNumber: string, dayIso: string): Booking | undefined {
    return activeBookings.find((b) => {
      if (b.roomNumber !== roomNumber) return false;
      const endExclusive = getEffectiveCheckOutExclusive(b);
      return dayIso >= b.checkInDate && dayIso < endExclusive;
    });
  }

  return (
    <div className="grid grid-cols-1 gap-4">
      <PageHeader title="Room Calendar" />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 flex-wrap items-center gap-3">
          <div className="inline-flex max-w-full items-center overflow-x-auto rounded-md border border-[#D5D2CA] bg-[#F8F7F4] p-0.5">
            <button
              type="button"
              onClick={() => setStartOffset((prev) => prev - 7)}
              className="inline-flex items-center gap-1 rounded px-3 py-1.5 text-[14px] font-medium text-[#6B6A65] transition-colors hover:bg-white hover:text-[#18181B]"
            >
              <ChevronLeftIcon className="h-4 w-4 text-[#6B6A65]" />
              Prev 7d
            </button>
            <button
              type="button"
              onClick={() => setStartOffset(-1)}
              className="rounded bg-white px-3.5 py-1.5 text-[14px] font-medium text-[#18181B]"
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => setStartOffset((prev) => prev + 7)}
              className="inline-flex items-center gap-1 rounded px-3 py-1.5 text-[14px] font-medium text-[#6B6A65] transition-colors hover:bg-white hover:text-[#18181B]"
            >
              Next 7d
              <ChevronRightIcon className="h-4 w-4 text-[#6B6A65]" />
            </button>
          </div>

          <div className="hidden items-center gap-3 text-[13px] text-[#6B6A65] md:flex">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-[#0F766E]" />
              Checked-In
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-[#2563EB]" />
              Confirmed
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-[#D97706]" />
              Overdue Out
            </span>
          </div>
        </div>

        <div className="w-full sm:w-48">
          <select
            id="calendar-room-type"
            aria-label="Filter calendar by room type"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className={selectBaseClass}
          >
            <option value="All">All Room Types</option>
            <option value="Garden">Garden Rooms</option>
            <option value="Farm View">Farm View Suites</option>
            <option value="Family">Family Stays</option>

          </select>
        </div>
      </div>

      <div className="w-full min-w-0 overflow-hidden rounded-md border border-[#E6E4DF] bg-white">
        <div className="w-full overflow-x-auto">
          <table className="w-full min-w-[960px] table-fixed border-collapse text-left text-[14.5px] tabular-nums">
            <thead>
              <tr className="border-b border-[#E6E4DF] bg-[#F8F7F4]">
                <th className="sticky left-0 z-10 w-36 border-r border-[#E6E4DF] bg-[#F8F7F4] px-3 py-2.5 text-[13px] font-medium uppercase tracking-wider text-[#6B6A65] sm:w-52 sm:px-3.5">
                  Room
                </th>
                {days.map((d) => (
                  <th
                    key={d}
                    className={`px-2 py-2.5 text-center font-mono text-[13px] font-medium uppercase tracking-wider ${
                      d === today
                        ? "border-b-2 border-b-[#0F766E] bg-[#F0FDFA] font-semibold text-[#18181B]"
                        : "text-[#6B6A65]"
                    }`}
                  >
                    {formatCompactDate(d, settings.calendarMode)}
                    {d === today ? (
                      <span className="ml-1 font-sans text-[12.5px] font-medium text-[#0F766E]">
                        Today
                      </span>
                    ) : null}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E6E4DF]">
              {filteredRooms.map((room) => {
                const cells: ReactNode[] = [];
                let i = 0;

                while (i < days.length) {
                  const day = days[i];
                  const booking = findBookingForCell(room.roomNumber, day);

                  if (!booking) {
                    cells.push(
                      <td
                        key={day}
                        className={`h-13 border-r border-[#E6E4DF] p-1 last:border-r-0 ${
                          day === today ? "bg-[#F0FDFA]/30" : ""
                        }`}
                      />,
                    );
                    i += 1;
                    continue;
                  }

                  let span = 1;
                  while (
                    i + span < days.length &&
                    findBookingForCell(room.roomNumber, days[i + span])?.id === booking.id
                  ) {
                    span += 1;
                  }

                  const startsBeforeWindow = booking.checkInDate < days[0];
                  const effectiveEnd = getEffectiveCheckOutExclusive(booking);
                  const endsAfterWindow = effectiveEnd > addDaysISO(days[days.length - 1], 1);
                  const isOverdue =
                    booking.bookingStatus === "Checked-In" && booking.checkOutDate < today;

                  const barCls = isOverdue
                    ? "border-[#E6E4DF] border-l-2 border-l-[#D97706] bg-white text-[#18181B]"
                    : booking.bookingStatus === "Checked-In"
                      ? "border-[#E6E4DF] border-l-2 border-l-[#0F766E] bg-white text-[#18181B]"
                      : booking.bookingStatus === "Checked-Out"
                        ? "border-[#E6E4DF] border-l-2 border-l-[#A1A1AA] bg-white text-[#6B6A65]"
                        : "border-[#E6E4DF] border-l-2 border-l-[#2563EB] bg-white text-[#18181B]";

                  const roundingCls = `${startsBeforeWindow && i === 0 ? "rounded-l-none" : "rounded-l"} ${
                    endsAfterWindow && i + span === days.length ? "rounded-r-none" : "rounded-r"
                  }`;

                  cells.push(
                    <td
                      key={`${day}-${booking.id}`}
                      colSpan={span}
                      className={`border-r border-[#E6E4DF] p-1 last:border-r-0 ${
                        span === 1 && day === today ? "bg-[#F0FDFA]/40" : ""
                      }`}
                    >
                      <button
                        type="button"
                        draggable
                        onDragStart={() => setDragBookingId(booking.id)}
                        onDragEnd={() => setDragBookingId(null)}
                        onClick={() => {
                          setEditingBooking(booking);
                          setDrawerOpen(true);
                        }}
                        className={`flex h-11 w-full flex-col justify-center border px-2 text-left transition-colors hover:border-[#D5D2CA] hover:bg-[#F8F7F4] ${barCls} ${roundingCls}`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate text-[14px] font-medium leading-tight">
                            {startsBeforeWindow && i === 0 ? `← ${booking.guestName}` : booking.guestName}
                          </span>
                          <span className="hidden shrink-0 font-mono text-[12.5px] text-[#6B6A65] sm:inline">
                            {booking.id}
                          </span>
                        </div>
                        <span className="truncate text-[13px] leading-tight text-[#6B6A65]">
                          <span className="font-mono">{booking.nights}n</span> · {booking.mealPlan} ·{" "}
                          {isOverdue ? "Overdue Checkout" : booking.bookingStatus}
                          {endsAfterWindow && i + span === days.length ? " →" : ""}
                        </span>
                      </button>
                    </td>,
                  );

                  i += span;
                }

                return (
                  <tr
                    key={room.id}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => {
                      if (dragBookingId && room.status !== "Out of Order") {
                        hotelActions.moveBookingRoom(dragBookingId, room.roomNumber);
                        setDragBookingId(null);
                      }
                    }}
                    className="transition-colors hover:bg-white"
                  >
                    <td className="sticky left-0 z-10 border-r border-[#E6E4DF] bg-white px-3 py-2 sm:px-3.5">
                      <div className="flex flex-wrap items-center justify-between gap-1.5 sm:flex-nowrap sm:gap-2">
                        <div className="whitespace-nowrap">
                          <p className="font-mono font-medium text-[#18181B]">
                            Rm {room.roomNumber}
                          </p>
                          <p className="text-[13px] text-[#6B6A65]">{room.category}</p>
                        </div>
                        <StatusBadge label={room.status} />
                      </div>
                    </td>
                    {cells}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <BookingDrawer
        open={drawerOpen}
        booking={editingBooking}
        onClose={() => setDrawerOpen(false)}
      />
    </div>
  );
}

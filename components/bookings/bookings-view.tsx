"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { TrashIcon } from "@/components/icons";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
import {
  compactActionButtonClass,
  compactDangerActionClass,
  compactPrimaryActionClass,
  NoticeBanner,
  SearchInput,
  TabStrip,
  type TabOption,
} from "@/components/ui/form-field";
import { PageHeader } from "@/components/ui/page-header";
import { StatusBadge } from "@/components/ui/status-badge";
import { guestActions, useGuestPortalStore } from "@/lib/guest-store";
import { hotelActions, useHotelStore } from "@/lib/hotel-store";
import {
  calculateInvoiceTotals,
  formatCompactDate,
  formatMoneyFromNpr,
  hasRolePermission,
} from "@/lib/hotel-utils";
import type { GuestRoomRequest } from "@/lib/guest-types";
import type { Booking, RoomStatus } from "@/lib/types";
import { BookingDrawer } from "./booking-drawer";
import { BookingRequestReviewer } from "./booking-request-reviewer";

type BookingSectionFilter = "review" | "checkin" | "checkout";

export function BookingsView() {
  const { bookings, rooms, invoices, settings, today } = useHotelStore();
  const guestPortal = useGuestPortalStore();
  const canDelete = hasRolePermission(settings.activeRole, "deleteRecords");

  const [sectionView, setSectionView] = useState<BookingSectionFilter>("review");
  const [query, setQuery] = useState("");
  const [showArchive, setShowArchive] = useState(false);
  const [notice, setNotice] = useState("");

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingBooking, setEditingBooking] = useState<Booking | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Booking | null>(null);

  const roomByNumber = useMemo(
    () => new Map(rooms.map((r) => [r.roomNumber, r])),
    [rooms],
  );

  const invoiceByBookingRef = useMemo(() => {
    const map = new Map<string, number>();
    for (const inv of invoices) {
      if (!inv.bookingRef) continue;
      const totals = calculateInvoiceTotals(
        inv,
        settings.vatRate,
        settings.luxuryTaxRate,
        settings.luxuryTaxEnabled,
      );
      map.set(inv.bookingRef, (map.get(inv.bookingRef) ?? 0) + totals.balanceDueNpr);
    }
    return map;
  }, [invoices, settings.luxuryTaxEnabled, settings.luxuryTaxRate, settings.vatRate]);

  const expressCheckoutIds = useMemo(
    () =>
      new Set(
        (guestPortal.expressCheckouts ?? [])
          .filter((e) => !e.acknowledged)
          .map((e) => e.bookingId),
      ),
    [guestPortal.expressCheckouts],
  );

  const matchesQuery = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (b: Booking) => {
      if (!q) return true;
      return (
        b.id.toLowerCase().includes(q) ||
        b.guestName.toLowerCase().includes(q) ||
        b.phone.toLowerCase().includes(q) ||
        b.email.toLowerCase().includes(q) ||
        b.source.toLowerCase().includes(q) ||
        b.roomNumber.toLowerCase().includes(q)
      );
    };
  }, [query]);

  const pendingRequestsCount = useMemo(
    () => guestPortal.roomRequests.filter((r) => r.status === "Pending").length,
    [guestPortal.roomRequests],
  );

  const checkInQueue = useMemo(
    () =>
      bookings
        .filter((b) => b.bookingStatus === "Confirmed" && matchesQuery(b))
        .sort((a, b) => a.checkInDate.localeCompare(b.checkInDate)),
    [bookings, matchesQuery],
  );

  const checkOutQueue = useMemo(
    () =>
      bookings
        .filter((b) => b.bookingStatus === "Checked-In" && matchesQuery(b))
        .sort((a, b) => a.checkOutDate.localeCompare(b.checkOutDate)),
    [bookings, matchesQuery],
  );

  const archivedBookings = useMemo(
    () =>
      bookings.filter(
        (b) =>
          (b.bookingStatus === "Checked-Out" || b.bookingStatus === "Cancelled") &&
          matchesQuery(b),
      ),
    [bookings, matchesQuery],
  );

  const filteredRequests = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return guestPortal.roomRequests;
    return guestPortal.roomRequests.filter(
      (r) =>
        r.id.toLowerCase().includes(q) ||
        r.guestName.toLowerCase().includes(q) ||
        (r.phone ?? "").toLowerCase().includes(q) ||
        (r.email ?? "").toLowerCase().includes(q) ||
        r.requestedRoomNumber.toLowerCase().includes(q) ||
        (r.idNumber ?? "").toLowerCase().includes(q),
    );
  }, [guestPortal.roomRequests, query]);

  const checkInColumns: DataTableColumn<Booking>[] = useMemo(
    () => [
      {
        key: "booking",
        header: "Booking",
        sortValue: (b) => b.id,
        render: (b) => (
          <div>
            <p className="font-mono text-[14px] font-medium text-[#18181B]">{b.id}</p>
            <p className="text-[13px] text-[#71717A]">{b.source}</p>
          </div>
        ),
      },
      {
        key: "guest",
        header: "Guest & Verification",
        sortValue: (b) => b.guestName,
        render: (b) => {
          const checkInSubmission = guestPortal.checkIns[b.id];
          return (
            <div className="min-w-[165px]">
              <p className="font-medium text-[#18181B]">{b.guestName}</p>
              <p className="font-mono text-[13px] tabular-nums text-[#52525B]">{b.phone}</p>
              <p className="mt-0.5 text-[13px] text-[#71717A]">
                {b.kycVerified ? "ID verified" : "Verify ID on arrival"}
                {checkInSubmission?.etaTime ? ` · ETA ${checkInSubmission.etaTime}` : ""}
              </p>
            </div>
          );
        },
      },
      {
        key: "room",
        header: "Assigned Room",
        sortValue: (b) => b.roomNumber,
        render: (b) => {
          const roomStatus: RoomStatus =
            roomByNumber.get(b.roomNumber)?.status ?? "Vacant Clean";
          return (
            <div className="space-y-0.5 whitespace-nowrap">
              <p className="font-medium text-[#18181B]">
                <span className="font-mono tabular-nums">#{b.roomNumber}</span>{" "}
                <span className="font-normal text-[#71717A]">· {b.roomType}</span>
              </p>
              <StatusBadge label={roomStatus} />
            </div>
          );
        },
      },
      {
        key: "dates",
        header: "Arrival & Stay",
        sortValue: (b) => b.checkInDate,
        render: (b) => (
          <div className="whitespace-nowrap">
            <p className="font-mono text-[14px] font-medium tabular-nums text-[#18181B]">
              {formatCompactDate(b.checkInDate, settings.calendarMode)} –{" "}
              {formatCompactDate(b.checkOutDate, settings.calendarMode)}
            </p>
            <p className="font-mono text-[13px] tabular-nums text-[#71717A]">
              {b.nights}n · {b.adults} guest{b.adults === 1 ? "" : "s"} · {b.mealPlan}
            </p>
          </div>
        ),
      },
      {
        key: "total",
        header: "Payment",
        align: "right",
        sortValue: (b) => b.totalAmountNpr,
        render: (b) => (
          <div className="flex flex-col items-end gap-0.5 whitespace-nowrap">
            <span className="font-mono text-[14px] font-medium tabular-nums text-[#18181B]">
              {formatMoneyFromNpr(b.totalAmountNpr, settings.currency, settings.nrbRates)}
            </span>
            <StatusBadge label={b.paymentStatus} />
          </div>
        ),
      },
      {
        key: "actions",
        header: "Actions",
        align: "right",
        render: (b) => (
          <div className="flex items-center justify-end gap-1.5 whitespace-nowrap">
            <button
              type="button"
              onClick={() => {
                hotelActions.checkInBooking(b.id);
                setNotice(`Checked in ${b.guestName} to Room #${b.roomNumber}.`);
              }}
              className={compactPrimaryActionClass}
            >
              Check In
            </button>
            <button
              type="button"
              onClick={() => {
                setEditingBooking(b);
                setDrawerOpen(true);
              }}
              className={compactActionButtonClass}
            >
              Edit
            </button>
            {canDelete ? (
              <button
                type="button"
                onClick={() => setDeleteTarget(b)}
                aria-label={`Delete booking ${b.id}`}
                className={compactDangerActionClass}
              >
                <TrashIcon className="h-4 w-4 text-slate-400" />
              </button>
            ) : null}
          </div>
        ),
      },
    ],
    [
      canDelete,
      guestPortal.checkIns,
      roomByNumber,
      settings.calendarMode,
      settings.currency,
      settings.nrbRates,
    ],
  );

  const checkOutColumns: DataTableColumn<Booking>[] = useMemo(
    () => [
      {
        key: "booking",
        header: "Stay",
        sortValue: (b) => b.roomNumber,
        render: (b) => (
          <div>
            <p className="font-mono text-[14px] font-semibold text-[#18181B]">
              Rm #{b.roomNumber}{" "}
              <span className="font-normal text-[#71717A]">· {b.id}</span>
            </p>
            <p className="text-[13px] text-[#71717A]">
              {b.roomType} · {b.mealPlan}
            </p>
          </div>
        ),
      },
      {
        key: "guest",
        header: "In-House Guest",
        sortValue: (b) => b.guestName,
        render: (b) => {
          const expressRequested = expressCheckoutIds.has(b.id);
          return (
            <div className="min-w-[155px]">
              <p className="font-medium text-[#18181B]">{b.guestName}</p>
              <p className="font-mono text-[13px] tabular-nums text-[#52525B]">{b.phone}</p>
              {expressRequested ? (
                <p className="mt-0.5 text-[13px] font-medium text-[#92400E]">
                  Express check-out requested
                </p>
              ) : null}
            </div>
          );
        },
      },
      {
        key: "departure",
        header: "Departure",
        sortValue: (b) => b.checkOutDate,
        render: (b) => {
          const isOverdue = b.checkOutDate < today;
          const isDueToday = b.checkOutDate === today;
          return (
            <div className="space-y-0.5 whitespace-nowrap">
              <p className="font-mono text-[14px] font-medium tabular-nums text-[#18181B]">
                {formatCompactDate(b.checkInDate, settings.calendarMode)} –{" "}
                {formatCompactDate(b.checkOutDate, settings.calendarMode)}
              </p>
              {isOverdue ? (
                <StatusBadge label="Overdue Check-Out" tone="red" />
              ) : isDueToday ? (
                <StatusBadge label="Due Today" tone="amber" />
              ) : (
                <span className="font-mono text-[13px] tabular-nums text-[#71717A]">
                  {b.nights} nights · Active
                </span>
              )}
            </div>
          );
        },
      },
      {
        key: "balance",
        header: "Bill Balance",
        align: "right",
        sortValue: (b) => invoiceByBookingRef.get(b.id) ?? b.totalAmountNpr,
        render: (b) => {
          const balanceNpr = invoiceByBookingRef.get(b.id);
          return (
            <div className="flex flex-col items-end gap-0.5 whitespace-nowrap">
              <span className="font-mono text-[14px] font-medium tabular-nums text-[#18181B]">
                {balanceNpr !== undefined
                  ? formatMoneyFromNpr(balanceNpr, settings.currency, settings.nrbRates)
                  : formatMoneyFromNpr(b.totalAmountNpr, settings.currency, settings.nrbRates)}
              </span>
              <StatusBadge label={b.paymentStatus} />
            </div>
          );
        },
      },
      {
        key: "actions",
        header: "Actions",
        align: "right",
        render: (b) => (
          <div className="flex items-center justify-end gap-1.5 whitespace-nowrap">
            <button
              type="button"
              onClick={() => {
                hotelActions.checkOutBooking(b.id);
                setNotice(
                  `Checked out ${b.guestName} from Room #${b.roomNumber}; room marked Vacant Dirty.`,
                );
              }}
              className={compactPrimaryActionClass}
            >
              Check Out
            </button>
            <button
              type="button"
              onClick={() => {
                setEditingBooking(b);
                setDrawerOpen(true);
              }}
              className={compactActionButtonClass}
            >
              Edit
            </button>
            <Link
              href={`/guest?booking=${encodeURIComponent(b.id)}${b.roomNumber ? `&room=${encodeURIComponent(b.roomNumber)}` : ""}`}
              aria-label={`Open Guest Portal for ${b.guestName}`}
              className={compactActionButtonClass}
            >
              Portal
            </Link>
          </div>
        ),
      },
    ],
    [
      expressCheckoutIds,
      invoiceByBookingRef,
      settings.calendarMode,
      settings.currency,
      settings.nrbRates,
      today,
    ],
  );

  const archiveColumns: DataTableColumn<Booking>[] = useMemo(
    () => [
      {
        key: "id",
        header: "Booking",
        sortValue: (b) => b.id,
        render: (b) => (
          <span className="font-mono text-[14px] font-medium text-[#18181B]">{b.id}</span>
        ),
      },
      {
        key: "guest",
        header: "Guest",
        sortValue: (b) => b.guestName,
        render: (b) => (
          <div>
            <p className="font-medium text-[#18181B]">{b.guestName}</p>
            <p className="font-mono text-[13px] text-[#71717A]">{b.phone}</p>
          </div>
        ),
      },
      {
        key: "room",
        header: "Room",
        sortValue: (b) => b.roomNumber,
        render: (b) => (
          <span className="font-mono text-[14px] tabular-nums text-[#52525B]">
            #{b.roomNumber} · {b.roomType}
          </span>
        ),
      },
      {
        key: "dates",
        header: "Dates",
        sortValue: (b) => b.checkInDate,
        render: (b) => (
          <span className="font-mono text-[13.5px] tabular-nums text-[#52525B]">
            {formatCompactDate(b.checkInDate, settings.calendarMode)} –{" "}
            {formatCompactDate(b.checkOutDate, settings.calendarMode)}
          </span>
        ),
      },
      {
        key: "status",
        header: "Status",
        sortValue: (b) => b.bookingStatus,
        render: (b) => <StatusBadge label={b.bookingStatus} />,
      },
      {
        key: "actions",
        header: "Actions",
        align: "right",
        render: (b) => (
          <div className="flex items-center justify-end gap-1.5">
            <button
              type="button"
              onClick={() => {
                setEditingBooking(b);
                setDrawerOpen(true);
              }}
              className={compactActionButtonClass}
            >
              Edit
            </button>
            {canDelete ? (
              <button
                type="button"
                onClick={() => setDeleteTarget(b)}
                aria-label={`Delete booking ${b.id}`}
                className={compactDangerActionClass}
              >
                <TrashIcon className="h-4 w-4 text-slate-400" />
              </button>
            ) : null}
          </div>
        ),
      },
    ],
    [canDelete, settings.calendarMode],
  );

  const sectionTabs: ReadonlyArray<TabOption<BookingSectionFilter>> = [
    { key: "review", label: "1. Review & Accept", badge: pendingRequestsCount },
    { key: "checkin", label: "2. Check-In", badge: checkInQueue.length },
    { key: "checkout", label: "3. Check-Out", badge: checkOutQueue.length },
  ];

  function handleAcceptRequest(req: GuestRoomRequest, assignedRoomNumber: string) {
    guestActions.resolveRoomRequest(req.id, "Accepted", { roomNumber: assignedRoomNumber });
    setNotice(
      `Accepted ${req.guestName} (${req.id}) for Room #${assignedRoomNumber} — moved to Check-In queue.`,
    );
  }

  function handleRejectRequest(req: GuestRoomRequest) {
    guestActions.resolveRoomRequest(req.id, "Rejected");
    setNotice(`Rejected booking request ${req.id} for ${req.guestName}.`);
  }

  return (
    <div className="grid grid-cols-1 gap-5">
      <PageHeader title="Bookings" />

      <NoticeBanner message={notice} onDismiss={() => setNotice("")} />

      {/* Unified Horizontal Summary Strip + Section Filter */}
      <div className="overflow-hidden rounded-md border border-[#E6E4DF] bg-white">
        <div className="grid grid-cols-2 sm:grid-cols-4">
          <button
            type="button"
            onClick={() => setSectionView("review")}
            className={`border-b border-r border-[#E6E4DF] px-4 py-3 text-left transition-colors hover:bg-[#F8F7F4] sm:border-b-0 sm:border-r ${
              sectionView === "review" ? "bg-[#F0FDFA]" : ""
            }`}
          >
            <p className={`text-[13px] font-medium ${sectionView === "review" ? "text-[#0F766E]" : "text-[#6B6A65]"}`}>
              Review &amp; accept
            </p>
            <p className="mt-1 font-mono text-[24px] font-semibold tabular-nums text-[#18181B]">
              {pendingRequestsCount}
            </p>
          </button>
          <button
            type="button"
            onClick={() => setSectionView("checkin")}
            className={`border-b border-[#E6E4DF] px-4 py-3 text-left transition-colors hover:bg-[#F8F7F4] sm:border-b-0 sm:border-r ${
              sectionView === "checkin" ? "bg-[#F0FDFA]" : ""
            }`}
          >
            <p className={`text-[13px] font-medium ${sectionView === "checkin" ? "text-[#0F766E]" : "text-[#6B6A65]"}`}>
              Check-in queue
            </p>
            <p className="mt-1 font-mono text-[24px] font-semibold tabular-nums text-[#18181B]">
              {checkInQueue.length}
            </p>
          </button>
          <button
            type="button"
            onClick={() => setSectionView("checkout")}
            className={`border-r border-[#E6E4DF] px-4 py-3 text-left transition-colors hover:bg-[#F8F7F4] sm:border-r ${
              sectionView === "checkout" ? "bg-[#F0FDFA]" : ""
            }`}
          >
            <p className={`text-[13px] font-medium ${sectionView === "checkout" ? "text-[#0F766E]" : "text-[#6B6A65]"}`}>
              Check-out queue
            </p>
            <p className="mt-1 font-mono text-[24px] font-semibold tabular-nums text-[#18181B]">
              {checkOutQueue.length}
            </p>
          </button>
          <div className="px-4 py-3">
            <p className="text-[13px] font-medium text-[#6B6A65]">Rooms ready</p>
            <p className="mt-1 font-mono text-[24px] font-semibold tabular-nums text-[#0F766E]">
              {
                rooms.filter((r) => r.status === "Vacant Clean" || r.status === "Inspected")
                  .length
              }
              <span className="text-[13.5px] font-normal text-[#6B6A65]">/{rooms.length}</span>
            </p>
          </div>
        </div>
      </div>

      {/* Section Tabs + Search */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="overflow-x-auto">
          <TabStrip tabs={sectionTabs} activeKey={sectionView} onChange={setSectionView} />
        </div>
        <SearchInput
          id="bookings-search"
          value={query}
          onChange={setQuery}
          placeholder="Search guest, phone, ID, room..."
          ariaLabel="Search bookings and requests"
          className="w-full lg:w-72"
        />
      </div>

      {/* SECTION 1: Review Website Booking Requests & Accept */}
      {sectionView === "review" ? (
        <BookingRequestReviewer
          requests={filteredRequests}
          rooms={rooms}
          currency={settings.currency}
          nrbRates={settings.nrbRates}
          calendarMode={settings.calendarMode}
          onAccept={handleAcceptRequest}
          onReject={handleRejectRequest}
        />
      ) : null}

      {/* SECTION 2: Check-In */}
      {sectionView === "checkin" ? (
        <section
          id="section-check-in"
          aria-labelledby="heading-check-in"
          className="space-y-2.5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 px-0.5">
            <div className="flex items-center gap-2.5">
              <h2 id="heading-check-in" className="text-[16.5px] font-semibold text-[#18181B]">
                2. Check-In
              </h2>
              <span className="font-mono text-[13px] tabular-nums text-[#6B6A65]">
                {checkInQueue.length} confirmed
              </span>
            </div>
            <Link
              href="/admin/rooms"
              className="text-[14px] font-medium text-[#6B6A65] hover:text-[#18181B]"
            >
              Room readiness →
            </Link>
          </div>

          <DataTable
            data={checkInQueue}
            columns={checkInColumns}
            getRowKey={(b) => b.id}
            defaultSortKey="dates"
            defaultSortDir="asc"
            emptyTitle="No guests awaiting check-in"
            emptyDescription="Accepted booking requests or newly created stays appear here."
          />
        </section>
      ) : null}

      {/* SECTION 3: Check-Out */}
      {sectionView === "checkout" ? (
        <section
          id="section-check-out"
          aria-labelledby="heading-check-out"
          className="space-y-2.5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 px-0.5">
            <div className="flex items-center gap-2.5">
              <h2 id="heading-check-out" className="text-[16.5px] font-semibold text-[#18181B]">
                3. Check-Out
              </h2>
              <span className="font-mono text-[13px] tabular-nums text-[#6B6A65]">
                {checkOutQueue.length} in-house
              </span>
            </div>
            <Link
              href="/admin/billing"
              className="text-[14px] font-medium text-[#6B6A65] hover:text-[#18181B]"
            >
              Billing &amp; folios →
            </Link>
          </div>

          <DataTable
            data={checkOutQueue}
            columns={checkOutColumns}
            getRowKey={(b) => b.id}
            defaultSortKey="departure"
            defaultSortDir="asc"
            emptyTitle="No in-house guests for check-out"
            emptyDescription="Checked-in guests appear here until departure."
          />
        </section>
      ) : null}

      {/* Quiet Past & Cancelled Archive */}
      {archivedBookings.length > 0 && sectionView === "checkout" ? (
        <div className="border-t border-[#E6E4DF] pt-3">
          <button
            type="button"
            onClick={() => setShowArchive((prev) => !prev)}
            className="text-[14px] font-medium text-[#6B6A65] hover:text-[#18181B]"
          >
            {showArchive
              ? `Hide Completed & Cancelled (${archivedBookings.length})`
              : `Show Completed & Cancelled (${archivedBookings.length})`}
          </button>

          {showArchive ? (
            <div className="mt-3">
              <DataTable
                data={archivedBookings}
                columns={archiveColumns}
                getRowKey={(b) => b.id}
                defaultSortKey="dates"
                defaultSortDir="desc"
                emptyTitle="No archived stays"
                emptyDescription=""
              />
            </div>
          ) : null}
        </div>
      ) : null}

      <BookingDrawer
        open={drawerOpen}
        booking={editingBooking}
        onClose={() => setDrawerOpen(false)}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Reservation"
        message={
          deleteTarget
            ? `Delete reservation ${deleteTarget.id} for ${deleteTarget.guestName}?`
            : ""
        }
        confirmLabel="Delete Reservation"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) hotelActions.deleteBooking(deleteTarget.id);
          setDeleteTarget(null);
        }}
      />
    </div>
  );
}

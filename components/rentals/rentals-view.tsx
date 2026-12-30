"use client";

import { useMemo, useState } from "react";
import { PhoneIcon } from "@/components/icons";
import {
  compactActionButtonClass,
  compactDangerActionClass,
  compactPrimaryActionClass,
  controlBaseClass,
  NoticeBanner,
  SearchParamTabSync,
  TabStrip,
} from "@/components/ui/form-field";
import { PageHeader } from "@/components/ui/page-header";
import { StatusBadge } from "@/components/ui/status-badge";
import { guestActions, useGuestPortalStore } from "@/lib/guest-store";
import type { GuestRentalRequest, GuestTravelInquiry } from "@/lib/guest-types";
import { useHotelStore } from "@/lib/hotel-store";
import { formatCompactDate } from "@/lib/hotel-utils";

const RENTAL_TABS = ["rentals", "rides"] as const;
type RentalTab = (typeof RENTAL_TABS)[number];

export function RentalsView() {
  const { bookings, settings } = useHotelStore();
  const guestPortal = useGuestPortalStore();
  const [tab, setTab] = useState<RentalTab>("rentals");
  const [notice, setNotice] = useState("");
  const [rentalNotes, setRentalNotes] = useState<Record<string, string>>({});
  const [rideNotes, setRideNotes] = useState<Record<string, string>>({});

  const rentalRequests = useMemo(() => {
    const items = guestPortal.rentalRequests ?? [];
    return [...items].sort((a, b) => {
      const aPending = a.status === "Pending" ? 0 : 1;
      const bPending = b.status === "Pending" ? 0 : 1;
      if (aPending !== bPending) return aPending - bPending;
      return b.createdAt.localeCompare(a.createdAt);
    });
  }, [guestPortal.rentalRequests]);

  const rideGuideRequests = useMemo(() => {
    return [...guestPortal.travelInquiries].sort((a, b) => {
      const aPending = a.status === "Requested" ? 0 : 1;
      const bPending = b.status === "Requested" ? 0 : 1;
      if (aPending !== bPending) return aPending - bPending;
      return b.travelDate.localeCompare(a.travelDate);
    });
  }, [guestPortal.travelInquiries]);

  const pendingRentalsCount = rentalRequests.filter((r) => r.status === "Pending").length;
  const pendingRidesCount = rideGuideRequests.filter((t) => t.status === "Requested").length;

  function handleRentalDecision(
    req: GuestRentalRequest,
    decision: "Accepted" | "Rejected" | "Completed",
  ) {
    const noteDraft = rentalNotes[req.id] ?? req.staffNote;
    guestActions.resolveRentalRequest(req.id, decision, noteDraft);
    setNotice(
      decision === "Accepted"
        ? `Accepted ${req.vehicleType} rental for ${req.guestName}.`
        : decision === "Rejected"
          ? `Declined ${req.vehicleType} rental for ${req.guestName}.`
          : `Marked ${req.vehicleType} rental for ${req.guestName} as returned.`,
    );
  }

  function handleRideGuideDecision(
    tr: GuestTravelInquiry,
    decision: "Confirmed" | "Declined",
  ) {
    const noteDraft = rideNotes[tr.id] ?? tr.quoteNote;
    guestActions.updateTravelInquiryStatus(tr.id, decision, noteDraft);
    setNotice(
      decision === "Confirmed"
        ? `Accepted & confirmed ${tr.service}.`
        : `Declined request for ${tr.service}.`,
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4">
      <SearchParamTabSync validTabs={RENTAL_TABS} onSync={setTab} />

      <PageHeader
        title="Rentals, Rides & Guides"
        description="Review and accept guest requests for vehicle rentals, local rides, and tour guides."
      />

      <TabStrip
        tabs={[
          {
            key: "rentals",
            label: "Vehicle Rentals",
            badge: pendingRentalsCount > 0 ? pendingRentalsCount : undefined,
          },
          {
            key: "rides",
            label: "Ride & Guide Requests",
            badge: pendingRidesCount > 0 ? pendingRidesCount : undefined,
          },
        ]}
        activeKey={tab}
        onChange={setTab}
      />

      {notice ? <NoticeBanner message={notice} onDismiss={() => setNotice("")} /> : null}

      {tab === "rentals" ? (
        <section className="rounded-md border border-[#E6E4DF] bg-white">
          {rentalRequests.length === 0 ? (
            <div className="p-8 text-center text-[14px] text-[#6B6A65]">
              No vehicle rental requests from guests yet.
            </div>
          ) : (
            <div className="divide-y divide-[#E6E4DF]">
              {rentalRequests.map((req) => {
                const matchedBooking = bookings.find(
                  (b) =>
                    b.bookingStatus !== "Cancelled" &&
                    ((req.bookingId && b.id === req.bookingId) ||
                      (req.roomNumber &&
                        b.roomNumber === req.roomNumber &&
                        b.bookingStatus === "Checked-In")),
                );
                const phone = req.phone || matchedBooking?.phone;
                const noteDraft = rentalNotes[req.id] ?? req.staffNote ?? "";

                return (
                  <article key={req.id} className="space-y-3 p-4 sm:p-5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="text-[16px] font-semibold text-[#18181B]">
                            {req.vehicleType} · {req.modelLabel}
                          </h2>
                          {req.quantity > 1 ? (
                            <span className="rounded border border-[#E6E4DF] bg-[#F8F7F4] px-2 py-0.5 font-mono text-[12px] font-medium text-[#18181B]">
                              Qty {req.quantity}
                            </span>
                          ) : null}
                          <span className="rounded border border-[#E6E4DF] bg-white px-2 py-0.5 text-[12px] font-medium text-[#0F766E]">
                            {req.durationLabel}
                          </span>
                        </div>
                        <p className="mt-1 font-mono text-[13px] text-[#6B6A65]">
                          Pickup {formatCompactDate(req.pickupDate, settings.calendarMode)} at{" "}
                          {req.pickupTime}
                        </p>
                      </div>

                      <StatusBadge
                        label={req.status}
                        tone={
                          req.status === "Accepted" || req.status === "Completed"
                            ? "green"
                            : req.status === "Rejected"
                              ? "red"
                              : "amber"
                        }
                      />
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 rounded border border-[#E6E4DF] bg-[#F8F7F4] px-3.5 py-2.5 text-[13.5px]">
                      <span className="font-semibold text-[#18181B]">{req.guestName}</span>
                      {req.roomNumber ? (
                        <span className="font-mono font-medium text-[#0F766E]">
                          Room {req.roomNumber}
                        </span>
                      ) : null}
                      {phone ? (
                        <a
                          href={`tel:${phone.replace(/[^\d+]/g, "")}`}
                          className="inline-flex items-center gap-1 font-mono font-medium text-[#0F766E] hover:underline"
                        >
                          <PhoneIcon className="h-3.5 w-3.5 shrink-0" />
                          <span>{phone}</span>
                        </a>
                      ) : null}
                      <span className="font-mono text-[12.5px] text-[#6B6A65]">
                        Sent {req.createdAt}
                      </span>
                    </div>

                    {req.notes ? (
                      <p className="text-[13.5px] text-[#52525B]">
                        <strong className="font-medium text-[#18181B]">Guest note: </strong>
                        {req.notes}
                      </p>
                    ) : null}

                    {req.status === "Pending" || req.status === "Accepted" ? (
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <input
                          type="text"
                          value={noteDraft}
                          onChange={(e) =>
                            setRentalNotes((prev) => ({
                              ...prev,
                              [req.id]: e.target.value,
                            }))
                          }
                          placeholder="Staff reply (e.g. Keys & 2 helmets ready at lobby)..."
                          aria-label={`Staff reply for ${req.id}`}
                          className={`${controlBaseClass} w-full sm:w-auto sm:min-w-[260px] sm:flex-1`}
                        />
                        {req.status === "Pending" ? (
                          <>
                            <button
                              type="button"
                              onClick={() => handleRentalDecision(req, "Accepted")}
                              className={compactPrimaryActionClass}
                            >
                              Accept Rental
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRentalDecision(req, "Rejected")}
                              className={compactDangerActionClass}
                            >
                              Decline
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleRentalDecision(req, "Completed")}
                            className={compactActionButtonClass}
                          >
                            Mark Returned
                          </button>
                        )}
                      </div>
                    ) : req.staffNote ? (
                      <p className="text-[13.5px] font-medium text-[#0F766E]">
                        Staff note: {req.staffNote}
                      </p>
                    ) : null}
                  </article>
                );
              })}
            </div>
          )}
        </section>
      ) : null}

      {tab === "rides" ? (
        <section className="rounded-md border border-[#E6E4DF] bg-white">
          {rideGuideRequests.length === 0 ? (
            <div className="p-8 text-center text-[14px] text-[#6B6A65]">
              No ride or guide requests from guests yet.
            </div>
          ) : (
            <div className="divide-y divide-[#E6E4DF]">
              {rideGuideRequests.map((tr) => {
                const stay = bookings.find((b) => b.id === tr.bookingId);
                const guestName = stay?.guestName ?? tr.bookingId;
                const roomNo = stay?.roomNumber;
                const phone = stay?.phone;
                const noteDraft = rideNotes[tr.id] ?? tr.quoteNote ?? "";

                return (
                  <article key={tr.id} className="space-y-3 p-4 sm:p-5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="text-[16px] font-semibold text-[#18181B]">
                            {tr.service}
                          </h2>
                          <span className="rounded border border-[#E6E4DF] bg-[#F8F7F4] px-2 py-0.5 font-mono text-[12px] font-medium text-[#52525B]">
                            {tr.pax} {tr.pax === 1 ? "guest" : "guests"}
                          </span>
                        </div>
                        <p className="mt-1 font-mono text-[13px] text-[#6B6A65]">
                          Date {formatCompactDate(tr.travelDate, settings.calendarMode)}
                        </p>
                      </div>

                      <StatusBadge
                        label={tr.status}
                        tone={
                          tr.status === "Confirmed"
                            ? "green"
                            : tr.status === "Declined"
                              ? "red"
                              : "amber"
                        }
                      />
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 rounded border border-[#E6E4DF] bg-[#F8F7F4] px-3.5 py-2.5 text-[13.5px]">
                      <span className="font-semibold text-[#18181B]">{guestName}</span>
                      {roomNo ? (
                        <span className="font-mono font-medium text-[#0F766E]">
                          Room {roomNo}
                        </span>
                      ) : null}
                      {phone ? (
                        <a
                          href={`tel:${phone.replace(/[^\d+]/g, "")}`}
                          className="inline-flex items-center gap-1 font-mono font-medium text-[#0F766E] hover:underline"
                        >
                          <PhoneIcon className="h-3.5 w-3.5 shrink-0" />
                          <span>{phone}</span>
                        </a>
                      ) : null}
                    </div>

                    {tr.notes ? (
                      <p className="text-[13.5px] text-[#52525B]">
                        <strong className="font-medium text-[#18181B]">Guest details: </strong>
                        {tr.notes}
                      </p>
                    ) : null}

                    {tr.status === "Requested" || tr.status === "Quoted" ? (
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <input
                          type="text"
                          value={noteDraft}
                          onChange={(e) =>
                            setRideNotes((prev) => ({
                              ...prev,
                              [tr.id]: e.target.value,
                            }))
                          }
                          placeholder="Confirmation / driver or guide details..."
                          aria-label={`Confirmation note for ${tr.service}`}
                          className={`${controlBaseClass} w-full sm:w-auto sm:min-w-[260px] sm:flex-1`}
                        />
                        <button
                          type="button"
                          onClick={() => handleRideGuideDecision(tr, "Confirmed")}
                          className={compactPrimaryActionClass}
                        >
                          Accept &amp; Confirm
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRideGuideDecision(tr, "Declined")}
                          className={compactDangerActionClass}
                        >
                          Decline
                        </button>
                      </div>
                    ) : tr.quoteNote ? (
                      <p className="text-[13.5px] font-medium text-[#0F766E]">
                        Confirmation note: {tr.quoteNote}
                      </p>
                    ) : null}
                  </article>
                );
              })}
            </div>
          )}
        </section>
      ) : null}
    </div>
  );
}

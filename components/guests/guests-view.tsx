"use client";

import { useMemo, useState } from "react";
import { BookingDrawer } from "@/components/bookings/booking-drawer";
import { StayBoard } from "@/components/front-desk/stay-board";
import {
  compactPrimaryActionClass,
  controlBaseClass,
  NoticeBanner,
  SearchParamTabSync,
  TabStrip,
} from "@/components/ui/form-field";
import { PageHeader } from "@/components/ui/page-header";
import { StatusBadge } from "@/components/ui/status-badge";
import { guestActions, useGuestPortalStore } from "@/lib/guest-store";
import { hotelActions, useHotelStore } from "@/lib/hotel-store";
import type { Booking } from "@/lib/types";

const GUEST_TABS = ["directory", "feedback"] as const;
type GuestTab = (typeof GUEST_TABS)[number];

export function GuestsView() {
  const {
    bookings,
    rooms,
    kitchenTickets,
    maintenanceTickets,
    settings,
    today,
  } = useHotelStore();
  const guestPortal = useGuestPortalStore();

  const [tab, setTab] = useState<GuestTab>("directory");
  const [notice, setNotice] = useState("");
  const [bookingDrawerOpen, setBookingDrawerOpen] = useState(false);
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [recoveryNotes, setRecoveryNotes] = useState<Record<string, string>>({});

  const openFeedbackCount = guestPortal.feedbackEntries.filter(
    (f) => f.dutyManagerAlerted || !f.resolved,
  ).length;

  const stayBoardCount = useMemo(
    () =>
      bookings.filter(
        (b) =>
          b.bookingStatus === "Checked-In" ||
          (b.bookingStatus === "Checked-Out" && b.paymentStatus !== "Paid") ||
          b.bookingStatus === "Confirmed",
      ).length,
    [bookings],
  );

  return (
    <div className="grid grid-cols-1 gap-4">
      <SearchParamTabSync validTabs={GUEST_TABS} onSync={setTab} />
      <PageHeader title="Guests" />

      <NoticeBanner message={notice} onDismiss={() => setNotice("")} />

      <TabStrip
        tabs={[
          { key: "directory", label: "Stay Board", badge: stayBoardCount },
          {
            key: "feedback",
            label: "Guest Feedback",
            badge: openFeedbackCount > 0 ? openFeedbackCount : undefined,
          },
        ]}
        activeKey={tab}
        onChange={setTab}
      />

      {tab === "directory" ? (
        <StayBoard
          today={today}
          defaultCheckInTime={settings.defaultCheckInTime}
          calendarMode={settings.calendarMode}
          bookings={bookings}
          rooms={rooms}
          kitchenTickets={kitchenTickets}
          maintenanceTickets={maintenanceTickets}
          guestPortal={guestPortal}
          onCheckIn={(booking) => {
            hotelActions.checkInBooking(booking.id);
            setNotice(`Checked in ${booking.guestName} to Room #${booking.roomNumber}.`);
          }}
          onSelectBooking={(booking) => {
            setSelectedBooking(booking);
            setBookingDrawerOpen(true);
          }}
        />
      ) : null}

      {tab === "feedback" ? (
        <section className="rounded-md border border-[#E6E4DF] bg-white p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E6E4DF] pb-2.5">
            <h2 className="text-[16.5px] font-semibold text-[#18181B]">
              Guest Feedback &amp; Follow-Up
            </h2>
            <span className="font-mono text-[13.5px] text-[#6B6A65]">
              {guestPortal.feedbackEntries.length} responses
            </span>
          </div>

          {guestPortal.feedbackEntries.length === 0 ? (
            <p className="py-8 text-center text-[14px] text-[#6B6A65]">
              No guest feedback submitted yet.
            </p>
          ) : (
            <div className="divide-y divide-[#E6E4DF]">
              {guestPortal.feedbackEntries.map((entry) => {
                const stay = bookings.find((b) => b.id === entry.bookingId);
                const noteDraft = recoveryNotes[entry.id] ?? entry.resolvedNote ?? "";
                return (
                  <div
                    key={entry.id}
                    className={`py-3 ${
                      entry.dutyManagerAlerted ? "border-l-2 border-[#DC2626] pl-3" : ""
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[14px] font-medium text-[#18181B]">
                          {stay?.guestName ?? entry.bookingId}
                        </span>
                        <span className="font-mono text-[14px] text-[#6B6A65]">
                          Rm {stay?.roomNumber ?? "—"}
                        </span>
                        <StatusBadge
                          label={`${entry.rating} / 5`}
                          tone={entry.rating <= 3 ? "red" : "green"}
                        />
                        {entry.resolved ? (
                          <StatusBadge label="Resolved" tone="green" />
                        ) : entry.dutyManagerAlerted ? (
                          <StatusBadge label="Needs Follow-Up" tone="red" />
                        ) : null}
                      </div>
                      <span className="font-mono text-[13.5px] tabular-nums text-[#6B6A65]">
                        {entry.createdAt}
                      </span>
                    </div>

                    <p className="mt-1 text-[14px] text-[#18181B]">
                      {entry.comment || "No written comment"}
                    </p>

                    {!entry.resolved ? (
                      <div className="mt-2.5 flex flex-wrap items-center gap-2">
                        <input
                          type="text"
                          value={noteDraft}
                          onChange={(e) =>
                            setRecoveryNotes((prev) => ({
                              ...prev,
                              [entry.id]: e.target.value,
                            }))
                          }
                          placeholder="What action was taken..."
                          className={`${controlBaseClass} w-full sm:w-auto sm:min-w-[240px] sm:flex-1`}
                        />
                        <button
                          type="button"
                          onClick={() =>
                            guestActions.resolveFeedbackEntry(entry.id, noteDraft)
                          }
                          className={compactPrimaryActionClass}
                        >
                          Mark Resolved
                        </button>
                      </div>
                    ) : entry.resolvedNote ? (
                      <p className="mt-1 text-[14px] font-medium text-[#0F766E]">
                        Staff reply: {entry.resolvedNote}
                      </p>
                    ) : null}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      ) : null}

      <BookingDrawer
        open={bookingDrawerOpen}
        booking={selectedBooking}
        onClose={() => setBookingDrawerOpen(false)}
      />
    </div>
  );
}

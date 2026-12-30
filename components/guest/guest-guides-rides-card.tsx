"use client";

import { useMemo, useState, type FormEvent } from "react";
import { BikeRideIcon, MapPinIcon } from "./guest-icons";
import { useActiveGuestContext } from "./use-active-guest";
import {
  controlBaseClass,
  FormField,
  NoticeBanner,
  primaryButtonClass,
} from "@/components/ui/form-field";
import { StatusBadge } from "@/components/ui/status-badge";
import { guestActions } from "@/lib/guest-store";

type RequestCategory = "ride" | "guide";

const RIDE_OPTIONS = [
  "Hotel Car / Airport Drop-off",
  "Taxi to Town / Market",
  "E-Rickshaw / Short Ride",
  "Private Car with Driver",
] as const;

const GUIDE_OPTIONS = [
  "Local Village Walk Guide",
  "Guided Cycling Tour",
  "Nature & Birdwatching Guide",
  "Cultural & Temple Visit Guide",
] as const;

const TIME_WINDOWS = [
  "Morning (09:00)",
  "Midday (12:00)",
  "Afternoon (15:00)",
  "Evening (18:00)",
  "Flexible",
] as const;

export function GuestGuidesRidesCard({
  className = "",
}: {
  className?: string;
}) {
  const { hotel, portal, booking } = useActiveGuestContext();
  const [category, setCategory] = useState<RequestCategory>("ride");
  const [service, setService] = useState<string>(RIDE_OPTIONS[0]);
  const [travelDate, setTravelDate] = useState(hotel.today);
  const [preferredTime, setPreferredTime] = useState<string>(TIME_WINDOWS[0]);
  const [guests, setGuests] = useState("2");
  const [notes, setNotes] = useState("");
  const [notice, setNotice] = useState("");

  const options = category === "ride" ? RIDE_OPTIONS : GUIDE_OPTIONS;
  const activeBookingId = booking?.id ?? "GUEST-INQUIRY";

  const myRequests = useMemo(() => {
    if (!booking) return portal.travelInquiries;
    return portal.travelInquiries.filter((t) => t.bookingId === booking.id);
  }, [booking, portal.travelInquiries]);

  function switchCategory(next: RequestCategory) {
    setCategory(next);
    setService(next === "ride" ? RIDE_OPTIONS[0] : GUIDE_OPTIONS[0]);
  }

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const prefix = category === "ride" ? "Ride" : "Guide";
    const serviceLabel = `${prefix}: ${service}`;
    const noteSummary = [
      `Time: ${preferredTime}`,
      notes.trim() || "Please confirm availability & rate with reception",
    ].join(" · ");

    guestActions.submitTravelInquiry({
      bookingId: activeBookingId,
      service: serviceLabel,
      travelDate,
      pax: Math.max(1, Number(guests) || 1),
      notes: noteSummary,
    });

    setNotes("");
    setNotice(
      `${prefix} request sent to reception for ${travelDate} (${preferredTime}). We will confirm availability shortly.`,
    );
  }

  return (
    <section
      className={`rounded-lg border border-[#E6E4DF] bg-white p-5 sm:p-6 ${className}`.trim()}
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E6E4DF] pb-4">
        <div className="min-w-0">
          <h2 className="text-[16.5px] font-semibold text-[#18181B]">
            Ask for a Guide or Ride
          </h2>
          <p className="mt-0.5 text-[13.5px] text-[#6B6A65]">
            Request a local guide for nearby visits or a ride from the hotel desk.
          </p>
        </div>

        <div
          className="inline-flex rounded-md border border-[#E6E4DF] bg-[#F8F7F4] p-0.5"
          role="tablist"
          aria-label="Guide or ride category"
        >
          <button
            type="button"
            role="tab"
            aria-selected={category === "ride"}
            onClick={() => switchCategory("ride")}
            className={`inline-flex items-center gap-1.5 rounded px-3.5 py-1.5 text-[13.5px] font-medium transition-colors ${
              category === "ride"
                ? "bg-[#0F766E] text-white"
                : "text-[#6B6A65] hover:text-[#18181B]"
            }`}
          >
            <BikeRideIcon className="h-4 w-4" />
            <span>Rides</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={category === "guide"}
            onClick={() => switchCategory("guide")}
            className={`inline-flex items-center gap-1.5 rounded px-3.5 py-1.5 text-[13.5px] font-medium transition-colors ${
              category === "guide"
                ? "bg-[#0F766E] text-white"
                : "text-[#6B6A65] hover:text-[#18181B]"
            }`}
          >
            <MapPinIcon className="h-4 w-4" />
            <span>Guides</span>
          </button>
        </div>
      </div>

      {notice ? (
        <div className="mt-4">
          <NoticeBanner message={notice} onDismiss={() => setNotice("")} />
        </div>
      ) : null}

      <div className="mt-4 grid grid-cols-1 gap-5 lg:grid-cols-12">
        <form onSubmit={handleSubmit} className="space-y-3.5 lg:col-span-7">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <FormField
              label={category === "ride" ? "Ride Type" : "Guide Type"}
              htmlFor="guest-guide-ride-service"
            >
              <select
                id="guest-guide-ride-service"
                value={service}
                onChange={(e) => setService(e.target.value)}
                className={`${controlBaseClass} select-chevron`}
              >
                {options.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </FormField>

            <FormField label="Date" htmlFor="guest-guide-ride-date">
              <input
                id="guest-guide-ride-date"
                type="date"
                value={travelDate}
                onChange={(e) => setTravelDate(e.target.value)}
                className={`${controlBaseClass} font-mono`}
              />
            </FormField>

            <FormField label="Preferred Time" htmlFor="guest-guide-ride-time">
              <select
                id="guest-guide-ride-time"
                value={preferredTime}
                onChange={(e) => setPreferredTime(e.target.value)}
                className={`${controlBaseClass} select-chevron`}
              >
                {TIME_WINDOWS.map((slot) => (
                  <option key={slot} value={slot}>
                    {slot}
                  </option>
                ))}
              </select>
            </FormField>

            <FormField label="Guests" htmlFor="guest-guide-ride-guests">
              <input
                id="guest-guide-ride-guests"
                type="number"
                min={1}
                max={12}
                value={guests}
                onChange={(e) => setGuests(e.target.value)}
                className={`${controlBaseClass} font-mono`}
              />
            </FormField>
          </div>

          <FormField
            label={category === "ride" ? "Pickup / Destination" : "Language / Visit Note"}
            htmlFor="guest-guide-ride-notes"
          >
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                id="guest-guide-ride-notes"
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={
                  category === "ride"
                    ? "e.g. Pickup at front gate, going to town market"
                    : "e.g. English-speaking guide, half-day village walk"
                }
                className={`${controlBaseClass} min-w-0 flex-1`}
              />
              <button type="submit" className={`${primaryButtonClass} shrink-0 justify-center`}>
                {category === "ride" ? "Request Ride" : "Request Guide"}
              </button>
            </div>
          </FormField>
        </form>

        <div className="rounded-md border border-[#E6E4DF] bg-[#F8F7F4] p-4 lg:col-span-5">
          <h3 className="border-b border-[#E6E4DF] pb-2 text-[14px] font-semibold text-[#18181B]">
            Your Guide &amp; Ride Requests ({myRequests.length})
          </h3>
          {myRequests.length === 0 ? (
            <p className="py-5 text-[13.5px] text-[#6B6A65]">
              No guide or ride requests yet.
            </p>
          ) : (
            <div className="mt-1 divide-y divide-[#E6E4DF]">
              {myRequests.slice(0, 4).map((tr) => (
                <div
                  key={tr.id}
                  className="flex items-start justify-between gap-2 py-2.5 text-[13px] last:pb-0"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium text-[#18181B]">
                      {tr.service} · {tr.pax} {tr.pax === 1 ? "guest" : "guests"}
                    </p>
                    <p className="mt-0.5 truncate font-mono text-[12px] text-[#6B6A65]">
                      {tr.travelDate} · {tr.notes}
                    </p>
                    {tr.quoteNote ? (
                      <p className="mt-0.5 text-[12.5px] font-medium text-[#0F766E]">
                        Reception: {tr.quoteNote}
                      </p>
                    ) : null}
                  </div>
                  <StatusBadge
                    label={tr.status}
                    tone={
                      tr.status === "Confirmed"
                        ? "green"
                        : tr.status === "Declined"
                          ? "red"
                          : "blue"
                    }
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

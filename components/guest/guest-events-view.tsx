"use client";

import { useState } from "react";
import Link from "next/link";
import { useActiveGuestContext } from "./use-active-guest";
import { PageHeader } from "@/components/ui/page-header";
import {
  compactActionButtonClass,
  NoticeBanner,
  primaryButtonClass,
} from "@/components/ui/form-field";
import { StatusBadge } from "@/components/ui/status-badge";
import { GUEST_EXPERIENCES, WHATS_ON_EVENTS, guestActions } from "@/lib/guest-store";
import { formatShortDate } from "@/lib/hotel-utils";

const EVENT_CARDS = [
  ...WHATS_ON_EVENTS.map((event) => ({
    ...event,
    facilityType: event.title.includes("Yoga")
      ? ("Yoga & Wellness" as const)
      : event.title.includes("Farm")
        ? ("Farm Tour" as const)
        : ("Party Area" as const),
  })),
  ...GUEST_EXPERIENCES.map((experience) => ({
    time: experience.hours,
    venue: "Green Haven",
    tag: "Experience",
    title: experience.title,
    description: experience.description,
    image: experience.image,
    facilityType: experience.facilityType,
  })),
];

export function GuestEventsView() {
  const { hotel, portal, booking } = useActiveGuestContext();
  const [notice, setNotice] = useState("");
  const booked = portal.facilityBookings.filter(
    (item) =>
      item.bookingId === booking?.id &&
      (item.providerOrNote.startsWith("Guest event:") ||
        item.providerOrNote === "Added during room booking."),
  );
  const bookedTitles = new Set(booked.map((item) => item.title));
  const available = EVENT_CARDS.filter((event) => !bookedTitles.has(event.title));

  function bookEvent(event: (typeof EVENT_CARDS)[number]) {
    if (!booking) return;
    guestActions.addFacilityBooking({
      bookingId: booking.id,
      guestName: booking.guestName,
      roomNumber: booking.roomNumber,
      facilityType: event.facilityType,
      title: event.title,
      date: hotel.today,
      timeSlot: event.time.split("–")[0].trim(),
      guests: booking.adults + booking.children,
      providerOrNote: `Guest event: ${event.venue}`,
      feeNpr: 0,
    });
    setNotice(`${event.title} added to your stay.`);
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Events & Experiences"
        description={booking ? `Room ${booking.roomNumber} · Today's property schedule` : "Daily property schedule"}
        actions={
          <Link href="/guest/external-events" className={compactActionButtonClass}>
            External Events Near Hotel →
          </Link>
        }
      />

      <NoticeBanner message={notice} onDismiss={() => setNotice("")} />

      {booked.length > 0 ? (
        <section aria-label="Your booked events" className="space-y-2.5">
          <h2 className="text-[14.5px] font-semibold text-[#18181B]">Your scheduled events</h2>
          <div className="divide-y divide-[#E6E4DF] overflow-hidden rounded-md border border-[#E6E4DF] bg-white">
            {booked.map((item) => (
              <article
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
              >
                <div className="min-w-0 flex-1">
                  <h3 className="text-[14px] font-semibold text-[#18181B]">{item.title}</h3>
                  <p className="mt-0.5 text-[12.5px] text-[#6B6A65]">
                    <span className="font-mono">{item.timeSlot}</span> ·{" "}
                    {item.providerOrNote === "Added during room booking."
                      ? item.facilityType
                      : item.providerOrNote.replace("Guest event: ", "")}{" "}
                    ·{" "}
                    <span className="font-mono tabular-nums">
                      {formatShortDate(item.date, hotel.settings.calendarMode)}
                    </span>
                  </p>
                </div>
                <StatusBadge label="Booked" tone="green" />
              </article>
            ))}
          </div>
        </section>
      ) : null}

      <section aria-label="Available events" className="space-y-3">
        <h2 className="text-[14.5px] font-semibold text-[#18181B]">Available experiences</h2>
        {available.length ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {available.map((event) => (
              <article
                key={event.title}
                className="flex flex-col overflow-hidden rounded-md border border-[#E6E4DF] bg-white"
              >
                <div className="relative h-44 bg-[#F8F7F4]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={event.image}
                    alt={event.title}
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                  <span className="absolute bottom-2.5 left-2.5 rounded border border-[#E6E4DF] bg-white/95 px-2.5 py-0.5 font-mono text-[12px] font-semibold text-[#18181B]">
                    {event.time}
                  </span>
                </div>
                <div className="flex flex-1 flex-col justify-between gap-3 p-4">
                  <div className="space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-[15px] font-semibold leading-snug text-[#18181B]">
                        {event.title}
                      </h3>
                      <span className="shrink-0 text-[12px] font-medium text-[#6B6A65]">
                        {event.tag}
                      </span>
                    </div>
                    <p className="text-[13px] leading-relaxed text-[#6B6A65]">
                      {event.description}
                    </p>
                  </div>
                  <div className="flex items-center justify-between gap-3 border-t border-[#E6E4DF] pt-3">
                    <span className="text-[12.5px] font-medium text-[#6B6A65]">{event.venue}</span>
                    <button
                      type="button"
                      onClick={() => bookEvent(event)}
                      className={primaryButtonClass}
                    >
                      Book event
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <p className="rounded-md border border-[#E6E4DF] bg-white p-5 text-[13.5px] text-[#6B6A65]">
            You’ve booked all events available today.
          </p>
        )}
      </section>
    </div>
  );
}

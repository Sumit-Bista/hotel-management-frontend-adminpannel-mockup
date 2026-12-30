"use client";

import { useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { MapPinIcon } from "./guest-icons";
import { useActiveGuestContext } from "./use-active-guest";
import {
  compactActionButtonClass,
  controlBaseClass,
  FormField,
  NoticeBanner,
  primaryButtonClass,
  secondaryButtonClass,
  selectBaseClass,
} from "@/components/ui/form-field";
import { PageHeader } from "@/components/ui/page-header";
import { StatusBadge } from "@/components/ui/status-badge";
import { guestActions } from "@/lib/guest-store";
import type { GuestExternalEventRequest } from "@/lib/guest-types";
import { addDaysISO, formatShortDate } from "@/lib/hotel-utils";

type ExternalCategory =
  | "All"
  | "Concerts"
  | "Puja & Cultural"
  | "Tournaments"
  | "Fairs & Markets";

interface ExternalEventItem {
  id: string;
  category: Exclude<ExternalCategory, "All">;
  title: string;
  dayOffset: number;
  time: string;
  venue: string;
  distance: string;
  entryInfo: string;
  description: string;
  image: string;
}

const EXTERNAL_EVENTS: ExternalEventItem[] = [
  {
    id: "EXT-CONCERT-1",
    category: "Concerts",
    title: "Terai Folk & Acoustic Night",
    dayOffset: 0,
    time: "18:30 – 21:30",
    venue: "Lalbandi Open Amphitheatre",
    distance: "2.4 km · 10 min drive",
    entryInfo: "NPR 500 at gate",
    description:
      "Outdoor evening concert featuring local acoustic bands, bansuri flute ensembles, and food stalls near town center.",
    image:
      "https://images.unsplash.com/photo-1501281668745-f7f57925c3b4?auto=format&fit=crop&w=1000&q=80",
  },
  {
    id: "EXT-PUJA-1",
    category: "Puja & Cultural",
    title: "Bagmati Evening Maha Aarti & Puja",
    dayOffset: 0,
    time: "17:45 – 19:00",
    venue: "Bagmati Riverside Ghat",
    distance: "5.5 km · 15 min drive",
    entryInfo: "Open entry",
    description:
      "Traditional sunset oil-lamp aarti, Sanskrit chanting, and temple prasad ceremony along the river steps.",
    image:
      "https://images.unsplash.com/photo-1561361513-2d000a50f0dc?auto=format&fit=crop&w=1000&q=80",
  },
  {
    id: "EXT-GAME-1",
    category: "Tournaments",
    title: "Sarlahi Inter-Club Football Cup",
    dayOffset: 1,
    time: "14:00 – 16:30",
    venue: "Lalbandi Stadium Grounds",
    distance: "2.1 km · 8 min drive",
    entryInfo: "NPR 150 spectator pass",
    description:
      "Regional knockout football quarterfinal match with covered seating and local refreshments.",
    image:
      "https://images.unsplash.com/photo-1574629810360-7efbbe195018?auto=format&fit=crop&w=1000&q=80",
  },
  {
    id: "EXT-PUJA-2",
    category: "Puja & Cultural",
    title: "Morning Rudri Puja & Temple Darshan",
    dayOffset: 1,
    time: "07:30 – 09:30",
    venue: "Chure Foothill Shiva Shrine",
    distance: "3.8 km · 12 min drive",
    entryInfo: "Complimentary · Prasad served",
    description:
      "Peaceful morning temple puja surrounded by sal forest foothills, flower offerings, and quiet meditation courtyard.",
    image:
      "https://images.unsplash.com/photo-1544735716-392fe2489ffa?auto=format&fit=crop&w=1000&q=80",
  },
  {
    id: "EXT-GAME-2",
    category: "Tournaments",
    title: "District Badminton & Table Tennis Open",
    dayOffset: 2,
    time: "16:00 – 20:00",
    venue: "Community Sports Covered Hall",
    distance: "1.8 km · 6 min drive",
    entryInfo: "Free spectator entry",
    description:
      "Indoor evening singles and doubles championship matches open to visiting guests and local players.",
    image:
      "https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?auto=format&fit=crop&w=1000&q=80",
  },
  {
    id: "EXT-FAIR-1",
    category: "Fairs & Markets",
    title: "Weekly Haat Bazaar & Mithila Craft Mela",
    dayOffset: 2,
    time: "10:00 – 17:00",
    venue: "Central Chowk Market Square",
    distance: "3.0 km · 10 min drive",
    entryInfo: "Free entry",
    description:
      "Lively neighborhood market with handwoven baskets, Mithila paintings, pottery, local sweets, and live folk music.",
    image:
      "https://images.unsplash.com/photo-1488459716781-31db52582fe9?auto=format&fit=crop&w=1000&q=80",
  },
];

const CATEGORIES: ExternalCategory[] = [
  "All",
  "Concerts",
  "Puja & Cultural",
  "Tournaments",
  "Fairs & Markets",
];

export function GuestExternalEventsView() {
  const { hotel, portal, booking } = useActiveGuestContext();
  const [category, setCategory] = useState<ExternalCategory>("All");
  const [showCustomForm, setShowCustomForm] = useState(false);
  const [customTitle, setCustomTitle] = useState("");
  const [customCategory, setCustomCategory] =
    useState<GuestExternalEventRequest["category"]>("Concerts");
  const [customVenue, setCustomVenue] = useState("");
  const [customDate, setCustomDate] = useState(hotel.today);
  const [customTime, setCustomTime] = useState("18:00");
  const [customGuests, setCustomGuests] = useState(
    String(booking ? booking.adults + booking.children : 2),
  );
  const [customType, setCustomType] =
    useState<GuestExternalEventRequest["requestType"]>("Tickets & Shuttle");
  const [customNotes, setCustomNotes] = useState("");
  const [notice, setNotice] = useState("");

  const visibleEvents = useMemo(
    () =>
      category === "All"
        ? EXTERNAL_EVENTS
        : EXTERNAL_EVENTS.filter((event) => event.category === category),
    [category],
  );

  const myExternalRequests = useMemo(() => {
    const list = portal.externalEventRequests ?? [];
    if (!booking) return list;
    return list.filter((r) => r.bookingId === booking.id);
  }, [booking, portal.externalEventRequests]);

  function requestListedEvent(event: ExternalEventItem, eventDate: string) {
    if (!booking) return;
    guestActions.requestExternalEvent({
      bookingId: booking.id,
      guestName: booking.guestName,
      roomNumber: booking.roomNumber,
      phone: booking.phone,
      eventTitle: event.title,
      category: event.category,
      venue: `${event.venue} (${event.distance})`,
      eventDate,
      eventTime: event.time,
      guests: booking.adults + booking.children,
      requestType: event.entryInfo.toLowerCase().includes("npr")
        ? "Tickets & Shuttle"
        : "Shuttle / Taxi",
      notes: `Requesting front desk assistance for ${event.title} (${event.entryInfo}).`,
    });
    setNotice(
      `External event request sent to reception for ${event.title}.`,
    );
  }

  function handleCustomSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!booking || !customTitle.trim()) return;
    guestActions.requestExternalEvent({
      bookingId: booking.id,
      guestName: booking.guestName,
      roomNumber: booking.roomNumber,
      phone: booking.phone,
      eventTitle: customTitle.trim(),
      category: customCategory,
      venue: customVenue.trim() || "Nearby venue",
      eventDate: customDate,
      eventTime: customTime,
      guests: Math.max(1, Number(customGuests) || 1),
      requestType: customType,
      notes: customNotes.trim() || "Requested from Guest Portal.",
    });
    setNotice(`Sent request for "${customTitle.trim()}" to reception.`);
    setCustomTitle("");
    setCustomVenue("");
    setCustomNotes("");
    setShowCustomForm(false);
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="External Events Near Hotel"
        description="Concerts, temple pujas, local game tournaments, and neighborhood fairs happening nearby."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {booking ? (
              <button
                type="button"
                onClick={() => setShowCustomForm((v) => !v)}
                className={primaryButtonClass}
              >
                {showCustomForm ? "Close Request Form" : "Request Custom Event"}
              </button>
            ) : null}
            <Link href="/guest/markets" className={compactActionButtonClass}>
              Book Local Ride →
            </Link>
          </div>
        }
      />

      <NoticeBanner message={notice} onDismiss={() => setNotice("")} />

      {showCustomForm && booking ? (
        <form
          onSubmit={handleCustomSubmit}
          className="space-y-4 rounded-md border border-[#E6E4DF] bg-white p-4 sm:p-5"
        >
          <div className="border-b border-[#E6E4DF] pb-2.5">
            <h2 className="text-[15.5px] font-semibold text-[#18181B]">
              Request Tickets, Transport or Event Help
            </h2>
            <p className="mt-0.5 text-[13px] text-[#6B6A65]">
              Looking for another concert, puja ceremony, or sports tournament? Send the details to reception.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <FormField label="Event Name" htmlFor="ext-custom-title" required>
              <input
                id="ext-custom-title"
                required
                value={customTitle}
                onChange={(e) => setCustomTitle(e.target.value)}
                placeholder="e.g. Live Concert / Temple Puja"
                className={controlBaseClass}
              />
            </FormField>

            <FormField label="Category" htmlFor="ext-custom-cat">
              <select
                id="ext-custom-cat"
                value={customCategory}
                onChange={(e) =>
                  setCustomCategory(
                    e.target.value as GuestExternalEventRequest["category"],
                  )
                }
                className={selectBaseClass}
              >
                <option value="Concerts">Concerts</option>
                <option value="Puja & Cultural">Puja &amp; Cultural</option>
                <option value="Tournaments">Tournaments</option>
                <option value="Fairs & Markets">Fairs &amp; Markets</option>
                <option value="Other">Other</option>
              </select>
            </FormField>

            <FormField label="Venue / Area" htmlFor="ext-custom-venue">
              <input
                id="ext-custom-venue"
                value={customVenue}
                onChange={(e) => setCustomVenue(e.target.value)}
                placeholder="Venue or neighborhood"
                className={controlBaseClass}
              />
            </FormField>

            <FormField label="Date" htmlFor="ext-custom-date">
              <input
                id="ext-custom-date"
                type="date"
                value={customDate}
                onChange={(e) => setCustomDate(e.target.value)}
                className={controlBaseClass}
              />
            </FormField>

            <FormField label="Time" htmlFor="ext-custom-time">
              <input
                id="ext-custom-time"
                type="time"
                value={customTime}
                onChange={(e) => setCustomTime(e.target.value)}
                className={controlBaseClass}
              />
            </FormField>

            <FormField label="What Do You Need?" htmlFor="ext-custom-type">
              <select
                id="ext-custom-type"
                value={customType}
                onChange={(e) =>
                  setCustomType(
                    e.target.value as GuestExternalEventRequest["requestType"],
                  )
                }
                className={selectBaseClass}
              >
                <option value="Tickets & Shuttle">Tickets &amp; Shuttle</option>
                <option value="Shuttle / Taxi">Shuttle / Taxi</option>
                <option value="Schedule Info">Schedule Info</option>
                <option value="Custom Event">Other Assistance</option>
              </select>
            </FormField>

            <FormField label="Guests" htmlFor="ext-custom-guests">
              <input
                id="ext-custom-guests"
                type="number"
                min="1"
                max="12"
                value={customGuests}
                onChange={(e) => setCustomGuests(e.target.value)}
                className={controlBaseClass}
              />
            </FormField>

            <FormField
              label="Notes"
              htmlFor="ext-custom-notes"
              className="sm:col-span-2"
            >
              <input
                id="ext-custom-notes"
                value={customNotes}
                onChange={(e) => setCustomNotes(e.target.value)}
                placeholder="Pickup time, ticket count, or seating details..."
                className={controlBaseClass}
              />
            </FormField>
          </div>

          <div className="flex flex-wrap justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowCustomForm(false)}
              className={secondaryButtonClass}
            >
              Cancel
            </button>
            <button type="submit" className={primaryButtonClass}>
              Send Request to Desk
            </button>
          </div>
        </form>
      ) : null}

      {myExternalRequests.length > 0 ? (
        <section aria-label="Your external event requests" className="space-y-2.5">
          <h2 className="text-[14.5px] font-semibold text-[#18181B]">
            Your External Event Requests
          </h2>
          <div className="divide-y divide-[#E6E4DF] overflow-hidden rounded-md border border-[#E6E4DF] bg-white">
            {myExternalRequests.map((req) => (
              <div
                key={req.id}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[14px] font-semibold text-[#18181B]">
                      {req.eventTitle}
                    </span>
                    <span className="text-[12.5px] font-medium text-[#6B6A65]">
                      · {req.requestType}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[12.5px] text-[#6B6A65]">
                    {req.venue} ·{" "}
                    <span className="font-mono tabular-nums">
                      {formatShortDate(req.eventDate, hotel.settings.calendarMode)} · {req.eventTime}
                    </span>{" "}
                    · {req.guests} {req.guests === 1 ? "guest" : "guests"}
                  </p>
                  {req.staffNote ? (
                    <p className="mt-1 text-[13px] font-medium text-[#0F766E]">
                      Desk update: {req.staffNote}
                    </p>
                  ) : null}
                </div>
                <StatusBadge
                  label={req.status}
                  tone={
                    req.status === "Confirmed" || req.status === "Completed"
                      ? "green"
                      : req.status === "Declined"
                        ? "red"
                        : "amber"
                  }
                />
              </div>
            ))}
          </div>
        </section>
      ) : null}

      <div
        role="tablist"
        aria-label="Filter external events by category"
        className="flex flex-wrap gap-1.5"
      >
        {CATEGORIES.map((item) => {
          const active = category === item;
          return (
            <button
              key={item}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setCategory(item)}
              className={`rounded-md border px-3 py-1.5 text-[13.5px] font-medium transition-colors ${
                active
                  ? "border-[#0F766E] bg-[#0F766E] text-white"
                  : "border-[#E6E4DF] bg-white text-[#18181B] hover:border-[#D5D2CA]"
              }`}
            >
              {item}
            </button>
          );
        })}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {visibleEvents.map((event) => {
          const eventDate = addDaysISO(hotel.today, event.dayOffset);
          const matchedReq = myExternalRequests.find(
            (req) =>
              req.eventTitle === event.title && req.status !== "Declined",
          );

          return (
            <article
              key={event.id}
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
                <span className="absolute top-2.5 left-2.5 rounded border border-[#E6E4DF] bg-white/95 px-2.5 py-0.5 text-[12px] font-semibold text-[#18181B]">
                  {event.category}
                </span>
                <span className="absolute bottom-2.5 left-2.5 rounded border border-[#E6E4DF] bg-white/95 px-2.5 py-0.5 font-mono text-[12px] font-semibold text-[#18181B]">
                  {event.dayOffset === 0
                    ? "Today"
                    : formatShortDate(eventDate, hotel.settings.calendarMode)}{" "}
                  · {event.time}
                </span>
              </div>

              <div className="flex flex-1 flex-col justify-between gap-3 p-4">
                <div className="space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="text-[15.5px] font-semibold leading-snug text-[#18181B]">
                      {event.title}
                    </h2>
                  </div>

                  <p className="flex items-center gap-1.5 text-[12.5px] font-medium text-[#0F766E]">
                    <MapPinIcon className="h-3.5 w-3.5 shrink-0" />
                    <span>
                      {event.venue} · <span className="font-mono">{event.distance}</span>
                    </span>
                  </p>

                  <p className="text-[13px] leading-relaxed text-[#6B6A65]">
                    {event.description}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E6E4DF] pt-3">
                  <span className="font-mono text-[12.5px] font-medium text-[#52525B]">
                    {event.entryInfo}
                  </span>

                  {matchedReq ? (
                    <StatusBadge
                      label={
                        matchedReq.status === "Pending"
                          ? "Requested"
                          : matchedReq.status
                      }
                      tone={
                        matchedReq.status === "Confirmed" ||
                        matchedReq.status === "Completed"
                          ? "green"
                          : "amber"
                      }
                    />
                  ) : booking ? (
                    <button
                      type="button"
                      onClick={() => requestListedEvent(event, eventDate)}
                      className={primaryButtonClass}
                    >
                      Request Taxi / Tickets
                    </button>
                  ) : null}
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}

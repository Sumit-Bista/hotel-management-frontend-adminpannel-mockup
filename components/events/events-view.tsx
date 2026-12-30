"use client";

import { useMemo, useState } from "react";
import { PhoneIcon } from "@/components/icons";
import {
  compactActionButtonClass,
  compactDangerActionClass,
  compactPrimaryActionClass,
  controlBaseClass,
  NoticeBanner,
  primaryButtonClass,
  SearchParamTabSync,
  selectBaseClass,
  TabStrip,
} from "@/components/ui/form-field";
import { PageHeader } from "@/components/ui/page-header";
import { StatusBadge } from "@/components/ui/status-badge";
import {
  GUEST_EXPERIENCES,
  WHATS_ON_EVENTS,
  guestActions,
  useGuestPortalStore,
} from "@/lib/guest-store";
import type {
  GuestExternalEventRequest,
  GuestFacilityBooking,
} from "@/lib/guest-types";
import { useHotelStore } from "@/lib/hotel-store";
import { formatShortDate } from "@/lib/hotel-utils";
import type { BanquetEvent, Booking } from "@/lib/types";

const EVENT_TABS = ["today", "requests"] as const;
type EventTab = (typeof EVENT_TABS)[number];

const EXCLUDED_FACILITY_TYPES = new Set<GuestFacilityBooking["facilityType"]>([
  "Restaurant Table",
  "Spa Treatment",
  "Gym Slot",
]);

interface TodayEventItem {
  id: string;
  kind: "daily" | "experience" | "banquet";
  title: string;
  time: string;
  venue: string;
  tag: string;
  description: string;
  image?: string;
  facilityType: GuestFacilityBooking["facilityType"];
  guestBookings: GuestFacilityBooking[];
  banquet?: BanquetEvent;
  totalGuests: number;
}

function getDailyFacilityType(title: string): GuestFacilityBooking["facilityType"] {
  if (title.includes("Yoga")) return "Yoga & Wellness";
  if (title.includes("Farm")) return "Farm Tour";
  return "Party Area";
}

function EventRosterPanel({
  event,
  bookings,
  inHouseBookings,
  onResolve,
  onComplete,
  onAddGuest,
}: {
  event: TodayEventItem;
  bookings: Booking[];
  inHouseBookings: Booking[];
  onResolve: (id: string, decision: "Accepted" | "Rejected", guestName: string) => void;
  onComplete: (id: string, guestName: string) => void;
  onAddGuest: (event: TodayEventItem, booking: Booking, guestsCount: number) => void;
}) {
  const [selectedBookingId, setSelectedBookingId] = useState(inHouseBookings[0]?.id ?? "");
  const [addCount, setAddCount] = useState("2");

  const activeAddBooking =
    inHouseBookings.find((b) => b.id === selectedBookingId) ?? inHouseBookings[0];

  return (
    <div className="rounded-md border border-[#E6E4DF] bg-white">
      {event.image ? (
        <div className="h-32 w-full overflow-hidden border-b border-[#E6E4DF] bg-[#F8F7F4]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={event.image}
            alt={event.title}
            className="h-full w-full object-cover"
          />
        </div>
      ) : null}

      <div className="space-y-4 p-4 sm:p-5">
        <div className="border-b border-[#E6E4DF] pb-3">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <h2 className="text-[18px] font-semibold tracking-tight text-[#18181B]">
              {event.title}
            </h2>
            <span className="rounded border border-[#E6E4DF] bg-[#F8F7F4] px-2 py-0.5 font-mono text-[12.5px] font-medium tabular-nums text-[#0F766E]">
              {event.totalGuests} {event.totalGuests === 1 ? "guest" : "guests"}
            </span>
          </div>
          <p className="mt-1 text-[13.5px] text-[#6B6A65]">
            <span className="font-mono">{event.time}</span> · {event.venue} · {event.tag}
          </p>
          {event.description ? (
            <p className="mt-2 text-[13.5px] leading-relaxed text-[#52525B]">
              {event.description}
            </p>
          ) : null}
        </div>

        {event.banquet ? (
          <div className="space-y-2.5 rounded-md border border-[#E6E4DF] bg-[#F8F7F4] p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-[12px] font-medium uppercase tracking-wider text-[#6B6A65]">
                  Group Event Client
                </p>
                <p className="mt-0.5 text-[15px] font-semibold text-[#18181B]">
                  {event.banquet.clientName}
                </p>
              </div>
              <StatusBadge label={event.banquet.status} />
            </div>
            <div className="grid grid-cols-2 gap-3 border-t border-[#E6E4DF] pt-2.5 text-[13.5px]">
              <div>
                <p className="text-[12px] text-[#6B6A65]">Event ID</p>
                <p className="font-mono font-medium text-[#18181B]">
                  {event.banquet.beoNumber}
                </p>
              </div>
              <div>
                <p className="text-[12px] text-[#6B6A65]">Booked Guests</p>
                <p className="font-mono font-medium tabular-nums text-[#18181B]">
                  {event.banquet.guestCount} guests
                </p>
              </div>
              {event.banquet.clientPhone ? (
                <div className="col-span-2">
                  <p className="text-[12px] text-[#6B6A65]">Contact Phone</p>
                  <a
                    href={`tel:${event.banquet.clientPhone.replace(/[^\d+]/g, "")}`}
                    className="inline-flex items-center gap-1.5 font-mono font-medium text-[#0F766E] hover:underline"
                  >
                    <PhoneIcon className="h-3.5 w-3.5" />
                    <span>{event.banquet.clientPhone}</span>
                  </a>
                </div>
              ) : null}
            </div>
            {event.banquet.notes ? (
              <p className="border-t border-[#E6E4DF] pt-2 text-[13px] text-[#52525B]">
                <span className="font-medium text-[#18181B]">Setup Note:</span>{" "}
                {event.banquet.notes}
              </p>
            ) : null}
          </div>
        ) : (
          <>
            <div>
              <div className="flex items-center justify-between pb-2">
                <h3 className="text-[14.5px] font-semibold text-[#18181B]">
                  Booked Guests{" "}
                  <span className="font-mono text-[13px] font-normal text-[#6B6A65]">
                    ({event.guestBookings.length})
                  </span>
                </h3>
              </div>

              {event.guestBookings.length === 0 ? (
                <p className="rounded-md border border-dashed border-[#E6E4DF] px-4 py-6 text-center text-[13.5px] text-[#6B6A65]">
                  No guests booked yet for today.
                </p>
              ) : (
                <div className="divide-y divide-[#E6E4DF] rounded-md border border-[#E6E4DF]">
                  {event.guestBookings.map((item) => {
                    const matchedBooking = bookings.find(
                      (b) =>
                        b.bookingStatus !== "Cancelled" &&
                        ((item.bookingId && b.id === item.bookingId) ||
                          (item.roomNumber &&
                            b.roomNumber === item.roomNumber &&
                            b.bookingStatus === "Checked-In")),
                    );
                    const displayName =
                      item.guestName || matchedBooking?.guestName || "Guest";
                    const displayRoom = item.roomNumber || matchedBooking?.roomNumber;
                    const isPending =
                      item.status === "Pending" || item.status === "Requested";
                    const isAccepted =
                      item.status === "Accepted" || item.status === "Confirmed";
                    const cleanNote = item.providerOrNote
                      ?.replace(/^Guest event:\s*/i, "")
                      .trim();
                    const showNote =
                      Boolean(cleanNote) &&
                      cleanNote !== event.venue &&
                      cleanNote !== "Added during room booking.";

                    return (
                      <div key={item.id} className="space-y-2 p-3.5">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-[14.5px] font-semibold text-[#18181B]">
                                {displayName}
                              </span>
                              {displayRoom ? (
                                <span className="rounded border border-[#E6E4DF] bg-[#F8F7F4] px-1.5 py-0.5 font-mono text-[12px] font-medium tabular-nums text-[#0F766E]">
                                  Room {displayRoom}
                                </span>
                              ) : null}
                            </div>
                            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-[#6B6A65]">
                              <span className="font-mono tabular-nums">
                                {item.guests} {item.guests === 1 ? "guest" : "guests"}
                              </span>
                              <span className="font-mono tabular-nums">
                                {item.timeSlot}
                              </span>
                              {matchedBooking?.phone ? (
                                <a
                                  href={`tel:${matchedBooking.phone.replace(/[^\d+]/g, "")}`}
                                  className="inline-flex items-center gap-1 font-mono font-medium text-[#0F766E] hover:underline"
                                >
                                  <PhoneIcon className="h-3 w-3 shrink-0" />
                                  <span>{matchedBooking.phone}</span>
                                </a>
                              ) : null}
                            </div>
                            {showNote ? (
                              <p className="mt-1 text-[13px] text-[#52525B]">{cleanNote}</p>
                            ) : null}
                          </div>

                          <StatusBadge
                            label={isPending ? "Pending" : item.status}
                            tone={isPending ? "amber" : "green"}
                          />
                        </div>

                        {isPending || isAccepted ? (
                          <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                            {isPending ? (
                              <>
                                <button
                                  type="button"
                                  onClick={() => onResolve(item.id, "Accepted", displayName)}
                                  className={compactPrimaryActionClass}
                                >
                                  Accept
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onResolve(item.id, "Rejected", displayName)}
                                  className={compactDangerActionClass}
                                >
                                  Reject
                                </button>
                              </>
                            ) : (
                              <button
                                type="button"
                                onClick={() => onComplete(item.id, displayName)}
                                className={compactActionButtonClass}
                              >
                                Mark Attended
                              </button>
                            )}
                          </div>
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {inHouseBookings.length > 0 ? (
              <div className="space-y-2 border-t border-[#E6E4DF] pt-3">
                <p className="text-[13.5px] font-medium text-[#18181B]">
                  Add In-House Guest to This Event
                </p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_92px]">
                  <select
                    aria-label="Select in-house guest"
                    value={activeAddBooking?.id ?? ""}
                    onChange={(e) => setSelectedBookingId(e.target.value)}
                    className={selectBaseClass}
                  >
                    {inHouseBookings.map((b) => (
                      <option key={b.id} value={b.id}>
                        Rm {b.roomNumber} · {b.guestName}
                      </option>
                    ))}
                  </select>
                  <select
                    aria-label="Number of guests"
                    value={addCount}
                    onChange={(e) => setAddCount(e.target.value)}
                    className={selectBaseClass}
                  >
                    {[1, 2, 3, 4, 5, 6].map((n) => (
                      <option key={n} value={String(n)}>
                        {n} pax
                      </option>
                    ))}
                  </select>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (!activeAddBooking) return;
                    onAddGuest(
                      event,
                      activeAddBooking,
                      Math.max(1, Number(addCount) || 1),
                    );
                  }}
                  className={`${primaryButtonClass} w-full justify-center`}
                >
                  Add Guest to Event
                </button>
              </div>
            ) : null}
          </>
        )}
      </div>
    </div>
  );
}

export function EventsView() {
  const { bookings, banquetEvents, settings, today } = useHotelStore();
  const guestPortal = useGuestPortalStore();
  const [tab, setTab] = useState<EventTab>("today");
  const [selectedEventId, setSelectedEventId] = useState<string>("");
  const [requestStatusFilter, setRequestStatusFilter] = useState<
    "All" | GuestExternalEventRequest["status"]
  >("All");
  const [staffNotes, setStaffNotes] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState("");

  const inHouseBookings = useMemo(
    () => bookings.filter((b) => b.bookingStatus === "Checked-In"),
    [bookings],
  );

  const todayEvents = useMemo<TodayEventItem[]>(() => {
    const todayFacilityEvents = guestPortal.facilityBookings.filter(
      (f) =>
        f.date === today &&
        f.status !== "Rejected" &&
        !EXCLUDED_FACILITY_TYPES.has(f.facilityType),
    );

    const dailyItems: TodayEventItem[] = WHATS_ON_EVENTS.map((ev) => {
      const matched = todayFacilityEvents.filter(
        (f) => f.title.trim().toLowerCase() === ev.title.trim().toLowerCase(),
      );
      return {
        id: `daily:${ev.title}`,
        kind: "daily",
        title: ev.title,
        time: ev.time,
        venue: ev.venue,
        tag: ev.tag,
        description: ev.description,
        image: ev.image,
        facilityType: getDailyFacilityType(ev.title),
        guestBookings: matched,
        totalGuests: matched.reduce((sum, item) => sum + (item.guests || 1), 0),
      };
    });

    const dailyTitleSet = new Set(WHATS_ON_EVENTS.map((e) => e.title.trim().toLowerCase()));
    const extraByTitle = new Map<string, GuestFacilityBooking[]>();
    for (const f of todayFacilityEvents) {
      if (dailyTitleSet.has(f.title.trim().toLowerCase())) continue;
      const list = extraByTitle.get(f.title) ?? [];
      list.push(f);
      extraByTitle.set(f.title, list);
    }

    const experienceItems: TodayEventItem[] = Array.from(extraByTitle.entries()).map(
      ([title, list]) => {
        const catalog = GUEST_EXPERIENCES.find(
          (g) => g.title.trim().toLowerCase() === title.trim().toLowerCase(),
        );
        return {
          id: `exp:${title}`,
          kind: "experience",
          title,
          time: catalog?.hours ?? list[0].timeSlot,
          venue: "Green Haven",
          tag: list[0].facilityType,
          description: catalog?.description ?? `${list[0].facilityType} scheduled for today.`,
          image: catalog?.image,
          facilityType: list[0].facilityType,
          guestBookings: list,
          totalGuests: list.reduce((sum, item) => sum + (item.guests || 1), 0),
        };
      },
    );

    const banquetItems: TodayEventItem[] = banquetEvents
      .filter((e) => e.eventDate === today && e.status !== "Cancelled")
      .map((e) => ({
        id: `banquet:${e.id}`,
        kind: "banquet",
        title: e.eventName,
        time: `${e.startTime} – ${e.endTime}`,
        venue: e.hallName,
        tag: "Hall Event",
        description: e.notes || `${e.hallName} group reservation`,
        facilityType: "Conference",
        guestBookings: [],
        banquet: e,
        totalGuests: e.guestCount,
      }));

    return [...dailyItems, ...experienceItems, ...banquetItems];
  }, [banquetEvents, guestPortal.facilityBookings, today]);

  const activeEvent = useMemo(() => {
    const matched = todayEvents.find((e) => e.id === selectedEventId);
    if (matched) return matched;
    return todayEvents.find((e) => e.totalGuests > 0) ?? todayEvents[0];
  }, [selectedEventId, todayEvents]);

  const totalGuestsToday = useMemo(
    () => todayEvents.reduce((sum, e) => sum + e.totalGuests, 0),
    [todayEvents],
  );

  const externalRequests = useMemo(
    () => guestPortal.externalEventRequests ?? [],
    [guestPortal.externalEventRequests],
  );

  const pendingExternalCount = useMemo(
    () => externalRequests.filter((r) => r.status === "Pending").length,
    [externalRequests],
  );

  const filteredExternalRequests = useMemo(
    () =>
      requestStatusFilter === "All"
        ? externalRequests
        : externalRequests.filter((r) => r.status === requestStatusFilter),
    [externalRequests, requestStatusFilter],
  );

  function handleResolveBooking(
    id: string,
    decision: "Accepted" | "Rejected",
    guestName: string,
  ) {
    guestActions.resolveFacilityBooking(id, decision);
    setNotice(`${decision === "Accepted" ? "Confirmed" : "Declined"} ${guestName}'s event booking.`);
  }

  function handleCompleteBooking(id: string, guestName: string) {
    guestActions.updateFacilityBookingStatus(id, "Completed");
    setNotice(`Marked ${guestName} as attended.`);
  }

  function handleAddGuest(
    event: TodayEventItem,
    booking: Booking,
    guestsCount: number,
  ) {
    guestActions.addFacilityBooking({
      bookingId: booking.id,
      guestName: booking.guestName,
      roomNumber: booking.roomNumber,
      facilityType: event.facilityType,
      title: event.title,
      date: today,
      timeSlot: event.time.split("–")[0].trim(),
      guests: guestsCount,
      providerOrNote: `Guest event: ${event.venue}`,
      feeNpr: 0,
    });
    setNotice(
      `Added ${booking.guestName} (Room ${booking.roomNumber}) to ${event.title}.`,
    );
  }

  function handleExternalDecision(
    req: GuestExternalEventRequest,
    status: "Confirmed" | "Declined" | "Completed",
  ) {
    const note = staffNotes[req.id] ?? req.staffNote;
    guestActions.resolveExternalEventRequest(req.id, status, note);
    setNotice(
      status === "Confirmed"
        ? `Confirmed external event arrangement for ${req.guestName} (${req.eventTitle}).`
        : status === "Completed"
          ? `Marked ${req.eventTitle} request for ${req.guestName} completed.`
          : `Declined external event request for ${req.guestName}.`,
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4">
      <SearchParamTabSync validTabs={EVENT_TABS} onSync={setTab} />

      <PageHeader
        title="Events"
        actions={
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[14px] text-[#6B6A65]">
            <span className="font-mono tabular-nums text-[#18181B]">
              {formatShortDate(today, settings.calendarMode)}
            </span>
            <span aria-hidden="true" className="text-[#D5D2CA]">
              ·
            </span>
            <span>
              <strong className="font-mono font-semibold tabular-nums text-[#18181B]">
                {todayEvents.length}
              </strong>{" "}
              events today
            </span>
            <span aria-hidden="true" className="text-[#D5D2CA]">
              ·
            </span>
            <span>
              <strong className="font-mono font-semibold tabular-nums text-[#0F766E]">
                {totalGuestsToday}
              </strong>{" "}
              guests booked
            </span>
          </div>
        }
      />

      <TabStrip
        tabs={[
          { key: "today", label: "Today's Events", badge: todayEvents.length },
          {
            key: "requests",
            label: "External Event Requests",
            badge: pendingExternalCount > 0 ? pendingExternalCount : undefined,
          },
        ]}
        activeKey={tab}
        onChange={setTab}
      />

      <NoticeBanner message={notice} onDismiss={() => setNotice("")} />

      {tab === "today" ? (
        <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-12">
          {/* Left 7 Cols: Clickable list of Today's Events */}
          <section
            aria-label="Events happening today"
            className="min-w-0 divide-y divide-[#E6E4DF] overflow-hidden rounded-md border border-[#E6E4DF] bg-white lg:col-span-7"
          >
            {todayEvents.map((event) => {
              const isSelected = activeEvent?.id === event.id;
              const bookedLabels = event.banquet
                ? event.banquet.clientName
                : event.guestBookings
                    .slice(0, 2)
                    .map((b) =>
                      b.roomNumber
                        ? `${b.guestName ?? "Guest"} (Rm ${b.roomNumber})`
                        : b.guestName ?? "Guest",
                    )
                    .join(", ");

              return (
                <div key={event.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedEventId(event.id)}
                    aria-pressed={isSelected}
                    className={`flex w-full items-center gap-3.5 p-4 text-left transition-colors ${
                      isSelected ? "bg-[#F0FDFA]" : "bg-white hover:bg-[#F8F7F4]"
                    }`}
                  >
                    {event.image ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={event.image}
                        alt={event.title}
                        loading="lazy"
                        className="hidden h-16 w-24 shrink-0 rounded border border-[#E6E4DF] object-cover sm:block"
                      />
                    ) : (
                      <div className="hidden h-16 w-24 shrink-0 items-center justify-center rounded border border-[#E6E4DF] bg-[#F8F7F4] font-mono text-[12px] font-semibold text-[#6B6A65] sm:flex">
                        HALL
                      </div>
                    )}

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                        <span className="font-mono text-[13px] font-medium tabular-nums text-[#0F766E]">
                          {event.time}
                        </span>
                        <span className="text-[12.5px] font-medium text-[#6B6A65]">
                          {event.venue}
                        </span>
                        <span className="text-[12px] text-[#6B6A65]">· {event.tag}</span>
                      </div>

                      <h2 className="mt-0.5 truncate text-[15.5px] font-semibold text-[#18181B]">
                        {event.title}
                      </h2>

                      <p className="mt-0.5 truncate text-[13.5px] text-[#6B6A65]">
                        {event.totalGuests > 0
                          ? bookedLabels
                          : "Click to view details or add guests"}
                      </p>
                    </div>

                    <div className="shrink-0 text-right">
                      <span
                        className={`inline-flex items-center rounded border px-2.5 py-1 font-mono text-[12.5px] font-semibold tabular-nums ${
                          event.totalGuests > 0
                            ? "border-[#0F766E]/25 bg-[#F0FDFA] text-[#0F766E]"
                            : "border-[#E6E4DF] bg-[#F8F7F4] text-[#6B6A65]"
                        }`}
                      >
                        {event.totalGuests} {event.totalGuests === 1 ? "guest" : "guests"}
                      </span>
                    </div>
                  </button>

                  {/* Mobile/Tablet inline booked guests expansion */}
                  {isSelected ? (
                    <div className="border-t border-[#E6E4DF] bg-[#F8F7F4] p-3 lg:hidden">
                      <EventRosterPanel
                        key={`mobile-${event.id}`}
                        event={event}
                        bookings={bookings}
                        inHouseBookings={inHouseBookings}
                        onResolve={handleResolveBooking}
                        onComplete={handleCompleteBooking}
                        onAddGuest={handleAddGuest}
                      />
                    </div>
                  ) : null}
                </div>
              );
            })}
          </section>

          {/* Right 5 Cols: Desktop Booked Guests Panel for Selected Event */}
          <aside className="hidden min-w-0 lg:sticky lg:top-20 lg:col-span-5 lg:block">
            {activeEvent ? (
              <EventRosterPanel
                key={`desktop-${activeEvent.id}`}
                event={activeEvent}
                bookings={bookings}
                inHouseBookings={inHouseBookings}
                onResolve={handleResolveBooking}
                onComplete={handleCompleteBooking}
                onAddGuest={handleAddGuest}
              />
            ) : null}
          </aside>
        </div>
      ) : null}

      {tab === "requests" ? (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[#E6E4DF] bg-white p-3.5">
            <div className="flex flex-wrap gap-1">
              {(["All", "Pending", "Confirmed", "Completed", "Declined"] as const).map(
                (statusOption) => {
                  const active = requestStatusFilter === statusOption;
                  return (
                    <button
                      key={statusOption}
                      type="button"
                      onClick={() => setRequestStatusFilter(statusOption)}
                      className={`rounded-md border px-3 py-1.5 text-[13.5px] font-medium transition-colors ${
                        active
                          ? "border-[#0F766E] bg-[#0F766E] text-white"
                          : "border-[#E6E4DF] bg-[#F8F7F4] text-[#18181B] hover:border-[#D5D2CA]"
                      }`}
                    >
                      {statusOption}
                    </button>
                  );
                },
              )}
            </div>
            <span className="font-mono text-[13px] text-[#6B6A65]">
              {filteredExternalRequests.length}{" "}
              {filteredExternalRequests.length === 1 ? "request" : "requests"}
            </span>
          </div>

          {filteredExternalRequests.length === 0 ? (
            <div className="rounded-md border border-[#E6E4DF] bg-white p-8 text-center text-[14px] text-[#6B6A65]">
              No external event requests matching this filter.
            </div>
          ) : (
            <div className="divide-y divide-[#E6E4DF] overflow-hidden rounded-md border border-[#E6E4DF] bg-white">
              {filteredExternalRequests.map((req) => {
                const matchedBooking = bookings.find(
                  (b) =>
                    b.bookingStatus !== "Cancelled" &&
                    ((req.bookingId && b.id === req.bookingId) ||
                      (req.roomNumber &&
                        b.roomNumber === req.roomNumber &&
                        b.bookingStatus === "Checked-In")),
                );
                const phone = req.phone || matchedBooking?.phone;
                const noteDraft = staffNotes[req.id] ?? req.staffNote ?? "";

                return (
                  <article key={req.id} className="space-y-3 p-4 sm:p-5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="text-[16px] font-semibold text-[#18181B]">
                            {req.eventTitle}
                          </h2>
                          <span className="rounded border border-[#E6E4DF] bg-[#F8F7F4] px-2 py-0.5 text-[12px] font-medium text-[#52525B]">
                            {req.category}
                          </span>
                          <span className="rounded border border-[#E6E4DF] bg-white px-2 py-0.5 text-[12px] font-medium text-[#0F766E]">
                            {req.requestType}
                          </span>
                        </div>
                        <p className="mt-1 text-[13.5px] text-[#6B6A65]">
                          {req.venue} ·{" "}
                          <span className="font-mono tabular-nums">
                            {formatShortDate(req.eventDate, settings.calendarMode)} ·{" "}
                            {req.eventTime}
                          </span>
                        </p>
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

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 rounded border border-[#E6E4DF] bg-[#F8F7F4] px-3.5 py-2.5 text-[13.5px]">
                      <span className="font-semibold text-[#18181B]">
                        {req.guestName}
                      </span>
                      {req.roomNumber ? (
                        <span className="font-mono font-medium text-[#0F766E]">
                          Room {req.roomNumber}
                        </span>
                      ) : null}
                      <span className="font-mono tabular-nums text-[#52525B]">
                        {req.guests} {req.guests === 1 ? "guest" : "guests"}
                      </span>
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

                    {req.status === "Pending" || req.status === "Confirmed" ? (
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <input
                          type="text"
                          value={noteDraft}
                          onChange={(e) =>
                            setStaffNotes((prev) => ({
                              ...prev,
                              [req.id]: e.target.value,
                            }))
                          }
                          placeholder="Staff reply (e.g. Taxi booked for 18:10 / Tickets at front desk)..."
                          aria-label={`Staff update for ${req.eventTitle}`}
                          className={`${controlBaseClass} w-full sm:w-auto sm:min-w-[260px] sm:flex-1`}
                        />
                        {req.status === "Pending" ? (
                          <>
                            <button
                              type="button"
                              onClick={() => handleExternalDecision(req, "Confirmed")}
                              className={compactPrimaryActionClass}
                            >
                              Confirm &amp; Arrange
                            </button>
                            <button
                              type="button"
                              onClick={() => handleExternalDecision(req, "Declined")}
                              className={compactDangerActionClass}
                            >
                              Decline
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleExternalDecision(req, "Completed")}
                            className={compactActionButtonClass}
                          >
                            Mark Completed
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
    </div>
  );
}

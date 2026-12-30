"use client";

import { useMemo, useState, type FormEvent } from "react";
import { CalendarIcon, ClockBadgeIcon, UsersIcon } from "@/components/icons";
import { NoticeBanner, primaryButtonClass } from "@/components/ui/form-field";
import {
  AREA_PREVIEW_IMAGE,
  AREA_TABLES,
  DINING_TIME_SLOTS,
  formatSlotLabel,
  getLinkedTableIds,
} from "@/lib/dining-tables";
import { guestActions } from "@/lib/guest-store";
import type { GuestFacilityBooking } from "@/lib/guest-types";
import { formatMoneyFromNpr, formatShortDate } from "@/lib/hotel-utils";
import {
  RestaurantFloorPlan,
  type AreaKey,
  type DiningTableItem,
} from "./restaurant-floor-plan";
import { useActiveGuestContext } from "./use-active-guest";

type FacilityType = GuestFacilityBooking["facilityType"];
type BookingMode = "Tables" | "Spa" | "Gym";

const gymImage = "https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&w=1200&q=85";

const treatments = [
  { name: "Himalayan Massage", description: "Warm herbal oils and gentle pressure", duration: "60 min", price: 4500, image: "https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=800&q=80" },
  { name: "Hot Stone Therapy", description: "Heated stones for deep relaxation", duration: "90 min", price: 5500, image: "https://images.unsplash.com/photo-1600334129128-685c5582fd35?auto=format&fit=crop&w=800&q=80" },
  { name: "Hydrating Facial", description: "A gentle, refreshing skin treatment", duration: "45 min", price: 3200, image: "https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?auto=format&fit=crop&w=800&q=80" },
];

const inputClass =
  "w-full rounded-md border border-[#D5D2CA] bg-white px-3 py-2 text-[13.5px] text-[#18181B] outline-none transition focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/15";
const selectClass = `${inputClass} select-chevron`;
const labelClass = "mb-1.5 block text-[12px] font-medium text-[#6B6A65]";

export function GuestFacilitiesView() {
  const { hotel, portal, booking } = useActiveGuestContext();
  const [mode, setMode] = useState<BookingMode>("Tables");
  const [facType, setFacType] = useState<FacilityType>("Restaurant Table");
  const [selectedTableId, setSelectedTableId] = useState("T04");
  const [facTitle, setFacTitle] = useState("Table T04 · Courtyard · Window Seat");
  const [facDate, setFacDate] = useState(hotel.today);
  const [facSlot, setFacSlot] = useState("19:00");
  const [facGuests, setFacGuests] = useState("2");
  const [areaFilter, setAreaFilter] = useState<AreaKey>("Courtyard");
  const [guestName, setGuestName] = useState(booking?.guestName ?? "");
  const [facNote, setFacNote] = useState("");
  const [therapist, setTherapist] = useState("No preference");
  const [notice, setNotice] = useState("");

  const activeTreatment = treatments.find((item) => item.name === facTitle) ?? treatments[0];
  const feeNpr = mode === "Spa" ? activeTreatment.price : 0;

  // Compute live table occupancy with seated guests for the chosen date & time slot
  const tablesWithOccupancy = useMemo<DiningTableItem[]>(() => {
    const isToday = facDate === hotel.today;
    const isLunch = facSlot === "12:00" || facSlot === "13:30";

    const slotReservations = portal.facilityBookings.filter(
      (f) =>
        f.facilityType === "Restaurant Table" &&
        f.date === facDate &&
        f.timeSlot === facSlot &&
        f.status !== "Rejected",
    );

    const activeSpecs = AREA_TABLES[areaFilter];

    return activeSpecs.map((spec) => {
      const reservedMatch = slotReservations.find((r) =>
        r.title.toUpperCase().includes(`TABLE ${spec.id}`),
      );
      if (reservedMatch) {
        const guests = Math.min(spec.seats, Math.max(1, reservedMatch.guests || 2));
        return {
          ...spec,
          occupied: true,
          seatedCount: guests,
          occupiedLabel:
            reservedMatch.bookingId === booking?.id ? `Reserved · ${guests} seated` : `${guests} seated`,
        };
      }

      if (isToday && !isLunch) {
        const linkedIds = getLinkedTableIds(spec.id);
        const livePosTable = hotel.posTables.find((t) => linkedIds.includes(t.id));
        const liveTicket = hotel.kitchenTickets.find(
          (k) =>
            linkedIds.includes(k.tableId) &&
            k.status !== "Settled" &&
            k.status !== "Posted to Room" &&
            k.status !== "Voided",
        );
        if (
          liveTicket ||
          livePosTable?.status === "Occupied" ||
          livePosTable?.status === "Needs Cleaning"
        ) {
          const guests = Math.min(
            spec.seats,
            Math.max(1, livePosTable?.seatedCount ?? 2),
          );
          return {
            ...spec,
            occupied: true,
            seatedCount: guests,
            occupiedLabel: `${guests} seated`,
          };
        }
        if (spec.id === "B05") {
          return { ...spec, occupied: true, seatedCount: 3, occupiedLabel: "3 seated" };
        }
      }

      if (isToday && isLunch) {
        if (spec.id === "T02") {
          return { ...spec, occupied: true, seatedCount: 2, occupiedLabel: "2 seated" };
        }
        if (spec.id === "G01") {
          return { ...spec, occupied: true, seatedCount: 3, occupiedLabel: "3 seated" };
        }
        if (spec.id === "B04") {
          return { ...spec, occupied: true, seatedCount: 2, occupiedLabel: "2 seated" };
        }
        if (spec.id === "R04") {
          return { ...spec, occupied: true, seatedCount: 3, occupiedLabel: "3 seated" };
        }
      }

      return {
        ...spec,
        occupied: false,
        seatedCount: 0,
      };
    });
  }, [areaFilter, booking?.id, facDate, facSlot, hotel.kitchenTickets, hotel.posTables, hotel.today, portal.facilityBookings]);

  const effectiveSelectedTable = useMemo(() => {
    const current = tablesWithOccupancy.find((t) => t.id === selectedTableId);
    if (current && !current.occupied) return current;
    return tablesWithOccupancy.find((t) => !t.occupied) ?? tablesWithOccupancy[0];
  }, [selectedTableId, tablesWithOccupancy]);

  const emptyCount = tablesWithOccupancy.filter((t) => !t.occupied).length;
  const occupiedCount = tablesWithOccupancy.length - emptyCount;

  const myTableReservations = useMemo(
    () =>
      portal.facilityBookings.filter(
        (f) =>
          f.facilityType === "Restaurant Table" &&
          (booking ? f.bookingId === booking.id : true),
      ),
    [booking, portal.facilityBookings],
  );

  function chooseMode(next: BookingMode) {
    setMode(next);
    if (next === "Tables") {
      setFacType("Restaurant Table");
      setFacTitle(`Table ${effectiveSelectedTable.id} · ${effectiveSelectedTable.spotLabel}`);
      setFacGuests("2");
      setFacSlot("19:00");
    }
    if (next === "Spa") {
      setFacType("Spa Treatment");
      setFacTitle(treatments[0].name);
      setFacGuests("1");
      setFacSlot("14:30");
    }
    if (next === "Gym") {
      setFacType("Gym Slot");
      setFacTitle("Fitness Studio Session");
      setFacGuests("1");
      setFacSlot("09:00");
    }
  }

  function selectTable(table: DiningTableItem) {
    if (table.occupied) return;
    setSelectedTableId(table.id);
    setFacType("Restaurant Table");
    setFacTitle(`Table ${table.id} · ${table.spotLabel}`);
    setFacGuests((prev) => String(Math.min(Math.max(1, Number(prev) || 2), table.seats)));
  }

  function handleAreaChange(nextArea: AreaKey) {
    setAreaFilter(nextArea);
    const targetSpecs = AREA_TABLES[nextArea];
    const preferred =
      nextArea === "Courtyard"
        ? targetSpecs.find((t) => t.id === "T04") ?? targetSpecs[0]
        : targetSpecs.find((t) => t.id !== "G04" && t.id !== "B02" && t.id !== "R03") ??
          targetSpecs[0];
    if (preferred) {
      setSelectedTableId(preferred.id);
      setFacType("Restaurant Table");
      setFacTitle(`Table ${preferred.id} · ${preferred.spotLabel}`);
      setFacGuests((prev) => String(Math.min(Math.max(1, Number(prev) || 2), preferred.seats)));
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!booking && !guestName.trim()) {
      setNotice("Please enter your name before sending a request.");
      return;
    }

    const submitTitle =
      mode === "Tables"
        ? `Table ${effectiveSelectedTable.id} · ${effectiveSelectedTable.spotLabel}`
        : facTitle;

    if (mode === "Tables" && effectiveSelectedTable.occupied) {
      setNotice("Please select an empty table before confirming.");
      return;
    }

    guestActions.addFacilityBooking({
      bookingId: booking?.id,
      guestName: booking?.guestName ?? (guestName.trim() || "Guest Inquiry"),
      roomNumber: booking?.roomNumber,
      facilityType: facType,
      title: submitTitle,
      date: facDate,
      timeSlot: facSlot,
      guests: Math.max(1, Number(facGuests) || 1),
      providerOrNote: [
        therapist !== "No preference" && mode === "Spa" ? therapist : "",
        facNote.trim(),
      ]
        .filter(Boolean)
        .join(" · "),
      feeNpr,
    });

    if (mode === "Tables") {
      const nextAvailable = tablesWithOccupancy.find(
        (t) => !t.occupied && t.id !== effectiveSelectedTable.id,
      );
      if (nextAvailable) {
        setSelectedTableId(nextAvailable.id);
        setFacTitle(`Table ${nextAvailable.id} · ${nextAvailable.spotLabel}`);
      }
    }

    setNotice(
      `${mode === "Tables" ? `Table ${effectiveSelectedTable.id} reserved` : `${mode} request sent`} for ${formatShortDate(facDate, "AD")} at ${formatSlotLabel(facSlot)}.`,
    );
    setFacNote("");
  }

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E6E4DF] pb-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-3 sm:gap-4">
            <h1 className="text-[20px] font-semibold leading-tight tracking-[-0.015em] text-[#18181B] sm:text-[22px]">
              {mode === "Tables"
                ? "Reserve a Table"
                : mode === "Spa"
                  ? "Book a Spa Treatment"
                  : "Reserve a Gym Session"}
            </h1>
            <div
              className="flex w-full rounded-md border border-[#E6E4DF] bg-[#F8F7F4] p-0.5 sm:inline-flex sm:w-auto"
              role="tablist"
              aria-label="Guest services"
            >
              {(["Tables", "Spa", "Gym"] as BookingMode[]).map((item) => (
                <button
                  key={item}
                  type="button"
                  role="tab"
                  aria-selected={mode === item}
                  onClick={() => chooseMode(item)}
                  className={`flex-1 rounded px-3.5 py-1.5 text-[13px] font-medium transition sm:min-w-[68px] sm:flex-none ${
                    mode === item
                      ? "bg-[#0F766E] text-white"
                      : "text-[#6B6A65] hover:text-[#18181B]"
                  }`}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>
          <p className="mt-1 text-[13px] text-[#6B6A65]">
            {mode === "Tables"
              ? "Courtyard Restaurant · Farm to Table Dining"
              : mode === "Spa"
                ? "The Garden Spa"
                : "Fitness studio"}
          </p>
        </div>
        {booking ? (
          <p className="shrink-0 font-mono text-[12px] text-[#6B6A65]">
            Room {booking.roomNumber} · In-house guest
          </p>
        ) : null}
      </header>

      <NoticeBanner message={notice} onDismiss={() => setNotice("")} />

      {!booking ? (
        <label className="block max-w-sm">
          <span className={labelClass}>Your name</span>
          <input
            required
            value={guestName}
            onChange={(event) => setGuestName(event.target.value)}
            placeholder="Full name"
            className={inputClass}
          />
        </label>
      ) : null}

      {mode === "Tables" ? (
        <>
          {/* Date, Time, Party size, Area bar */}
          <div className="grid grid-cols-1 gap-3 rounded-md border border-[#E6E4DF] bg-white p-4 sm:grid-cols-2 lg:grid-cols-4">
            <label className="min-w-0">
              <span className={labelClass}>Date</span>
              <input
                type="date"
                value={facDate}
                onChange={(event) => setFacDate(event.target.value)}
                className={inputClass}
              />
            </label>

            <label className="min-w-0">
              <span className={labelClass}>Time</span>
              <select
                value={facSlot}
                onChange={(event) => setFacSlot(event.target.value)}
                className={selectClass}
              >
                {DINING_TIME_SLOTS.map((slot) => (
                  <option key={slot.value} value={slot.value}>
                    {slot.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="min-w-0">
              <span className={labelClass}>Party size</span>
              <select
                value={facGuests}
                onChange={(event) => setFacGuests(event.target.value)}
                className={selectClass}
              >
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <option key={n} value={String(n)}>
                    {n} {n === 1 ? "guest" : "guests"}
                  </option>
                ))}
              </select>
            </label>

            <label className="min-w-0">
              <span className={labelClass}>Area</span>
              <select
                value={areaFilter}
                onChange={(event) => handleAreaChange(event.target.value as AreaKey)}
                className={selectClass}
              >
                <option value="Courtyard">Courtyard</option>
                <option value="Garden">Garden</option>
                <option value="Balcony">Balcony</option>
                <option value="Indoor Restaurant">Indoor Restaurant</option>
              </select>
            </label>
          </div>

          <div className="grid gap-4 lg:grid-cols-[1.58fr_0.82fr]">
            {/* Left Floor Plan Section */}
            <section className="min-w-0 overflow-hidden rounded-md border border-[#E6E4DF] bg-white p-3.5 sm:p-4">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-3 px-0.5">
                <div>
                  <h2 className="text-[15px] font-semibold text-[#18181B]">
                    Choose a table number
                  </h2>
                  <p className="text-[12.5px] text-[#6B6A65]">
                    {areaFilter} ·{" "}
                    <span className="font-mono">{emptyCount}</span> available ·{" "}
                    <span className="font-mono">{occupiedCount}</span> occupied
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] font-medium text-[#6B6A65]">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full border border-[#D5D2CA] bg-white" />
                    Available
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#0F766E]" />
                    Selected
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full border border-[#B91C1C] bg-[#DC2626]" />
                    Occupied
                  </span>
                </div>
              </div>

              <RestaurantFloorPlan
                tables={tablesWithOccupancy}
                selectedTableId={effectiveSelectedTable.id}
                areaFilter={areaFilter}
                onSelectTable={selectTable}
              />
            </section>

            {/* Right Selection Summary Card */}
            <div className="min-w-0 space-y-4">
              <form
                onSubmit={handleSubmit}
                className="overflow-hidden rounded-md border border-[#E6E4DF] bg-white"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={AREA_PREVIEW_IMAGE[effectiveSelectedTable.areaKey].src}
                  alt={AREA_PREVIEW_IMAGE[effectiveSelectedTable.areaKey].alt}
                  className="h-44 w-full object-cover sm:h-48"
                />
                <div className="space-y-4 p-4 sm:p-5">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="text-[16px] font-semibold text-[#18181B]">
                        Table <span className="font-mono">{effectiveSelectedTable.id}</span>
                      </h2>
                      <span className="font-mono text-[12px] font-medium text-[#0F766E]">
                        Up to {effectiveSelectedTable.seats} seats
                      </span>
                    </div>
                    <p className="mt-0.5 text-[13px] text-[#6B6A65]">
                      {effectiveSelectedTable.spotLabel}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-y border-[#E6E4DF] py-3 text-[12.5px]">
                    <div className="flex items-center gap-1.5 text-[#18181B]">
                      <CalendarIcon className="h-3.5 w-3.5 shrink-0 text-[#6B6A65]" />
                      <strong className="font-mono font-medium whitespace-nowrap">
                        {formatShortDate(facDate, "AD")}
                      </strong>
                    </div>
                    <div className="flex items-center gap-1.5 text-[#18181B]">
                      <ClockBadgeIcon className="h-3.5 w-3.5 shrink-0 text-[#6B6A65]" />
                      <strong className="font-mono font-medium whitespace-nowrap">
                        {formatSlotLabel(facSlot)}
                      </strong>
                    </div>
                    <div className="flex items-center gap-1.5 text-[#18181B]">
                      <UsersIcon className="h-3.5 w-3.5 shrink-0 text-[#6B6A65]" />
                      <strong className="font-medium whitespace-nowrap">
                        {facGuests} {Number(facGuests) === 1 ? "guest" : "guests"}
                      </strong>
                    </div>
                  </div>

                  <label className="block">
                    <span className={labelClass}>Special requests</span>
                    <textarea
                      value={facNote}
                      onChange={(event) => setFacNote(event.target.value)}
                      rows={2}
                      placeholder="Allergies or seating preferences"
                      className={`${inputClass} resize-none`}
                    />
                  </label>

                  <button
                    type="submit"
                    disabled={effectiveSelectedTable.occupied}
                    className={`${primaryButtonClass} w-full justify-center py-2.5`}
                  >
                    Confirm Reservation
                  </button>
                </div>
              </form>

              {myTableReservations.length > 0 ? (
                <section className="rounded-md border border-[#E6E4DF] bg-white p-4">
                  <h3 className="border-b border-[#E6E4DF] pb-2 text-[13.5px] font-semibold text-[#18181B]">
                    Your Table Reservations ({myTableReservations.length})
                  </h3>
                  <div className="mt-1 divide-y divide-[#E6E4DF] text-[13px]">
                    {myTableReservations.slice(0, 4).map((res) => (
                      <div key={res.id} className="flex items-center justify-between gap-2 py-2.5 last:pb-0">
                        <div className="min-w-0">
                          <p className="truncate font-medium text-[#18181B]">{res.title}</p>
                          <p className="font-mono text-[11.5px] text-[#6B6A65]">
                            {formatShortDate(res.date, "AD")} · {formatSlotLabel(res.timeSlot)} ·{" "}
                            {res.guests} guests
                          </p>
                        </div>
                        <span className="inline-flex shrink-0 items-center gap-1.5 text-[12px] font-medium text-[#18181B]">
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              res.status === "Accepted" || res.status === "Confirmed"
                                ? "bg-[#0F766E]"
                                : res.status === "Rejected"
                                  ? "bg-[#DC2626]"
                                  : "bg-[#D97706]"
                            }`}
                            aria-hidden="true"
                          />
                          {res.status}
                        </span>
                      </div>
                    ))}
                  </div>
                </section>
              ) : null}
            </div>
          </div>
        </>
      ) : null}

      {mode === "Spa" ? (
        <div className="grid gap-4 lg:grid-cols-[1.55fr_0.85fr]">
          <section className="min-w-0 rounded-md border border-[#E6E4DF] bg-white p-4 sm:p-5">
            <div className="mb-4 flex items-center justify-between gap-2">
              <h2 className="text-[15px] font-semibold text-[#18181B]">
                Choose a treatment
              </h2>
              <span className="shrink-0 font-mono text-[12px] text-[#6B6A65]">3 treatments</span>
            </div>
            <div className="space-y-3">
              {treatments.map((treatment) => {
                const selected = facTitle === treatment.name;
                return (
                  <button
                    key={treatment.name}
                    type="button"
                    onClick={() => {
                      setFacTitle(treatment.name);
                      setFacType("Spa Treatment");
                    }}
                    className={`flex w-full flex-col gap-3 rounded-md border p-2.5 text-left transition sm:flex-row sm:items-center sm:p-2 ${
                      selected
                        ? "border-[#0F766E] bg-[#F0FDFA]"
                        : "border-[#E6E4DF] hover:border-[#D5D2CA]"
                    }`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={treatment.image}
                      alt={treatment.name}
                      className="h-36 w-full rounded object-cover sm:h-28 sm:w-[40%]"
                    />
                    <div className="flex min-w-0 flex-1 items-center justify-between gap-3 px-1.5 pb-1 sm:gap-4 sm:px-2 sm:pb-0">
                      <div className="min-w-0">
                        <h3 className="text-[15px] font-semibold text-[#18181B]">
                          {treatment.name}
                        </h3>
                        <p className="mt-1 text-[13px] text-[#6B6A65]">{treatment.description}</p>
                        <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-[#E6E4DF] pt-2 text-[12.5px]">
                          <span className="font-mono text-[#6B6A65]">{treatment.duration}</span>
                          <span className="h-3.5 border-l border-[#E6E4DF]" />
                          <strong className="font-mono font-semibold text-[#18181B]">
                            {formatMoneyFromNpr(
                              treatment.price,
                              hotel.settings.currency,
                              hotel.settings.nrbRates,
                            )}
                          </strong>
                        </div>
                      </div>
                      <span
                        className={`mr-1 flex h-5 w-5 shrink-0 items-center justify-center rounded border text-[11px] ${
                          selected
                            ? "border-[#0F766E] bg-[#0F766E] text-white"
                            : "border-[#D5D2CA] text-transparent"
                        }`}
                      >
                        ✓
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
          <form
            onSubmit={handleSubmit}
            className="min-w-0 rounded-md border border-[#E6E4DF] bg-white p-4 sm:p-5"
          >
            <h2 className="text-[15px] font-semibold text-[#18181B]">
              Your appointment
            </h2>
            <div className="mt-4 space-y-4">
              <label className="block">
                <span className={labelClass}>Date</span>
                <input
                  type="date"
                  value={facDate}
                  onChange={(event) => setFacDate(event.target.value)}
                  className={inputClass}
                />
              </label>
              <label className="block">
                <span className={labelClass}>Therapist</span>
                <select
                  value={therapist}
                  onChange={(event) => setTherapist(event.target.value)}
                  className={selectClass}
                >
                  <option>No preference</option>
                  <option>Any available therapist</option>
                  <option>Female therapist</option>
                </select>
              </label>
              <div>
                <p className={labelClass}>Available times</p>
                <div className="grid grid-cols-3 gap-2">
                  {["10:00", "11:30", "13:00", "14:30", "16:00", "17:30"].map((time) => (
                    <button
                      key={time}
                      type="button"
                      onClick={() => setFacSlot(time)}
                      className={`rounded-md border px-2 py-2 font-mono text-[12px] ${
                        facSlot === time
                          ? "border-[#0F766E] bg-[#0F766E] text-white"
                          : "border-[#D5D2CA] text-[#18181B] hover:border-[#0F766E]"
                      }`}
                    >
                      {time}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex items-center justify-between gap-3 border-t border-[#E6E4DF] pt-4">
                <div className="min-w-0">
                  <p className="text-[14px] font-semibold text-[#18181B]">
                    {activeTreatment.name}
                  </p>
                  <p className="font-mono text-[12px] text-[#6B6A65]">{activeTreatment.duration}</p>
                </div>
                <strong className="shrink-0 font-mono text-[16px] font-semibold text-[#18181B]">
                  {formatMoneyFromNpr(feeNpr, hotel.settings.currency, hotel.settings.nrbRates)}
                </strong>
              </div>
              <button
                type="submit"
                className={`${primaryButtonClass} w-full justify-center py-2.5`}
              >
                Confirm spa booking
              </button>
            </div>
          </form>
        </div>
      ) : null}

      {mode === "Gym" ? (
        <div className="grid gap-4 lg:grid-cols-[1.3fr_0.9fr]">
          <div className="overflow-hidden rounded-md border border-[#E6E4DF] bg-white">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={gymImage}
              alt="Green Haven fitness studio"
              className="aspect-[16/10] w-full object-cover"
            />
            <div className="border-t border-[#E6E4DF] p-4">
              <h2 className="text-[15px] font-semibold text-[#18181B]">Fitness studio</h2>
              <p className="mt-0.5 font-mono text-[12.5px] text-[#6B6A65]">
                Daily access · 06:00–22:00 · Free weights, cardio &amp; yoga mats
              </p>
            </div>
          </div>
          <form
            onSubmit={handleSubmit}
            className="min-w-0 space-y-4 rounded-md border border-[#E6E4DF] bg-white p-4 sm:p-5"
          >
            <h2 className="text-[15px] font-semibold text-[#18181B]">
              Reserve a session
            </h2>
            <label className="block">
              <span className={labelClass}>Date</span>
              <input
                type="date"
                value={facDate}
                onChange={(event) => setFacDate(event.target.value)}
                className={inputClass}
              />
            </label>
            <label className="block">
              <span className={labelClass}>Time</span>
              <select
                value={facSlot}
                onChange={(event) => setFacSlot(event.target.value)}
                className={selectClass}
              >
                {["06:00", "07:30", "09:00", "12:00", "16:00", "18:00", "20:00"].map((time) => (
                  <option key={time}>{time}</option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className={labelClass}>Guests</span>
              <input
                type="number"
                min="1"
                max="6"
                value={facGuests}
                onChange={(event) => setFacGuests(event.target.value)}
                className={inputClass}
              />
            </label>
            <label className="block">
              <span className={labelClass}>Optional note</span>
              <input
                value={facNote}
                onChange={(event) => setFacNote(event.target.value)}
                placeholder="Equipment or trainer request"
                className={inputClass}
              />
            </label>
            <button
              type="submit"
              className={`${primaryButtonClass} w-full justify-center py-2.5`}
            >
              Request gym slot
            </button>
          </form>
        </div>
      ) : null}
    </div>
  );
}

"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  BikeRideIcon,
  CloseIcon,
  CopyIcon,
  KeyIcon,
  MapPinIcon,
  MessageChatIcon,
  PhoneIcon,
  QrCodeIcon,
  ReceiptIcon,
  SparkleCleanIcon,
  UtensilsIcon,
  WifiIcon,
  WrenchIcon,
} from "./guest-icons";
import { useActiveGuestContext } from "./use-active-guest";
import { StatusBadge } from "@/components/ui/status-badge";
import { CalendarIcon } from "@/components/icons";
import { compactActionButtonClass } from "@/components/ui/form-field";
import { guestActions } from "@/lib/guest-store";
import { formatMoneyFromNpr, formatShortDate } from "@/lib/hotel-utils";

const FACILITY_HOURS = [
  { name: "Farm to Table Dining", hours: "07:00 – 22:00" },
  { name: "The Green Bar", hours: "11:00 – 23:00" },
  { name: "Swimming Pool", hours: "07:00 – 20:00" },
  { name: "Fitness Gym", hours: "06:00 – 22:00" },
  { name: "Himalayan Spa", hours: "09:00 – 21:00" },
  { name: "Farmyard Experiences", hours: "By request" },
  { name: "Garden Events", hours: "By arrangement" },
];

export function GuestHomeView() {
  const { hotel, portal, copy, booking, room } = useActiveGuestContext();
  const [wifiCopied, setWifiCopied] = useState(false);
  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [roomDetailsOpen, setRoomDetailsOpen] = useState(false);

  const activeFoodOrders = useMemo(() => {
    if (!booking) return [];
    return hotel.kitchenTickets.filter(
      (k) =>
        k.roomNumber === booking.roomNumber &&
        k.status !== "Voided" &&
        k.status !== "Settled",
    );
  }, [booking, hotel.kitchenTickets]);

  const activeMaintenance = useMemo(() => {
    if (!booking) return [];
    return hotel.maintenanceTickets.filter((m) => m.roomNumber === booking.roomNumber);
  }, [booking, hotel.maintenanceTickets]);

  const activeAmenities = useMemo(() => {
    if (!booking) return [];
    return portal.amenityRequests.filter((a) => a.bookingId === booking.id);
  }, [booking, portal.amenityRequests]);

  const activeExtensions = useMemo(() => {
    if (!booking) return [];
    return portal.extensionRequests.filter((e) => e.bookingId === booking.id);
  }, [booking, portal.extensionRequests]);

  const activeConcierge = useMemo(() => {
    if (!booking) return [];
    return portal.conciergeRequests.filter(
      (request) =>
        request.bookingId === booking.id &&
        request.kind !== "Wake-Up Call" &&
        request.kind !== "Taxi / Shuttle",
    );
  }, [booking, portal.conciergeRequests]);

  const activeFacilities = useMemo(() => {
    if (!booking) return [];
    return portal.facilityBookings.filter((f) => f.bookingId === booking.id);
  }, [booking, portal.facilityBookings]);

  const activeRoomRequests = useMemo(() => {
    if (!booking) return [];
    return portal.roomRequests.filter((r) => r.bookingId === booking.id);
  }, [booking, portal.roomRequests]);

  const activeTravel = useMemo(() => {
    if (!booking) return [];
    return portal.travelInquiries.filter((t) => t.bookingId === booking.id);
  }, [booking, portal.travelInquiries]);

  const activeRentals = useMemo(() => {
    if (!booking) return [];
    return (portal.rentalRequests ?? []).filter((r) => r.bookingId === booking.id);
  }, [booking, portal.rentalRequests]);

  const guestProfile = booking
    ? hotel.guests.find((guest) => guest.id === booking.guestId) ??
      hotel.guests.find((guest) => guest.fullName === booking.guestName)
    : undefined;
  const roomImage =
    booking?.roomType === "Farm View"
      ? "https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=1000&q=80"
      : booking?.roomType === "Family"
        ? "https://images.unsplash.com/photo-1578683010236-d716f9a3f461?auto=format&fit=crop&w=1000&q=80"
        : "https://images.unsplash.com/photo-1618773928121-c32242e63f39?auto=format&fit=crop&w=1000&q=80";

  if (!booking) return null;

  const isDnd = Boolean(portal.dndByRoom[booking.roomNumber]);
  const whatsappNumber = hotel.settings.phone.replace(/\D/g, "") || "97714428190";
  const roomFeatures = room?.amenities?.length
    ? room.amenities
    : ["A/C", "Balcony View", "Study Table", "Smart TV", "Free Wi-Fi"];

  function handleCopyWifi() {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText("GreenHavenStay").catch(() => {});
    }
    setWifiCopied(true);
    setTimeout(() => setWifiCopied(false), 2000);
  }

  const compendiumServices = [
    {
      href: "/guest/dining",
      label: copy.orderFood,
      detail: "Meals and room service",
      Icon: UtensilsIcon,
    },
    {
      href: "/guest/facilities",
      label: "Tables, Spa & Gym",
      detail: "Book dining, spa, or gym",
      Icon: CalendarIcon,
    },
    {
      href: "/guest/services",
      label: copy.housekeeping,
      detail: "Request towels or room refresh",
      Icon: SparkleCleanIcon,
    },
    {
      href: "/guest/services?tab=issue",
      label: copy.reportIssue,
      detail: "Report a room problem",
      Icon: WrenchIcon,
    },
    {
      href: "/guest/events",
      label: "Hotel Events",
      detail: "See hotel activities",
      Icon: CalendarIcon,
    },
    {
      href: "/guest/rent",
      label: "Rent",
      detail: "Rent a bike or car",
      Icon: KeyIcon,
    },
    {
      href: "/guest/ride-guide",
      label: "Book Ride / Guide",
      detail: "Arrange a ride or guide",
      Icon: MapPinIcon,
    },
    {
      href: "/guest/markets",
      label: "Rides / Online Markets",
      detail: "Local rides and deliveries",
      Icon: BikeRideIcon,
    },
    {
      href: "/guest/concierge",
      label: copy.chatDesk,
      detail: "Message reception",
      Icon: MessageChatIcon,
    },
    {
      href: "/guest/billing",
      label: "My Bill & Check-Out",
      detail: "View charges or request late checkout",
      Icon: ReceiptIcon,
    },
  ];

  const quickActionHrefs = new Set([
    "/guest/dining",
    "/guest/services",
    "/guest/concierge",
    "/guest/billing",
  ]);
  const quickActions = compendiumServices.filter((service) =>
    quickActionHrefs.has(service.href),
  );
  const otherServices = compendiumServices.filter(
    (service) => !quickActionHrefs.has(service.href),
  );

  return (
    <div className="grid grid-cols-1 gap-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E6E4DF] pb-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-[22px] font-semibold tracking-[-0.015em] text-[#18181B] sm:text-[26px]">
              Your Stay
            </h1>
            <StatusBadge label={booking.bookingStatus} />
          </div>
          <p className="mt-1 text-[14px] text-[#6B6A65] sm:text-[15px]">
            <span className="font-mono tabular-nums">Room {booking.roomNumber}</span> ·{" "}
            {booking.roomType} ·{" "}
            <span className="font-mono tabular-nums">
              {booking.nights} {booking.nights === 1 ? "night" : "nights"}
            </span>
          </p>
        </div>

        <button
          type="button"
          onClick={() => guestActions.toggleDnd(booking.roomNumber, booking.guestName)}
          className={`inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-[14px] font-medium transition-colors ${
            isDnd
              ? "border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C]"
              : "border-[#D5D2CA] bg-white text-[#18181B] hover:bg-[#F8F7F4]"
          }`}
        >
          <span
            className={`h-2 w-2 rounded-full ${isDnd ? "bg-[#DC2626]" : "bg-[#6B6A65]"}`}
            aria-hidden="true"
          />
          {isDnd ? copy.dndOn : copy.dndOff}
        </button>
      </div>

      <section aria-label={copy.quickActions} className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-lg font-semibold text-[#18181B]">Quick actions</h2>
            <p className="mt-0.5 text-sm text-[#6B6A65]">The things guests ask for most.</p>
          </div>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {quickActions.map(({ href, label, detail, Icon }) => (
            <Link
              key={href}
              href={href}
              className="group flex min-h-28 items-center gap-3 rounded-xl border border-[#E6E4DF] bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-[#0F766E] hover:shadow-md"
            >
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#F0FDFA] text-[#0F766E]">
                <Icon className="h-5 w-5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[15px] font-semibold text-[#18181B] group-hover:text-[#0F766E]">
                  {label}
                </span>
                <span className="mt-1 block text-[13px] leading-5 text-[#6B6A65]">{detail}</span>
              </span>
              <span className="text-lg text-[#6B6A65] group-hover:text-[#0F766E]" aria-hidden="true">→</span>
            </Link>
          ))}
        </div>
      </section>

      {/* Unified Digital Compendium Stay Summary */}
      <section
        aria-label="Guest and stay overview"
        className="overflow-hidden rounded-lg border border-[#E6E4DF] bg-white"
      >
        <div className="grid grid-cols-1 divide-y divide-[#E6E4DF] lg:grid-cols-12 lg:divide-x lg:divide-y-0">
          {/* Guest Profile Column */}
          <div className="min-w-0 p-5 sm:p-6 lg:col-span-4">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <h2 className="truncate text-[17px] font-semibold text-[#18181B] sm:text-[18px]">
                  {booking.guestName}
                </h2>
                <p className="mt-0.5 font-mono text-[13px] font-medium text-[#0F766E]">
                  {booking.id}
                </p>
              </div>
              {guestProfile?.loyaltyPoints ? (
                <span className="shrink-0 font-mono text-[13px] font-medium tabular-nums text-[#6B6A65]">
                  {guestProfile.loyaltyPoints.toLocaleString()} pts
                </span>
              ) : null}
            </div>

            <dl className="mt-4 space-y-2.5 border-t border-[#E6E4DF] pt-4 text-[14px]">
              <div className="flex justify-between gap-3">
                <dt className="text-[#6B6A65]">Email</dt>
                <dd className="min-w-0 truncate font-medium text-[#18181B]">
                  {booking.email || "Not provided"}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-[#6B6A65]">Phone</dt>
                <dd className="font-mono tabular-nums text-[#18181B]">
                  {booking.phone || "Not provided"}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-[#6B6A65]">Nationality</dt>
                <dd className="font-medium text-[#18181B]">
                  {guestProfile?.nationality ?? booking.nationality}
                </dd>
              </div>
            </dl>
          </div>

          {/* Dates & Bill Column */}
          <div className="min-w-0 p-5 sm:p-6 lg:col-span-4">
            <h2 className="text-[16px] font-semibold text-[#18181B] sm:text-[17px]">
              Stay Dates &amp; Bill
            </h2>
            <div className="mt-3.5 grid grid-cols-2 gap-4 border-t border-[#E6E4DF] pt-4 text-[14px]">
              <div>
                <p className="text-[13px] text-[#6B6A65]">Check-in</p>
                <p className="mt-1 font-mono text-[15px] font-semibold tabular-nums text-[#18181B]">
                  {formatShortDate(booking.checkInDate, "AD")}
                </p>
                <p className="font-mono text-[13px] text-[#6B6A65]">
                  {hotel.settings.defaultCheckInTime}
                </p>
              </div>
              <div>
                <p className="text-[13px] text-[#6B6A65]">Check-out</p>
                <p className="mt-1 font-mono text-[15px] font-semibold tabular-nums text-[#18181B]">
                  {formatShortDate(booking.checkOutDate, "AD")}
                </p>
                <p className="font-mono text-[13px] text-[#6B6A65]">
                  {hotel.settings.defaultCheckOutTime}
                </p>
              </div>
            </div>

            <div className="mt-4 space-y-2 border-t border-[#E6E4DF] pt-3.5 text-[14px]">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#6B6A65]">Guests &amp; plan</span>
                <span className="font-medium text-[#18181B]">
                  {booking.adults} {booking.adults === 1 ? "adult" : "adults"}
                  {booking.children
                    ? `, ${booking.children} ${booking.children === 1 ? "child" : "children"}`
                    : ""}{" "}
                  · {booking.mealPlan}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#6B6A65]">Stay total</span>
                <span className="font-mono text-[15.5px] font-semibold tabular-nums text-[#18181B]">
                  {formatMoneyFromNpr(
                    booking.totalAmountNpr,
                    hotel.settings.currency,
                    hotel.settings.nrbRates,
                  )}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#6B6A65]">Payment</span>
                <StatusBadge label={booking.paymentStatus} />
              </div>
            </div>

            {booking.specialRequests ? (
              <p className="mt-3.5 border-l-2 border-l-[#0F766E] pl-3 text-[13.5px] text-[#6B6A65]">
                <strong className="font-medium text-[#18181B]">Note: </strong>
                {booking.specialRequests}
              </p>
            ) : null}
          </div>

          {/* Room Details Column */}
          <div className="min-w-0 p-5 sm:p-6 lg:col-span-4">
            <div className="flex items-start gap-3.5">
              <div className="h-20 w-28 shrink-0 overflow-hidden rounded-md border border-[#E6E4DF] bg-[#F8F7F4] sm:h-22 sm:w-32">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={roomImage}
                  alt={`${booking.roomType} at Green Haven`}
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-mono text-[13px] font-semibold text-[#0F766E]">
                  Room {booking.roomNumber}
                </p>
                <h2 className="truncate text-[16.5px] font-semibold text-[#18181B]">
                  {booking.roomType} Room
                </h2>
                <p className="mt-0.5 text-[13px] text-[#6B6A65]">
                  {room
                    ? `Floor ${room.floor} · ${room.bedType} · Max ${room.maxGuests}`
                    : `${booking.adults + booking.children} guests`}
                </p>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              {roomFeatures.slice(0, 6).map((feature) => (
                <span
                  key={feature}
                  className="rounded-md border border-[#E6E4DF] bg-[#F8F7F4] px-2.5 py-1 text-[13px] font-medium text-[#18181B]"
                >
                  {feature}
                </span>
              ))}
              {roomFeatures.length > 6 ? (
                <button
                  type="button"
                  onClick={() => setRoomDetailsOpen(true)}
                  className="rounded-md border border-[#E6E4DF] bg-white px-2.5 py-1 font-mono text-[12.5px] text-[#6B6A65] hover:text-[#18181B]"
                >
                  +{roomFeatures.length - 6}
                </button>
              ) : null}
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-[#E6E4DF] pt-3 text-[13.5px]">
              <Link href="/guest/smart-room" className="font-medium text-[#6B6A65] hover:text-[#0F766E]">
                Room key &amp; controls
              </Link>
              <button
                type="button"
                onClick={() => setRoomDetailsOpen(true)}
                className="font-semibold text-[#0F766E] hover:underline"
              >
                Full details →
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Wi-Fi & Reception Strip */}
      <section className="flex flex-col gap-3 rounded-lg border border-[#E6E4DF] bg-white px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 flex-wrap items-center gap-x-5 gap-y-1.5 text-[14.5px]">
          <span className="inline-flex items-center gap-2 font-medium text-[#18181B]">
            <WifiIcon className="h-4 w-4 text-[#0F766E]" />
            <span>{copy.wifiTitle}:</span>
            <span className="font-mono font-semibold">GreenHaven-Guest</span>
          </span>
          <span className="text-[#6B6A65]">
            Password:{" "}
            <span className="font-mono font-semibold text-[#18181B]">GreenHavenStay</span>
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setQrModalOpen(true)}
            className={`${compactActionButtonClass} px-3 py-1.5 text-[13.5px]`}
          >
            <QrCodeIcon className="h-4 w-4 text-[#6B6A65]" />
            {copy.showWifiQr}
          </button>
          <button
            type="button"
            onClick={handleCopyWifi}
            className={`${compactActionButtonClass} px-3 py-1.5 text-[13.5px]`}
          >
            <CopyIcon className="h-4 w-4 text-[#6B6A65]" />
            {wifiCopied ? copy.copied : copy.copyPassword}
          </button>
          <a
            href={`https://wa.me/${whatsappNumber}?text=${encodeURIComponent(
              `Namaste ${hotel.settings.hotelName}! Room ${booking.roomNumber} (${booking.guestName}, ${booking.id})`,
            )}`}
            target="_blank"
            rel="noreferrer"
            className={`${compactActionButtonClass} px-3 py-1.5 text-[13.5px]`}
          >
            {copy.whatsappDesk}
          </a>
        </div>
      </section>

      {/* Hotel Services (Separate Rounded Boxes) */}
      <section aria-label={copy.quickActions} className="space-y-3">
        <h2 className="text-lg font-semibold text-[#18181B]">Hotel Services</h2>
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {otherServices.map(({ href, label, detail, Icon }) => (
            <Link
              key={href}
              href={href}
              className="group flex min-w-0 flex-col justify-between gap-3 rounded-lg border border-[#E6E4DF] bg-white p-5 transition-colors hover:border-[#0F766E] hover:bg-[#F0FDFA]/40"
            >
              <div className="flex items-center justify-between gap-2">
                <Icon className="h-5 w-5 shrink-0 text-[#0F766E]" />
                <span className="font-mono text-[14px] text-[#6B6A65] transition-transform group-hover:translate-x-0.5 group-hover:text-[#0F766E]">
                  →
                </span>
              </div>
              <div className="min-w-0">
                <p className="text-[16px] font-semibold text-[#18181B] group-hover:text-[#0F766E]">
                  {label}
                </p>
                <p className="mt-1 text-[13.5px] leading-snug text-[#6B6A65]">{detail}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Active Requests & Property Hours */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <section className="min-w-0 rounded-lg border border-[#E6E4DF] bg-white p-5 sm:p-6 lg:col-span-7">
          <div className="flex items-center justify-between border-b border-[#E6E4DF] pb-3">
            <h2 className="text-[16px] font-semibold text-[#18181B]">
              {copy.activeRequests}
            </h2>
            <Link href="/guest/billing" className="text-[14px] font-medium text-[#0F766E] hover:underline">
              View Bill →
            </Link>
          </div>

          {activeFoodOrders.length === 0 &&
          activeAmenities.length === 0 &&
          activeMaintenance.length === 0 &&
          activeExtensions.length === 0 &&
          activeConcierge.length === 0 &&
          activeFacilities.length === 0 &&
          activeRoomRequests.length === 0 &&
          activeTravel.length === 0 &&
          activeRentals.length === 0 ? (
            <p className="py-6 text-[14.5px] text-[#6B6A65]">
              {copy.noActiveRequests}
            </p>
          ) : (
            <div className="divide-y divide-[#E6E4DF]">
              {activeFoodOrders.map((o) => (
                <div
                  key={o.id}
                  className="flex items-center justify-between gap-2 py-3 text-[14.5px] last:pb-0"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium text-[#18181B]">
                      <span className="font-mono text-[13px] text-[#6B6A65]">{o.ticketNumber}</span>{" "}
                      · {o.items.map((i) => `${i.qty}x ${i.name}`).join(", ")}
                    </p>
                    <p className="text-[13px] text-[#6B6A65]">Food Order</p>
                  </div>
                  <StatusBadge label={o.status} />
                </div>
              ))}
              {activeAmenities.map((a) => (
                <div
                  key={a.id}
                  className="flex items-center justify-between gap-2 py-3 text-[14.5px] last:pb-0"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium text-[#18181B]">{a.itemsSummary}</p>
                    <p className="text-[13px] text-[#6B6A65]">Room Cleaning · {a.preferredSlot}</p>
                  </div>
                  <StatusBadge label={a.status} tone="blue" />
                </div>
              ))}
              {activeMaintenance.map((m) => (
                <div
                  key={m.id}
                  className="flex items-center justify-between gap-2 py-3 text-[14.5px] last:pb-0"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium text-[#18181B]">
                      {m.equipment}: {m.issue}
                    </p>
                  </div>
                  <StatusBadge label={m.status} />
                </div>
              ))}
              {activeExtensions.map((ext) => (
                <div
                  key={ext.id}
                  className="flex items-center justify-between gap-2 py-3 text-[14.5px] last:pb-0"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium text-[#18181B]">{ext.option}</p>
                    <p className="text-[13px] text-[#6B6A65]">Stay Extension / Check-Out</p>
                  </div>
                  <StatusBadge
                    label={ext.status}
                    tone={ext.status === "Approved" ? "green" : ext.status === "Declined" ? "red" : "amber"}
                  />
                </div>
              ))}
              {activeConcierge.map((con) => (
                <div
                  key={con.id}
                  className="flex items-center justify-between gap-2 py-3 text-[14.5px] last:pb-0"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium text-[#18181B]">
                      {con.kind} · {con.scheduledFor}
                    </p>
                    <p className="text-[13px] text-[#6B6A65]">{con.detail}</p>
                  </div>
                  <StatusBadge label={con.status} tone={con.status === "Completed" ? "green" : "blue"} />
                </div>
              ))}
              {activeFacilities.map((fac) => (
                <div
                  key={fac.id}
                  className="flex items-center justify-between gap-2 py-3 text-[14.5px] last:pb-0"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium text-[#18181B]">
                      {fac.facilityType}: {fac.title}
                    </p>
                    <p className="font-mono text-[13px] text-[#6B6A65]">
                      {fac.date} · {fac.timeSlot}
                    </p>
                  </div>
                  <StatusBadge label={fac.status} />
                </div>
              ))}
              {activeRoomRequests.map((req) => (
                <div
                  key={req.id}
                  className="flex items-center justify-between gap-2 py-3 text-[14.5px] last:pb-0"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium text-[#18181B]">
                      {req.requestType}: Rm {req.currentRoomNumber} → Rm {req.requestedRoomNumber}
                    </p>
                    <p className="font-mono text-[13px] text-[#6B6A65]">{req.createdAt}</p>
                  </div>
                  <StatusBadge
                    label={req.status}
                    tone={
                      req.status === "Approved"
                        ? "green"
                        : req.status === "Declined"
                          ? "red"
                          : "amber"
                    }
                  />
                </div>
              ))}
              {activeTravel.map((tr) => (
                <div
                  key={tr.id}
                  className="flex items-center justify-between gap-2 py-3 text-[14.5px] last:pb-0"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium text-[#18181B]">
                      {tr.service} ({tr.pax} {tr.pax === 1 ? "guest" : "guests"})
                    </p>
                    <p className="truncate font-mono text-[13px] text-[#6B6A65]">
                      {tr.travelDate} · {tr.notes}
                    </p>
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
              {activeRentals.map((rnt) => (
                <div
                  key={rnt.id}
                  className="flex items-center justify-between gap-2 py-3 text-[14.5px] last:pb-0"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium text-[#18181B]">
                      Rent {rnt.vehicleType} · {rnt.modelLabel}
                    </p>
                    <p className="truncate font-mono text-[13px] text-[#6B6A65]">
                      {rnt.pickupDate} {rnt.pickupTime} · {rnt.durationLabel}
                    </p>
                  </div>
                  <StatusBadge
                    label={rnt.status}
                    tone={
                      rnt.status === "Accepted" || rnt.status === "Completed"
                        ? "green"
                        : rnt.status === "Rejected"
                          ? "red"
                          : "amber"
                    }
                  />
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Property Facility Hours & Emergency Strip */}
        <section className="min-w-0 rounded-lg border border-[#E6E4DF] bg-white p-5 sm:p-6 lg:col-span-5">
          <div className="border-b border-[#E6E4DF] pb-3">
            <h2 className="text-[16px] font-semibold text-[#18181B]">
              {copy.propertyHours}
            </h2>
          </div>

          <div className="divide-y divide-[#E6E4DF] text-[14.5px]">
            {FACILITY_HOURS.map((f) => (
              <div key={f.name} className="flex items-center justify-between gap-3 py-2.5">
                <span className="min-w-0 font-medium text-[#18181B]">{f.name}</span>
                <span className="shrink-0 whitespace-nowrap font-mono text-[13.5px] tabular-nums text-[#6B6A65]">
                  {f.hours}
                </span>
              </div>
            ))}
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#E6E4DF] pt-3.5 text-[13.5px] text-[#6B6A65]">
            <span className="font-mono">Ext. 0 · Police 100 · Med 102</span>
            <a
              href={`tel:${hotel.settings.phone}`}
              className="inline-flex items-center gap-1.5 font-medium text-[#0F766E] hover:underline"
            >
              <PhoneIcon className="h-4 w-4" />
              Call Desk
            </a>
          </div>
        </section>
      </div>

      {/* Room Details & Features Modal */}
      {roomDetailsOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#18181B]/45 p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`Room ${booking.roomNumber} details and features`}
          onClick={() => setRoomDetailsOpen(false)}
        >
          <div
            className="w-full max-w-lg overflow-hidden rounded-md border border-[#E6E4DF] bg-white"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative aspect-[16/9] w-full bg-[#F8F7F4]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={roomImage}
                alt={`Room ${booking.roomNumber} (${booking.roomType})`}
                className="h-full w-full object-cover"
              />
              <button
                type="button"
                onClick={() => setRoomDetailsOpen(false)}
                aria-label="Close room details"
                className="absolute right-3 top-3 rounded-md border border-[#E6E4DF] bg-white/95 p-1.5 text-[#18181B] hover:bg-white"
              >
                <CloseIcon className="h-4 w-4" />
              </button>
              <span className="absolute left-3 top-3 rounded border border-[#E6E4DF] bg-white/95 px-2.5 py-0.5 font-mono text-[12px] font-semibold text-[#18181B]">
                Room {booking.roomNumber}
              </span>
            </div>

            <div className="space-y-4 p-5">
              <div>
                <h2 className="text-[18px] font-semibold text-[#18181B]">
                  {booking.roomType} Room
                </h2>
                <p className="mt-1 text-[13px] text-[#6B6A65]">
                  {room
                    ? `Floor ${room.floor} · ${room.bedType} · Up to ${room.maxGuests} guests`
                    : `${booking.adults + booking.children} guests`}
                </p>
              </div>

              <div className="border-t border-[#E6E4DF] pt-3">
                <p className="text-[12px] font-medium text-[#6B6A65]">Room features</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {roomFeatures.map((feature) => (
                    <span
                      key={feature}
                      className="rounded border border-[#E6E4DF] bg-[#F8F7F4] px-2.5 py-1 text-[12.5px] font-medium text-[#18181B]"
                    >
                      {feature}
                    </span>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E6E4DF] pt-3 text-[12.5px] text-[#6B6A65]">
                <span className="font-mono tabular-nums">
                  Check-in {formatShortDate(booking.checkInDate, "AD")} · Check-out{" "}
                  {formatShortDate(booking.checkOutDate, "AD")}
                </span>
                <span>
                  Wi-Fi: <strong className="font-mono text-[#18181B]">GreenHaven-Guest</strong>
                </span>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {/* Wi-Fi QR Modal */}
      {qrModalOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#18181B]/40 p-4"
          onClick={() => setQrModalOpen(false)}
        >
          <div
            className="w-full max-w-xs rounded-md border border-[#E6E4DF] bg-white p-5 text-center"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3">
              <span className="text-[14px] font-semibold text-[#18181B]">
                Scan to Join Wi-Fi
              </span>
              <button
                type="button"
                onClick={() => setQrModalOpen(false)}
                aria-label="Close QR"
                className="rounded border border-[#E6E4DF] p-1 text-[#6B6A65] hover:text-[#18181B]"
              >
                <CloseIcon className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="mx-auto flex h-40 w-40 items-center justify-center rounded-md border border-[#E6E4DF] bg-white p-3">
              <svg viewBox="0 0 21 21" className="h-full w-full text-[#18181B]" aria-hidden="true">
                <rect x="1" y="1" width="6" height="6" fill="none" stroke="currentColor" strokeWidth="1.5" />
                <rect x="2.5" y="2.5" width="3" height="3" fill="currentColor" />
                <rect x="14" y="1" width="6" height="6" fill="none" stroke="currentColor" strokeWidth="1.5" />
                <rect x="15.5" y="2.5" width="3" height="3" fill="currentColor" />
                <rect x="1" y="14" width="6" height="6" fill="none" stroke="currentColor" strokeWidth="1.5" />
                <rect x="2.5" y="15.5" width="3" height="3" fill="currentColor" />
                <path d="M9 2h2v2H9zM9 6h3v2H9zM2 9h4v2H2zM8 10h5v3H8zM15 9h5v2h-5zM9 15h3v4H9zM14 14h2v2h-2zM17 16h3v3h-3z" fill="currentColor" />
              </svg>
            </div>
            <p className="mt-3 font-mono text-[14px] font-semibold text-[#18181B]">
              GreenHaven-Guest
            </p>
            <p className="mt-1 font-mono text-[12px] text-[#6B6A65]">
              Password: <strong className="text-[#18181B]">GreenHavenStay</strong>
            </p>
          </div>
        </div>
      ) : null}
    </div>
  );
}

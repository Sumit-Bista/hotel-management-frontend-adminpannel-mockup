"use client";

import { useMemo } from "react";
import { getGuestCopy } from "@/lib/guest-i18n";
import { useGuestPortalStore } from "@/lib/guest-store";
import { useHotelStore } from "@/lib/hotel-store";

export function useActiveGuestContext() {
  const hotel = useHotelStore();
  const portal = useGuestPortalStore();
  const copy = useMemo(() => getGuestCopy(portal.locale), [portal.locale]);

  const booking = useMemo(() => {
    if (!portal.activeBookingId) return null;
    return (
      hotel.bookings.find((b) => b.id === portal.activeBookingId) ??
      hotel.bookings.find((b) => b.bookingStatus === "Checked-In") ??
      hotel.bookings[0] ??
      null
    );
  }, [hotel.bookings, portal.activeBookingId]);

  const guest = useMemo(() => {
    if (!booking) return null;
    return (
      hotel.guests.find(
        (g) =>
          (booking.guestId && g.id === booking.guestId) ||
          g.fullName.toLowerCase() === booking.guestName.toLowerCase(),
      ) ?? null
    );
  }, [booking, hotel.guests]);

  const room = useMemo(() => {
    if (!booking) return null;
    return hotel.rooms.find((r) => r.roomNumber === booking.roomNumber) ?? null;
  }, [booking, hotel.rooms]);

  const invoice = useMemo(() => {
    if (!booking) return null;
    return hotel.invoices.find((i) => i.bookingRef === booking.id) ?? null;
  }, [booking, hotel.invoices]);

  return {
    hotel,
    portal,
    copy,
    booking,
    guest,
    room,
    invoice,
  };
}

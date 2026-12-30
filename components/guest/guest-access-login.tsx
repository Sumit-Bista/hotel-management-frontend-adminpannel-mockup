"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { GUEST_LOCALES, getGuestCopy } from "@/lib/guest-i18n";
import { guestActions, useGuestPortalStore } from "@/lib/guest-store";
import type { GuestLocale } from "@/lib/guest-types";
import { useHotelStore } from "@/lib/hotel-store";
import {
  saveRoomAuth,
  validateRoomLoginInput,
} from "@/lib/auth-tokens";
import {
  controlBaseClass,
  FormField,
  primaryButtonClass,
} from "@/components/ui/form-field";

export function GuestAccessLogin() {
  const router = useRouter();
  const { bookings, rooms, settings } = useHotelStore();
  const { locale } = useGuestPortalStore();
  const copy = getGuestCopy(locale);

  const [roomNo, setRoomNo] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const sampleStays = bookings
    .filter((b) => b.bookingStatus === "Checked-In")
    .slice(0, 3);

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const parsed = validateRoomLoginInput({
      roomNo,
      password,
    });
    if (!parsed.ok) {
      setError(parsed.error);
      return;
    }

    const matched = guestActions.loginByQrOrLookup(bookings, {
      roomNumber: parsed.data.roomNo,
    });
    if (!matched) {
      setError("No checked-in stay matched that room number.");
      return;
    }

    setError("");
    setSubmitting(true);

    const matchedRoom = rooms.find((r) => r.roomNumber === matched.roomNumber);
    saveRoomAuth("mock.room.token", "mock.room.refresh", {
      id: matchedRoom?.id ?? matched.id,
      name: `${matched.roomType} Room`,
      roomNo: matched.roomNumber,
      category: matched.roomType,
      type: matchedRoom?.bedType ?? "Standard",
      capacity: matchedRoom?.maxGuests ?? matched.adults + matched.children,
      status: "occupied",
      needsCleaning: matchedRoom?.status === "Vacant Dirty",
    });

    router.push("/guest");
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-start bg-[#F8F7F4] px-4 py-8 sm:justify-center sm:py-12">
      <div className="w-full max-w-md space-y-4">
        <div className="rounded-md border border-[#E6E4DF] bg-white px-4 py-3.5 text-[#18181B]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0 flex-1">
              <p className="truncate text-[15px] font-semibold text-[#18181B]">{settings.hotelName}</p>
              <p className="text-[12px] text-[#6B6A65]">{copy.brandSubtitle}</p>
            </div>
            <select
              id="guest-login-locale"
              aria-label={copy.languageLabel}
              value={locale}
              onChange={(e) => guestActions.setLocale(e.target.value as GuestLocale)}
              className="select-chevron shrink-0 rounded-md border border-[#D5D2CA] bg-white px-2.5 py-1 text-[12.5px] font-medium text-[#18181B] focus:border-[#0F766E] focus:outline-none"
            >
              {GUEST_LOCALES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.nativeLabel}
                </option>
              ))}
            </select>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-md border border-[#E6E4DF] bg-white p-5"
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <h1 className="text-[18px] font-semibold tracking-tight text-[#18181B]">
                Room Login
              </h1>
              <p className="mt-1 text-[13px] text-[#6B6A65]">
                Sign in with your room ID and password to open your guest portal.
              </p>
            </div>
          </div>

          {error ? (
            <div className="rounded-md border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-[12.5px] font-medium text-[#B91C1C]">
              {error}
            </div>
          ) : null}

          <FormField label="Room Number" htmlFor="guest-login-room-no" required>
            <input
              id="guest-login-room-no"
              type="text"
              inputMode="numeric"
              value={roomNo}
              onChange={(e) => setRoomNo(e.target.value)}
              placeholder="e.g. 101"
              className={controlBaseClass}
              disabled={submitting}
            />
          </FormField>

          <FormField label="Password" htmlFor="guest-login-password" required>
            <input
              id="guest-login-password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className={controlBaseClass}
              disabled={submitting}
            />
          </FormField>

          <button
            type="submit"
            disabled={submitting}
            className={`${primaryButtonClass} w-full justify-center disabled:opacity-60`}
          >
            {submitting ? "Signing in..." : "Open Guest Portal"}
          </button>
        </form>

        <div className="rounded-md border border-[#E6E4DF] bg-white p-4">
          <p className="text-[12px] font-medium text-[#6B6A65]">
            Active stays (quick switch)
          </p>
          <div className="mt-2.5 divide-y divide-[#E6E4DF]">
            {sampleStays.map((b) => (
              <button
                key={b.id}
                type="button"
                onClick={() => {
                  guestActions.setActiveBookingId(b.id);
                  router.push("/guest");
                }}
                className="flex w-full flex-wrap items-center justify-between gap-2 py-2.5 text-left text-[13px] transition-colors first:pt-1 last:pb-0 hover:text-[#0F766E]"
              >
                <div className="min-w-0">
                  <p className="truncate font-medium text-[#18181B]">
                    <span className="font-mono tabular-nums">Rm {b.roomNumber}</span> · {b.guestName}
                  </p>
                  <p className="mt-0.5 text-[12px] text-[#6B6A65]">
                    <span className="font-mono">{b.id}</span> · {b.bookingStatus} · {b.mealPlan}
                  </p>
                </div>
                <span className="shrink-0 font-medium text-[#0F766E]">Enter →</span>
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-4 text-[12.5px]">
          <Link href="/admin" className="font-medium text-[#6B6A65] hover:text-[#0F766E]">
            Staff Admin Panel →
          </Link>
        </div>
      </div>
    </div>
  );
}

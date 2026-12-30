"use client";

import { useId, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  controlBaseClass,
  FormField,
  primaryButtonClass,
  secondaryButtonClass,
} from "@/components/ui/form-field";
import { SlideOver } from "@/components/ui/slide-over";
import { guestActions, useGuestPortalStore, WHATS_ON_EVENTS } from "@/lib/guest-store";
import { hotelActions, useHotelStore } from "@/lib/hotel-store";
import {
  addDaysISO,
  calculateNights,
  formatMoneyFromNpr,
  hasRolePermission,
  hasRoomDateOverlap,
  isCheckOutAfterCheckIn,
  mealPlanSupplementNpr,
  sortRoomsByNumber,
  tariffTierMultiplier,
} from "@/lib/hotel-utils";
import type {
  Booking,
  BookingSource,
  BookingStatus,
  MealPlan,
  PaymentStatus,
  RoomCategory,
  StayType,
  TariffTier,
} from "@/lib/types";
import type { GuestFacilityBooking } from "@/lib/guest-types";

const BOOKING_SOURCES: BookingSource[] = [
  "Direct Website",
  "Walk-in",
  "Phone/WhatsApp",
  "Booking.com",
  "Agoda",
  "Expedia",
  "Airbnb",
  "MakeMyTrip",
  "Goibibo",
  "Corporate",
  "Travel/Trekking Agency",
  "Group/Tour Series",
];

const ROOM_ADD_ONS: Array<{
  id: string;
  title: string;
  detail: string;
  image: string;
  facilityType: GuestFacilityBooking["facilityType"];
  timeSlot: string;
}> = [
  ...WHATS_ON_EVENTS.slice(0, 3).map((event, index) => ({
    id: `event-${index}`,
    title: event.title,
    detail: `${event.time} · ${event.venue}`,
    image: event.image,
    facilityType: (index === 0
      ? "Yoga & Wellness"
      : index === 1
        ? "Farm Tour"
        : "Party Area") as GuestFacilityBooking["facilityType"],
    timeSlot: event.time.split("–")[0].trim(),
  })),
  {
    id: "spa",
    title: "Courtyard Spa",
    detail: "Treatments · Advance booking",
    image: "https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=640&q=80",
    facilityType: "Spa Treatment",
    timeSlot: "15:00",
  },
  {
    id: "gym",
    title: "Garden Fitness Studio",
    detail: "Daily access · 06:00–22:00",
    image: "https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&w=640&q=80",
    facilityType: "Gym Slot",
    timeSlot: "08:00",
  },
];

interface BookingFormProps {
  booking: Booking | null;
  defaultRoomNumber?: string;
  defaultCheckIn?: string;
  onClose: () => void;
}

function BookingForm({
  booking,
  defaultRoomNumber,
  defaultCheckIn,
  onClose,
}: BookingFormProps) {
  const { rooms, guests, bookings, settings, cityLedger, today } = useHotelStore();
  const guestPortal = useGuestPortalStore();
  const preArrival = booking ? guestPortal.checkIns[booking.id] : undefined;
  const roomDnd = booking ? Boolean(guestPortal.dndByRoom[booking.roomNumber]) : false;
  const sortedRooms = useMemo(() => sortRoomsByNumber(rooms), [rooms]);
  const canEditRates = hasRolePermission(settings.activeRole, "editRates");

  const initialRoom =
    sortedRooms.find((r) => r.roomNumber === (booking?.roomNumber ?? defaultRoomNumber)) ??
    sortedRooms.find((r) => r.status === "Vacant Clean" || r.status === "Inspected") ??
    sortedRooms[0];

  const [guestId, setGuestId] = useState<string>(booking?.guestId ?? "");
  const [guestName, setGuestName] = useState<string>(booking?.guestName ?? "");
  const [phone, setPhone] = useState<string>(booking?.phone ?? "");
  const [email, setEmail] = useState<string>(booking?.email ?? "");
  const [nationality] = useState<string>(booking?.nationality ?? "Nepal");
  const [roomType, setRoomType] = useState<RoomCategory>(
    booking?.roomType ?? initialRoom?.category ?? "Garden",
  );
  const [roomNumber, setRoomNumber] = useState<string>(
    booking?.roomNumber ?? initialRoom?.roomNumber ?? "",
  );
  const [stayType, setStayType] = useState<StayType>(booking?.stayType ?? "Overnight");
  const [checkInDate, setCheckInDate] = useState<string>(
    booking?.checkInDate ?? defaultCheckIn ?? today,
  );
  const [checkOutDate, setCheckOutDate] = useState<string>(
    booking?.checkOutDate ?? addDaysISO(defaultCheckIn ?? today, 2),
  );
  const [mealPlan, setMealPlan] = useState<MealPlan>(booking?.mealPlan ?? "BB");
  const [tariffTier] = useState<TariffTier>(booking?.tariffTier ?? "Foreigner");
  const [adults, setAdults] = useState<number>(booking?.adults ?? 1);
  const [children, setChildren] = useState<number>(booking?.children ?? 0);
  const [source, setSource] = useState<BookingSource>(booking?.source ?? "Direct Website");
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus>(
    booking?.paymentStatus ?? "Unpaid",
  );
  const [bookingStatus, setBookingStatus] = useState<BookingStatus>(
    booking?.bookingStatus ?? "Confirmed",
  );
  const [rateOverrideStr, setRateOverrideStr] = useState<string>(
    booking?.rateOverrideNpr ? String(booking.rateOverrideNpr) : "",
  );
  const [overrideReason, setOverrideReason] = useState<string>(booking?.overrideReason ?? "");
  const [discountPct, setDiscountPct] = useState<number>(booking?.discountPct ?? 0);
  const [complimentaryNights, setComplimentaryNights] = useState<number>(
    booking?.complimentaryNights ?? 0,
  );
  const [earlyLateFeeNpr, setEarlyLateFeeNpr] = useState<number>(
    booking?.earlyLateFeeNpr ?? 0,
  );
  const [splitFolio, setSplitFolio] = useState<boolean>(booking?.splitFolio ?? false);
  const [cityLedgerAccountId, setCityLedgerAccountId] = useState<string>(
    booking?.cityLedgerAccountId ?? cityLedger[0]?.id ?? "",
  );
  const [kycVerified, setKycVerified] = useState<boolean>(booking?.kycVerified ?? false);
  const [fnmisSynced] = useState<boolean>(booking?.fnmisSynced ?? false);
  const [specialRequests, setSpecialRequests] = useState<string>(
    booking?.specialRequests ?? "",
  );
  const [selectedAddOns, setSelectedAddOns] = useState<string[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const baseId = useId();

  const matchingRooms = useMemo(
    () => sortedRooms.filter((r) => r.category === roomType),
    [sortedRooms, roomType],
  );

  const selectedRoom = useMemo(
    () => sortedRooms.find((r) => r.roomNumber === roomNumber) ?? matchingRooms[0],
    [matchingRooms, roomNumber, sortedRooms],
  );

  const selectedGuestRecord = useMemo(
    () => guests.find((g) => g.id === guestId),
    [guestId, guests],
  );

  const validDateRange =
    stayType === "Day-Use" ? Boolean(checkInDate) : isCheckOutAfterCheckIn(checkInDate, checkOutDate);
  const nights =
    stayType === "Day-Use"
      ? 1
      : validDateRange
        ? calculateNights(checkInDate, checkOutDate)
        : 0;

  const baseRateNpr = selectedRoom?.nightlyRateNpr ?? 11500;
  const parsedOverride = Number(rateOverrideStr) || 0;
  const tierRate = Math.round(baseRateNpr * tariffTierMultiplier(tariffTier));
  const nightlyNpr =
    (parsedOverride > 0 ? parsedOverride : tierRate) + mealPlanSupplementNpr(mealPlan);
  const chargeableNights = Math.max(0, nights - complimentaryNights);
  const computedTotalNpr = Math.max(
    0,
    Math.round((nightlyNpr * chargeableNights + earlyLateFeeNpr) * (1 - discountPct / 100)),
  );

  const overlappingBooking = useMemo(() => {
    if (!roomNumber || !validDateRange) return undefined;
    if (bookingStatus === "Cancelled" || bookingStatus === "Checked-Out") return undefined;
    const effectiveEnd = stayType === "Day-Use" ? addDaysISO(checkInDate, 1) : checkOutDate;
    return hasRoomDateOverlap(bookings, roomNumber, checkInDate, effectiveEnd, booking?.id);
  }, [
    booking?.id,
    bookingStatus,
    bookings,
    checkInDate,
    checkOutDate,
    roomNumber,
    stayType,
    validDateRange,
  ]);

  function handleSelectExistingGuest(selectedId: string) {
    setGuestId(selectedId);
    if (!selectedId) return;
    const found = guests.find((g) => g.id === selectedId);
    if (!found) return;
    setGuestName(found.fullName);
    setPhone(found.phone);
    setEmail(found.email);
  }

  function handleRoomTypeChange(nextType: RoomCategory) {
    setRoomType(nextType);
    const candidates = sortedRooms.filter((r) => r.category === nextType);
    if (!candidates.some((r) => r.roomNumber === roomNumber)) {
      const preferred =
        candidates.find((r) => r.status === "Vacant Clean" || r.status === "Inspected") ??
        candidates[0];
      setRoomNumber(preferred?.roomNumber ?? "");
    }
  }

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const nextErrors: Record<string, string> = {};

    if (selectedGuestRecord?.blacklisted) {
      nextErrors.guestName = `Guest is Blacklisted (Do-Not-Rent): ${selectedGuestRecord.blacklistReason}`;
    }
    if (!guestName.trim()) nextErrors.guestName = "Guest name is required.";
    if (!phone.trim()) nextErrors.phone = "Phone number is required.";
    if (!email.trim()) nextErrors.email = "Email address is required.";
    if (!roomNumber) nextErrors.roomNumber = "Select a room.";
    if (selectedRoom?.status === "Out of Order" && bookingStatus !== "Cancelled") {
      nextErrors.roomNumber = `Room ${roomNumber} is Out of Order for maintenance.`;
    }
    if (!checkInDate) nextErrors.checkInDate = "Check-in date is required.";
    if (stayType === "Overnight") {
      if (!checkOutDate) nextErrors.checkOutDate = "Check-out date is required.";
      if (checkInDate && checkOutDate && !isCheckOutAfterCheckIn(checkInDate, checkOutDate)) {
        nextErrors.checkOutDate = "Check-out date must be after check-in date.";
      }
    }
    if (overlappingBooking) {
      nextErrors.roomNumber = `Overlaps active reservation ${overlappingBooking.id} (${overlappingBooking.guestName}).`;
    }
    if (parsedOverride > 0 && !overrideReason.trim()) {
      nextErrors.overrideReason = "Reason required for manual rate override.";
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    const savedBookingId = hotelActions.upsertBooking({
      id: booking?.id,
      guestId: guestId || undefined,
      guestName,
      phone,
      email,
      nationality,
      roomType,
      roomNumber,
      checkInDate,
      checkOutDate: stayType === "Day-Use" ? addDaysISO(checkInDate, 1) : checkOutDate,
      adults,
      children,
      source,
      stayType,
      mealPlan,
      tariffTier,
      baseRateNpr,
      rateOverrideNpr: parsedOverride > 0 ? parsedOverride : undefined,
      overrideReason: parsedOverride > 0 ? overrideReason.trim() : undefined,
      complimentaryNights,
      discountPct,
      earlyLateFeeNpr,
      splitFolio,
      cityLedgerAccountId: splitFolio ? cityLedgerAccountId : undefined,
      kycVerified,
      fnmisSynced,
      paymentStatus,
      bookingStatus,
      specialRequests,
      createGuestIfNew: !booking,
    });
    for (const addOnId of selectedAddOns) {
      const addOn = ROOM_ADD_ONS.find((item) => item.id === addOnId);
      const alreadyAdded = guestPortal.facilityBookings.some(
        (item) => item.bookingId === savedBookingId && item.title === addOn?.title,
      );
      if (!addOn || alreadyAdded) continue;
      guestActions.addFacilityBooking({
        bookingId: savedBookingId,
        guestName,
        roomNumber,
        facilityType: addOn.facilityType,
        title: addOn.title,
        date: checkInDate,
        timeSlot: addOn.timeSlot,
        guests: adults + children,
        providerOrNote: addOn.id.startsWith("event-")
          ? `Guest event: ${addOn.detail.split(" · ").at(-1)}`
          : "Added during room booking.",
        feeNpr: 0,
      });
    }
    onClose();
  }

  return (
    <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-3 sm:grid-cols-12">
      {!booking ? (
        <FormField
          label="Returning Guest (Quick Fill)"
          htmlFor={`${baseId}-guest-pick`}
          className="sm:col-span-12"
        >
          <select
            id={`${baseId}-guest-pick`}
            value={guestId}
            onChange={(e) => handleSelectExistingGuest(e.target.value)}
            className={controlBaseClass}
          >
            <option value="">New or walk-in guest</option>
            {guests.map((g) => (
              <option key={g.id} value={g.id}>
                {g.fullName} ({g.nationality}) {g.blacklisted ? "— BLACKLISTED" : ""}
              </option>
            ))}
          </select>
        </FormField>
      ) : null}

      {selectedGuestRecord?.blacklisted ? (
        <div className="sm:col-span-12 rounded border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-[14.5px] font-medium text-[#B91C1C]">
          Do-Not-Rent Alert: {selectedGuestRecord.blacklistReason}
        </div>
      ) : null}

      <FormField
        label="Guest Name"
        htmlFor={`${baseId}-guest-name`}
        required
        error={errors.guestName}
        className="sm:col-span-12"
      >
        <input
          id={`${baseId}-guest-name`}
          type="text"
          value={guestName}
          onChange={(e) => setGuestName(e.target.value)}
          placeholder="Full legal name"
          className={controlBaseClass}
        />
      </FormField>

      <FormField
        label="Phone"
        htmlFor={`${baseId}-phone`}
        required
        error={errors.phone}
        className="sm:col-span-6"
      >
        <input
          id={`${baseId}-phone`}
          type="tel"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          className={controlBaseClass}
        />
      </FormField>

      <FormField
        label="Email"
        htmlFor={`${baseId}-email`}
        required
        error={errors.email}
        className="sm:col-span-6"
      >
        <input
          id={`${baseId}-email`}
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className={controlBaseClass}
        />
      </FormField>

      <FormField label="Room Category" htmlFor={`${baseId}-rtype`} className="sm:col-span-5">
        <select
          id={`${baseId}-rtype`}
          value={roomType}
          onChange={(e) => handleRoomTypeChange(e.target.value as RoomCategory)}
          className={controlBaseClass}
        >
          <option value="Garden">Garden Rooms</option>
          <option value="Farm View">Farm View Suites</option>
          <option value="Family">Family Stays</option>

        </select>
      </FormField>

      <FormField
        label="Room Number"
        htmlFor={`${baseId}-rnum`}
        required
        error={errors.roomNumber}
        className="sm:col-span-7"
      >
        <select
          id={`${baseId}-rnum`}
          value={roomNumber}
          onChange={(e) => setRoomNumber(e.target.value)}
          className={controlBaseClass}
        >
          {matchingRooms.map((r) => (
            <option key={r.id} value={r.roomNumber}>
              Rm {r.roomNumber} · {r.status} (
              {formatMoneyFromNpr(r.nightlyRateNpr, settings.currency, settings.nrbRates)})
            </option>
          ))}
        </select>
      </FormField>

      <FormField label="Stay Type" htmlFor={`${baseId}-stay`} className="sm:col-span-4">
        <select
          id={`${baseId}-stay`}
          value={stayType}
          onChange={(e) => setStayType(e.target.value as StayType)}
          className={controlBaseClass}
        >
          <option value="Overnight">Overnight</option>
          <option value="Day-Use">Day-Use</option>
        </select>
      </FormField>

      <FormField
        label="Check-In Date"
        htmlFor={`${baseId}-checkin`}
        required
        error={errors.checkInDate}
        className="sm:col-span-4"
      >
        <input
          id={`${baseId}-checkin`}
          type="date"
          value={checkInDate}
          onChange={(e) => setCheckInDate(e.target.value)}
          className={`${controlBaseClass} font-mono tabular-nums`}
        />
      </FormField>

      <FormField
        label="Check-Out Date"
        htmlFor={`${baseId}-checkout`}
        required={stayType === "Overnight"}
        error={errors.checkOutDate}
        className="sm:col-span-4"
      >
        <input
          id={`${baseId}-checkout`}
          type="date"
          disabled={stayType === "Day-Use"}
          value={stayType === "Day-Use" ? addDaysISO(checkInDate, 1) : checkOutDate}
          onChange={(e) => setCheckOutDate(e.target.value)}
          className={`${controlBaseClass} font-mono tabular-nums`}
        />
      </FormField>

      <FormField label="Meal Plan" htmlFor={`${baseId}-meal`} className="sm:col-span-6">
        <select
          id={`${baseId}-meal`}
          value={mealPlan}
          onChange={(e) => setMealPlan(e.target.value as MealPlan)}
          className={controlBaseClass}
        >
          <option value="EP">Room Only (EP)</option>
          <option value="BB">With Breakfast (BB)</option>
          <option value="MAP">Breakfast &amp; Dinner (MAP)</option>
          <option value="AP">All Meals (AP)</option>
        </select>
      </FormField>

      <fieldset className="sm:col-span-12 rounded-md border border-[#E6E4DF] bg-white p-3.5">
        <legend className="px-1 text-[14px] font-semibold text-[#18181B]">Add an experience to this stay</legend>
        <p className="mb-3 text-[13.5px] text-[#6B6A65]">Choose an event, spa treatment, or gym session. You can leave this blank.</p>
        <div className="grid gap-2.5 sm:grid-cols-2">
          {ROOM_ADD_ONS.map((item) => {
            const checked = selectedAddOns.includes(item.id);
            return (
              <label key={item.id} className={`flex cursor-pointer items-center gap-3 rounded-md border p-2.5 transition ${checked ? "border-[#0F766E] bg-[#F0FDFA]" : "border-[#E6E4DF] hover:border-[#D5D2CA]"}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={item.image} alt="" className="h-14 w-16 shrink-0 rounded object-cover" />
                <span className="min-w-0 flex-1">
                  <span className="block text-[14.5px] font-semibold text-[#18181B]">{item.title}</span>
                  <span className="mt-0.5 block text-[13px] leading-snug text-[#6B6A65]">{item.detail}</span>
                </span>
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => setSelectedAddOns((current) => checked ? current.filter((id) => id !== item.id) : [...current, item.id])}
                  className="h-4 w-4 accent-[#0F766E]"
                  aria-label={`Add ${item.title} to stay`}
                />
              </label>
            );
          })}
        </div>
      </fieldset>

      <FormField label="Booking Source" htmlFor={`${baseId}-source`} className="sm:col-span-6">
        <select
          id={`${baseId}-source`}
          value={source}
          onChange={(e) => setSource(e.target.value as BookingSource)}
          className={controlBaseClass}
        >
          {BOOKING_SOURCES.map((src) => (
            <option key={src} value={src}>
              {src}
            </option>
          ))}
        </select>
      </FormField>

      <FormField label="Adults" htmlFor={`${baseId}-adults`} className="sm:col-span-3">
        <input
          id={`${baseId}-adults`}
          type="number"
          min={1}
          max={10}
          value={adults}
          onChange={(e) => setAdults(Math.max(1, Number(e.target.value) || 1))}
          className={`${controlBaseClass} font-mono tabular-nums`}
        />
      </FormField>

      <FormField label="Children" htmlFor={`${baseId}-children`} className="sm:col-span-3">
        <input
          id={`${baseId}-children`}
          type="number"
          min={0}
          max={10}
          value={children}
          onChange={(e) => setChildren(Math.max(0, Number(e.target.value) || 0))}
          className={`${controlBaseClass} font-mono tabular-nums`}
        />
      </FormField>

      <FormField label="Booking Status" htmlFor={`${baseId}-bstatus`} className="sm:col-span-3">
        <select
          id={`${baseId}-bstatus`}
          value={bookingStatus}
          onChange={(e) => setBookingStatus(e.target.value as BookingStatus)}
          className={controlBaseClass}
        >
          <option value="Confirmed">Confirmed</option>
          <option value="Checked-In">Checked-In</option>
          <option value="Checked-Out">Checked-Out</option>
          <option value="Cancelled">Cancelled</option>
        </select>
      </FormField>

      <FormField label="Payment Status" htmlFor={`${baseId}-pstatus`} className="sm:col-span-3">
        <select
          id={`${baseId}-pstatus`}
          value={paymentStatus}
          onChange={(e) => setPaymentStatus(e.target.value as PaymentStatus)}
          className={controlBaseClass}
        >
          <option value="Paid">Paid</option>
          <option value="Partial">Partial</option>
          <option value="Unpaid">Unpaid</option>
        </select>
      </FormField>

      {/* Rate Overrides, Comp Nights & Early/Late Fees */}
      <FormField
        label="Custom Price / Night (Rs.)"
        htmlFor={`${baseId}-override`}
        hint={canEditRates ? "Recorded in Activity Log" : `Locked for ${settings.activeRole}`}
        className="sm:col-span-4"
      >
        <input
          id={`${baseId}-override`}
          type="number"
          min={0}
          disabled={!canEditRates}
          value={rateOverrideStr}
          onChange={(e) => setRateOverrideStr(e.target.value)}
          placeholder="Leave blank for normal price"
          className={`${controlBaseClass} font-mono tabular-nums`}
        />
      </FormField>

      <FormField label="Discount (%)" htmlFor={`${baseId}-disc`} className="sm:col-span-3">
        <input
          id={`${baseId}-disc`}
          type="number"
          min={0}
          max={100}
          disabled={!canEditRates}
          value={discountPct}
          onChange={(e) => setDiscountPct(Math.max(0, Number(e.target.value) || 0))}
          className={`${controlBaseClass} font-mono tabular-nums`}
        />
      </FormField>

      <FormField label="Free Nights" htmlFor={`${baseId}-comp`} className="sm:col-span-2">
        <input
          id={`${baseId}-comp`}
          type="number"
          min={0}
          max={nights}
          disabled={!canEditRates}
          value={complimentaryNights}
          onChange={(e) => setComplimentaryNights(Math.max(0, Number(e.target.value) || 0))}
          className={`${controlBaseClass} font-mono tabular-nums`}
        />
      </FormField>

      <FormField label="Early/Late Fee (NPR)" htmlFor={`${baseId}-fee`} className="sm:col-span-3">
        <input
          id={`${baseId}-fee`}
          type="number"
          min={0}
          value={earlyLateFeeNpr}
          onChange={(e) => setEarlyLateFeeNpr(Math.max(0, Number(e.target.value) || 0))}
          className={`${controlBaseClass} font-mono tabular-nums`}
        />
      </FormField>

      {parsedOverride > 0 ? (
        <FormField
          label="Reason for Custom Price"
          htmlFor={`${baseId}-reason`}
          required
          error={errors.overrideReason}
          className="sm:col-span-12"
        >
          <input
            id={`${baseId}-reason`}
            type="text"
            value={overrideReason}
            onChange={(e) => setOverrideReason(e.target.value)}
            placeholder="Manager approval / group discount"
            className={controlBaseClass}
          />
        </FormField>
      ) : null}

      {/* Split Folio & Digital ID Verification */}
      <div className="sm:col-span-12 grid grid-cols-1 gap-2.5 rounded-md border border-[#E6E4DF] bg-white p-3 sm:grid-cols-12">
        <label className="flex items-center gap-2 text-[14.5px] font-medium text-[#18181B] sm:col-span-6">
          <input
            type="checkbox"
            checked={splitFolio}
            onChange={(e) => setSplitFolio(e.target.checked)}
            className="h-4 w-4 accent-[#0F766E]"
          />
          <span>Split Bill (Send Room Cost to Company Account)</span>
        </label>

        {splitFolio ? (
          <select
            aria-label="Company credit account"
            value={cityLedgerAccountId}
            onChange={(e) => setCityLedgerAccountId(e.target.value)}
            className={`${controlBaseClass} sm:col-span-6`}
          >
            {cityLedger.map((c) => (
              <option key={c.id} value={c.id}>
                {c.companyName} ({c.category})
              </option>
            ))}
          </select>
        ) : null}

        <label className="flex items-center gap-2 text-[14.5px] font-medium text-[#18181B] sm:col-span-6">
          <input
            type="checkbox"
            checked={kycVerified}
            onChange={(e) => setKycVerified(e.target.checked)}
            className="h-4 w-4 accent-[#0F766E]"
          />
          <span>Guest ID Verified</span>
        </label>
      </div>

      {preArrival || roomDnd ? (
        <div className="sm:col-span-12 space-y-2 rounded-md border border-[#E6E4DF] border-l-2 border-l-[#0F766E] bg-white px-3.5 py-2.5 text-[14.5px]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-medium text-[#18181B]">Guest Portal Preferences</span>
            {roomDnd ? (
              <span className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#B91C1C]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#DC2626]" />
                DND Active
              </span>
            ) : null}
          </div>
          {preArrival ? (
            <div className="grid grid-cols-1 gap-x-4 gap-y-1 text-[#52525B] sm:grid-cols-2">
              <p>
                ETA:{" "}
                <span className="font-mono font-medium text-[#18181B]">
                  {preArrival.etaTime || "Not set"}
                </span>
                {preArrival.flightNumber ? ` (${preArrival.flightNumber})` : ""}
              </p>
              <p>
                Setup:{" "}
                <span className="font-medium text-[#18181B]">
                  {preArrival.bedSetup} · {preArrival.pillowPref}
                </span>
              </p>
              {preArrival.specialOccasion !== "None" ? (
                <p>
                  Occasion:{" "}
                  <span className="font-medium text-[#18181B]">{preArrival.specialOccasion}</span>
                </p>
              ) : null}
              {preArrival.companions.length > 0 ? (
                <p>
                  Companions:{" "}
                  <span className="font-medium text-[#18181B]">
                    {preArrival.companions.map((c) => c.fullName).join(", ")}
                  </span>
                </p>
              ) : null}
              {preArrival.upsellsSelected.length > 0 ? (
                <p className="sm:col-span-2">
                  Requested Extras:{" "}
                  <span className="font-medium text-[#18181B]">
                    {preArrival.upsellsSelected.join(", ")}
                  </span>
                </p>
              ) : null}
            </div>
          ) : null}
        </div>
      ) : null}

      <div className="sm:col-span-12 rounded-md border border-[#E6E4DF] bg-white px-3.5 py-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-[14.5px]">
          <span className="text-[#6B6A65]">
            Estimated Stay Total (<span className="font-mono">{nights}</span>{" "}
            {nights === 1 ? "night" : "nights"} · {mealPlan} · {tariffTier})
          </span>
          <span className="font-mono text-[16.5px] font-semibold tabular-nums text-[#18181B]">
            {formatMoneyFromNpr(computedTotalNpr, settings.currency, settings.nrbRates)}
          </span>
        </div>
      </div>

      <FormField
        label="Special Requests"
        htmlFor={`${baseId}-requests`}
        className="sm:col-span-12"
      >
        <textarea
          id={`${baseId}-requests`}
          rows={2}
          value={specialRequests}
          onChange={(e) => setSpecialRequests(e.target.value)}
          placeholder="Arrival ETA, dietary needs, trekking transfers..."
          className={controlBaseClass}
        />
      </FormField>

      <div className="sm:col-span-12 flex flex-col-reverse gap-2 border-t border-[#E6E4DF] pt-3 sm:flex-row sm:items-center sm:justify-between">
        {booking ? (
          <Link
            href={`/guest?booking=${encodeURIComponent(booking.id)}${booking.roomNumber ? `&room=${encodeURIComponent(booking.roomNumber)}` : ""}`}
            className="text-[14.5px] font-medium text-[#0F766E] hover:underline"
          >
            Open Guest Stay Portal →
          </Link>
        ) : (
          <span />
        )}
        <div className="flex flex-col-reverse gap-2 sm:flex-row">
          <button type="button" onClick={onClose} className={secondaryButtonClass}>
            Cancel
          </button>
          <button type="submit" className={primaryButtonClass}>
            {booking ? "Save Reservation" : "Create Reservation"}
          </button>
        </div>
      </div>
    </form>
  );
}

export function BookingDrawer({
  open,
  booking,
  defaultRoomNumber,
  defaultCheckIn,
  onClose,
}: {
  open: boolean;
  booking: Booking | null;
  defaultRoomNumber?: string;
  defaultCheckIn?: string;
  onClose: () => void;
}) {
  return (
    <SlideOver
      open={open}
      onClose={onClose}
      title={booking ? `Booking ${booking.id}` : "New Booking"}
      subtitle={
        booking
          ? `${booking.guestName} · Room ${booking.roomNumber} · ${booking.mealPlan}`
          : undefined
      }
      size="xl"
    >
      {open ? (
        <BookingForm
          key={`${booking?.id ?? "new"}-${defaultRoomNumber ?? ""}-${defaultCheckIn ?? ""}`}
          booking={booking}
          defaultRoomNumber={defaultRoomNumber}
          defaultCheckIn={defaultCheckIn}
          onClose={onClose}
        />
      ) : null}
    </SlideOver>
  );
}

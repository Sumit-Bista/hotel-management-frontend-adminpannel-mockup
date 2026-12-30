"use client";

import { useMemo, useState, type FormEvent } from "react";
import { BikeRideIcon, KeyIcon } from "./guest-icons";
import { useActiveGuestContext } from "./use-active-guest";
import {
  controlBaseClass,
  FormField,
  NoticeBanner,
  primaryButtonClass,
} from "@/components/ui/form-field";
import { PageHeader } from "@/components/ui/page-header";
import { StatusBadge } from "@/components/ui/status-badge";
import { guestActions } from "@/lib/guest-store";
import type { RentalVehicleType } from "@/lib/guest-types";
import { formatShortDate } from "@/lib/hotel-utils";

interface VehicleSpec {
  type: RentalVehicleType;
  label: string;
  tagline: string;
  models: readonly string[];
}

const VEHICLES: readonly VehicleSpec[] = [
  {
    type: "Bike",
    label: "Bike",
    tagline: "Motorbike for highway & hill roads",
    models: ["150cc Commuter Motorbike", "200cc Adventure Bike", "250cc Touring Bike"],
  },
  {
    type: "Car",
    label: "Car",
    tagline: "Air-conditioned private car for family or trips",
    models: ["Compact Hatchback", "Comfort Sedan", "4WD SUV (With Driver Option)"],
  },
  {
    type: "Scooter",
    label: "Scooter",
    tagline: "Easy automatic ride for market & town errands",
    models: ["125cc Automatic Scooter", "110cc City Scooter"],
  },
  {
    type: "Bicycle",
    label: "Bicycle",
    tagline: "Quiet paths, village trails & morning exercise",
    models: ["21-Speed Hybrid Bicycle", "Mountain Trail Bicycle", "City Cruiser"],
  },
];

const PICKUP_TIMES = ["08:00", "09:30", "11:00", "14:00", "16:00"] as const;
const DURATIONS = [
  "Half Day (4 hrs)",
  "Full Day (24 hrs)",
  "2 Days",
  "3 Days",
] as const;

export function GuestRentView() {
  const { hotel, portal, booking } = useActiveGuestContext();
  const [selectedType, setSelectedType] = useState<RentalVehicleType>("Bike");
  const [modelLabel, setModelLabel] = useState<string>(VEHICLES[0].models[0]);
  const [pickupDate, setPickupDate] = useState(hotel.today);
  const [pickupTime, setPickupTime] = useState<string>(PICKUP_TIMES[1]);
  const [durationLabel, setDurationLabel] = useState<string>(DURATIONS[1]);
  const [quantity, setQuantity] = useState("1");
  const [guestName, setGuestName] = useState(booking?.guestName ?? "");
  const [phone, setPhone] = useState(booking?.phone ?? "");
  const [notes, setNotes] = useState("");
  const [notice, setNotice] = useState("");

  const activeVehicle = VEHICLES.find((v) => v.type === selectedType) ?? VEHICLES[0];

  const myRentals = useMemo(() => {
    const all = portal.rentalRequests ?? [];
    if (!booking) return all;
    return all.filter((r) => r.bookingId === booking.id);
  }, [booking, portal.rentalRequests]);

  function handleSelectVehicle(spec: VehicleSpec) {
    setSelectedType(spec.type);
    setModelLabel(spec.models[0]);
  }

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const cleanName = booking?.guestName ?? (guestName.trim() || "Guest");
    if (!booking && !guestName.trim()) {
      setNotice("Please enter your name before sending a rental request.");
      return;
    }

    const req = guestActions.requestRental({
      bookingId: booking?.id,
      guestName: cleanName,
      roomNumber: booking?.roomNumber,
      phone: phone.trim() || booking?.phone,
      vehicleType: selectedType,
      modelLabel,
      pickupDate,
      pickupTime,
      durationLabel,
      quantity: Math.max(1, Number(quantity) || 1),
      notes: notes.trim() || "Standard safety kit requested",
    });

    setNotes("");
    setNotice(
      `${req.vehicleType} rental request sent to reception for ${formatShortDate(pickupDate, "AD")} at ${pickupTime}.`,
    );
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Rent a Vehicle"
        description="Choose a bike, car, scooter, or bicycle for your stay. Reception will confirm availability and key handover."
      />

      {notice ? (
        <NoticeBanner message={notice} onDismiss={() => setNotice("")} />
      ) : null}

      {/* Vehicle Option Cards */}
      <section aria-label="Vehicle options" className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {VEHICLES.map((v) => {
          const active = v.type === selectedType;
          return (
            <button
              key={v.type}
              type="button"
              onClick={() => handleSelectVehicle(v)}
              aria-pressed={active}
              className={`flex min-w-0 flex-col justify-between gap-2 rounded-lg border p-4 text-left transition-colors ${
                active
                  ? "border-[#0F766E] bg-[#F0FDFA]"
                  : "border-[#E6E4DF] bg-white hover:border-[#D5D2CA]"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[16px] font-semibold text-[#18181B]">
                  {v.label}
                </span>
                {v.type === "Bicycle" || v.type === "Bike" || v.type === "Scooter" ? (
                  <BikeRideIcon
                    className={`h-4 w-4 shrink-0 ${active ? "text-[#0F766E]" : "text-[#6B6A65]"}`}
                  />
                ) : (
                  <KeyIcon
                    className={`h-4 w-4 shrink-0 ${active ? "text-[#0F766E]" : "text-[#6B6A65]"}`}
                  />
                )}
              </div>
              <p className="text-[13px] leading-snug text-[#6B6A65]">{v.tagline}</p>
            </button>
          );
        })}
      </section>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Request Form */}
        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-lg border border-[#E6E4DF] bg-white p-5 sm:p-6 lg:col-span-7"
        >
          <div className="border-b border-[#E6E4DF] pb-3">
            <h2 className="text-[16px] font-semibold text-[#18181B]">
              {activeVehicle.label} Rental Details
            </h2>
            <p className="mt-0.5 text-[13px] text-[#6B6A65]">{activeVehicle.tagline}</p>
          </div>

          {!booking ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <FormField label="Your Name" htmlFor="rent-guest-name" required>
                <input
                  id="rent-guest-name"
                  required
                  type="text"
                  value={guestName}
                  onChange={(e) => setGuestName(e.target.value)}
                  placeholder="Full name"
                  className={controlBaseClass}
                />
              </FormField>
              <FormField label="Phone" htmlFor="rent-guest-phone">
                <input
                  id="rent-guest-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+977-98..."
                  className={`${controlBaseClass} font-mono`}
                />
              </FormField>
            </div>
          ) : null}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <FormField label="Model / Preference" htmlFor="rent-model">
              <select
                id="rent-model"
                value={modelLabel}
                onChange={(e) => setModelLabel(e.target.value)}
                className={`${controlBaseClass} select-chevron`}
              >
                {activeVehicle.models.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </FormField>

            <FormField label="Duration" htmlFor="rent-duration">
              <select
                id="rent-duration"
                value={durationLabel}
                onChange={(e) => setDurationLabel(e.target.value)}
                className={`${controlBaseClass} select-chevron`}
              >
                {DURATIONS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </FormField>

            <FormField label="Pickup Date" htmlFor="rent-date">
              <input
                id="rent-date"
                type="date"
                value={pickupDate}
                onChange={(e) => setPickupDate(e.target.value)}
                className={`${controlBaseClass} font-mono`}
              />
            </FormField>

            <FormField label="Pickup Time" htmlFor="rent-time">
              <select
                id="rent-time"
                value={pickupTime}
                onChange={(e) => setPickupTime(e.target.value)}
                className={`${controlBaseClass} select-chevron font-mono`}
              >
                {PICKUP_TIMES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </FormField>

            <FormField label="Quantity" htmlFor="rent-qty">
              <input
                id="rent-qty"
                type="number"
                min={1}
                max={5}
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className={`${controlBaseClass} font-mono`}
              />
            </FormField>

            {booking ? (
              <FormField label="Contact Number (Optional)" htmlFor="rent-phone-opt">
                <input
                  id="rent-phone-opt"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+977-98..."
                  className={`${controlBaseClass} font-mono`}
                />
              </FormField>
            ) : null}
          </div>

          <FormField label="Notes (Helmet size, driver option, or destination)" htmlFor="rent-notes">
            <textarea
              id="rent-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Need 2 helmets / with driver / visiting nearby market"
              className={`${controlBaseClass} resize-none`}
            />
          </FormField>

          <button type="submit" className={`${primaryButtonClass} w-full justify-center py-2.5 sm:w-auto`}>
            Send {activeVehicle.label} Rental Request
          </button>
        </form>

        {/* Your Rental Requests */}
        <section className="rounded-lg border border-[#E6E4DF] bg-white p-5 sm:p-6 lg:col-span-5">
          <div className="border-b border-[#E6E4DF] pb-3">
            <h2 className="text-[16px] font-semibold text-[#18181B]">
              Your Rental Requests ({myRentals.length})
            </h2>
          </div>

          {myRentals.length === 0 ? (
            <p className="py-6 text-[13.5px] text-[#6B6A65]">
              No vehicle rental requests yet.
            </p>
          ) : (
            <div className="mt-1 divide-y divide-[#E6E4DF]">
              {myRentals.map((req) => (
                <div key={req.id} className="space-y-1.5 py-3 text-[13.5px] last:pb-0">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-semibold text-[#18181B]">
                        {req.vehicleType} · {req.modelLabel}
                        {req.quantity > 1 ? ` (x${req.quantity})` : ""}
                      </p>
                      <p className="mt-0.5 font-mono text-[12px] text-[#6B6A65]">
                        {formatShortDate(req.pickupDate, "AD")} · {req.pickupTime} · {req.durationLabel}
                      </p>
                    </div>
                    <StatusBadge
                      label={req.status}
                      tone={
                        req.status === "Accepted" || req.status === "Completed"
                          ? "green"
                          : req.status === "Rejected"
                            ? "red"
                            : "amber"
                      }
                    />
                  </div>
                  {req.notes ? (
                    <p className="text-[12.5px] text-[#6B6A65]">{req.notes}</p>
                  ) : null}
                  {req.staffNote ? (
                    <p className="text-[12.5px] font-medium text-[#0F766E]">
                      Reception: {req.staffNote}
                    </p>
                  ) : null}
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

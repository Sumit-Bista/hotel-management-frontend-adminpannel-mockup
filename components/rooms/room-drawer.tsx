"use client";

import { useId, useState, type FormEvent } from "react";
import {
  controlBaseClass,
  FormField,
  primaryButtonClass,
  secondaryButtonClass,
} from "@/components/ui/form-field";
import { SlideOver } from "@/components/ui/slide-over";
import { guestActions, useGuestPortalStore } from "@/lib/guest-store";
import { hotelActions, useHotelStore } from "@/lib/hotel-store";
import type { Room, RoomCategory, RoomStatus } from "@/lib/types";

const PRESET_AMENITIES = [
  "A/C",
  "Balcony View",
  "Garden View",
  "Himalayan View",
  "Study Table",
  "Smart TV",
  "Free Wi-Fi",
  "Rain Shower",
  "Bathtub",
  "Minibar",
  "Fireplace",
  "Safe",
];

function RoomForm({ room, onClose }: { room: Room | null; onClose: () => void }) {
  const { rooms } = useHotelStore();
  const portal = useGuestPortalStore();
  const baseId = useId();
  const currentRoomNum = room?.roomNumber ?? "";
  const isDnd = Boolean(currentRoomNum && portal.dndByRoom[currentRoomNum]);

  const [roomNumber, setRoomNumber] = useState(room?.roomNumber ?? "");
  const [floor, setFloor] = useState(String(room?.floor ?? 1));
  const [category, setCategory] = useState<RoomCategory>(room?.category ?? "Garden");
  const [bedType, setBedType] = useState(room?.bedType ?? "Queen");
  const [maxGuests, setMaxGuests] = useState(String(room?.maxGuests ?? 2));
  const [nightlyRateNpr, setNightlyRateNpr] = useState(String(room?.nightlyRateNpr ?? 11500));
  const [status, setStatus] = useState<RoomStatus>(room?.status ?? "Vacant Clean");
  const [amenitiesText, setAmenitiesText] = useState(
    room ? room.amenities.join(", ") : "A/C, Balcony View, Study Table, Smart TV, Free Wi-Fi",
  );
  const [errors, setErrors] = useState<Record<string, string>>({});

  const selectedAmenities = amenitiesText
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  function togglePresetAmenity(amenity: string) {
    const exists = selectedAmenities.some(
      (item) => item.toLowerCase() === amenity.toLowerCase(),
    );
    if (exists) {
      setAmenitiesText(
        selectedAmenities
          .filter((item) => item.toLowerCase() !== amenity.toLowerCase())
          .join(", "),
      );
    } else {
      setAmenitiesText([...selectedAmenities, amenity].join(", "));
    }
  }

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const nextErrors: Record<string, string> = {};
    const trimmedNumber = roomNumber.trim();
    const parsedFloor = Number(floor);
    const parsedMax = Number(maxGuests);
    const parsedRate = Number(nightlyRateNpr);

    if (!trimmedNumber) {
      nextErrors.roomNumber = "Room number is required.";
    } else if (
      rooms.some(
        (r) =>
          r.id !== room?.id && r.roomNumber.toLowerCase() === trimmedNumber.toLowerCase(),
      )
    ) {
      nextErrors.roomNumber = `Room ${trimmedNumber} already exists.`;
    }
    if (!Number.isFinite(parsedFloor) || parsedFloor < 1) {
      nextErrors.floor = "Enter a valid floor number.";
    }
    if (!bedType.trim()) nextErrors.bedType = "Bed type is required.";
    if (!Number.isFinite(parsedMax) || parsedMax < 1) {
      nextErrors.maxGuests = "At least 1 guest required.";
    }
    if (!Number.isFinite(parsedRate) || parsedRate <= 0) {
      nextErrors.nightlyRateNpr = "Rate must be greater than 0.";
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    hotelActions.upsertRoom({
      id: room?.id,
      roomNumber: trimmedNumber,
      floor: parsedFloor,
      category,
      bedType,
      maxGuests: parsedMax,
      nightlyRateNpr: parsedRate,
      amenities: selectedAmenities,
      status,
    });
    onClose();
  }

  return (
    <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-4 sm:grid-cols-12">
      <FormField
        label="Room Number"
        htmlFor={`${baseId}-num`}
        required
        error={errors.roomNumber}
        className="sm:col-span-4"
      >
        <input
          id={`${baseId}-num`}
          type="text"
          value={roomNumber}
          onChange={(e) => setRoomNumber(e.target.value)}
          className={`${controlBaseClass} font-mono tabular-nums`}
        />
      </FormField>

      <FormField
        label="Floor"
        htmlFor={`${baseId}-floor`}
        required
        error={errors.floor}
        className="sm:col-span-4"
      >
        <input
          id={`${baseId}-floor`}
          type="number"
          min={1}
          max={50}
          value={floor}
          onChange={(e) => setFloor(e.target.value)}
          className={`${controlBaseClass} font-mono tabular-nums`}
        />
      </FormField>

      <FormField label="Category" htmlFor={`${baseId}-category`} className="sm:col-span-4">
        <select
          id={`${baseId}-category`}
          value={category}
          onChange={(e) => setCategory(e.target.value as RoomCategory)}
          className={controlBaseClass}
        >
          <option value="Garden">Garden Rooms</option>
          <option value="Farm View">Farm View Suites</option>
          <option value="Family">Family Stays</option>

        </select>
      </FormField>

      <FormField
        label="Bed Type"
        htmlFor={`${baseId}-bed`}
        required
        error={errors.bedType}
        className="sm:col-span-5"
      >
        <input
          id={`${baseId}-bed`}
          type="text"
          value={bedType}
          onChange={(e) => setBedType(e.target.value)}
          className={controlBaseClass}
        />
      </FormField>

      {room ? (
        <div className="sm:col-span-12 flex items-center justify-between rounded-md border border-[#E6E4DF] bg-white px-3.5 py-2.5 text-[14.5px]">
          <span className="font-medium text-[#18181B]">
            Do Not Disturb (DND) {isDnd ? "Active" : "Off"}
          </span>
          <button
            type="button"
            onClick={() => guestActions.toggleDnd(room.roomNumber, `Front Desk`)}
            className={`rounded-md border px-2.5 py-1 text-[14px] font-medium transition-colors ${
              isDnd
                ? "border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C]"
                : "border-[#D5D2CA] bg-white text-[#18181B] hover:bg-[#F8F7F4]"
            }`}
          >
            {isDnd ? "Turn Off DND" : "Enable DND"}
          </button>
        </div>
      ) : null}

      <FormField
        label="Max Guests"
        htmlFor={`${baseId}-max`}
        required
        error={errors.maxGuests}
        className="sm:col-span-3"
      >
        <input
          id={`${baseId}-max`}
          type="number"
          min={1}
          max={10}
          value={maxGuests}
          onChange={(e) => setMaxGuests(e.target.value)}
          className={`${controlBaseClass} font-mono tabular-nums`}
        />
      </FormField>

      <FormField
        label="Base Rate (NPR)"
        htmlFor={`${baseId}-rate`}
        required
        error={errors.nightlyRateNpr}
        className="sm:col-span-4"
      >
        <input
          id={`${baseId}-rate`}
          type="number"
          min={1}
          value={nightlyRateNpr}
          onChange={(e) => setNightlyRateNpr(e.target.value)}
          className={`${controlBaseClass} font-mono tabular-nums`}
        />
      </FormField>

      <FormField label="Live Status" htmlFor={`${baseId}-status`} className="sm:col-span-12">
        <select
          id={`${baseId}-status`}
          value={status}
          onChange={(e) => setStatus(e.target.value as RoomStatus)}
          className={controlBaseClass}
        >
          <option value="Vacant Clean">Vacant Clean</option>
          <option value="Inspected">Inspected</option>
          <option value="Occupied">Occupied</option>
          <option value="Vacant Dirty">Vacant Dirty</option>
          <option value="Out of Order">Out of Order</option>
        </select>
      </FormField>

      <FormField
        label="Amenities (comma-separated)"
        htmlFor={`${baseId}-amenities`}
        className="sm:col-span-12"
      >
        <input
          id={`${baseId}-amenities`}
          type="text"
          value={amenitiesText}
          onChange={(e) => setAmenitiesText(e.target.value)}
          className={controlBaseClass}
        />
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          {PRESET_AMENITIES.map((amenity) => {
            const active = selectedAmenities.some(
              (item) => item.toLowerCase() === amenity.toLowerCase(),
            );
            return (
              <button
                key={amenity}
                type="button"
                onClick={() => togglePresetAmenity(amenity)}
                className={`rounded-md border px-2.5 py-1 text-[14px] transition-colors ${
                  active
                    ? "border-[#0F766E] bg-[#F0FDFA] font-medium text-[#0F766E]"
                    : "border-[#E6E4DF] bg-white text-[#6B6A65] hover:text-[#18181B]"
                }`}
              >
                {amenity}
              </button>
            );
          })}
        </div>
      </FormField>

      <div className="sm:col-span-12 flex flex-col-reverse gap-2 border-t border-[#E6E4DF] pt-3 sm:flex-row sm:justify-end">
        <button type="button" onClick={onClose} className={secondaryButtonClass}>
          Cancel
        </button>
        <button type="submit" className={primaryButtonClass}>
          {room ? "Save Room" : "Add Room"}
        </button>
      </div>
    </form>
  );
}

export function RoomDrawer({
  open,
  room,
  onClose,
}: {
  open: boolean;
  room: Room | null;
  onClose: () => void;
}) {
  return (
    <SlideOver
      open={open}
      onClose={onClose}
      title={room ? `Room ${room.roomNumber}` : "Add Room"}
      subtitle={room ? `Floor ${room.floor} · ${room.category}` : undefined}
      size="md"
    >
      {open ? <RoomForm key={room?.id ?? "new-room"} room={room} onClose={onClose} /> : null}
    </SlideOver>
  );
}

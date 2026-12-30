"use client";

import { useId, useState, type ChangeEvent, type FormEvent } from "react";
import {
  controlBaseClass,
  FormField,
  primaryButtonClass,
  secondaryButtonClass,
} from "@/components/ui/form-field";
import { SlideOver } from "@/components/ui/slide-over";
import { hotelActions } from "@/lib/hotel-store";
import type { Guest, IdType } from "@/lib/types";

function GuestForm({ guest, onClose }: { guest: Guest | null; onClose: () => void }) {
  const baseId = useId();

  const [fullName, setFullName] = useState(guest?.fullName ?? "");
  const [phone, setPhone] = useState(guest?.phone ?? "");
  const [email, setEmail] = useState(guest?.email ?? "");
  const [idType, setIdType] = useState<IdType>(guest?.idType ?? "Citizenship");
  const [idNumber, setIdNumber] = useState(guest?.idNumber ?? "");
  const [idScanAttached, setIdScanAttached] = useState(guest?.idScanAttached ?? false);
  const [idScanName, setIdScanName] = useState(guest?.idScanName ?? "");
  const [addressNationality, setAddressNationality] = useState(
    guest?.addressNationality ?? "",
  );
  const [stayCount, setStayCount] = useState(String(guest?.stayCount ?? 0));
  const [loyaltyPoints, setLoyaltyPoints] = useState(String(guest?.loyaltyPoints ?? 0));
  const [vip, setVip] = useState<boolean>(guest?.vip ?? false);
  const [blacklisted, setBlacklisted] = useState<boolean>(guest?.blacklisted ?? false);
  const [blacklistReason, setBlacklistReason] = useState(guest?.blacklistReason ?? "");
  const [dietaryPreference, setDietaryPreference] = useState(
    guest?.dietaryPreference ?? "Garden",
  );
  const [roomPreference, setRoomPreference] = useState(guest?.roomPreference ?? "");
  const [notes, setNotes] = useState(guest?.notes ?? "");
  const [errors, setErrors] = useState<Record<string, string>>({});

  function handleFileAttach(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setIdScanAttached(true);
    setIdScanName(file.name);
  }

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const nextErrors: Record<string, string> = {};
    if (!fullName.trim()) nextErrors.fullName = "Full name is required.";
    if (!phone.trim()) nextErrors.phone = "Phone number is required.";
    if (!email.trim()) nextErrors.email = "Email is required.";
    if (!idNumber.trim()) nextErrors.idNumber = "ID number is required.";
    if (!addressNationality.trim()) nextErrors.addressNationality = "Address is required.";
    if (blacklisted && !blacklistReason.trim()) {
      nextErrors.blacklistReason = "Reason required when flagging Do-Not-Rent.";
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    hotelActions.upsertGuest({
      id: guest?.id,
      fullName,
      phone,
      email,
      nationality: guest?.nationality ?? "Nepal",
      idType,
      idNumber,
      visaNumber: guest?.visaNumber ?? "",
      visaExpiry: guest?.visaExpiry ?? "",
      idScanAttached,
      idScanName,
      addressNationality,
      stayCount: Math.max(0, Number(stayCount) || 0),
      vip,
      blacklisted,
      blacklistReason,
      dietaryPreference,
      roomPreference,
      loyaltyPoints: Math.max(0, Number(loyaltyPoints) || 0),
      fnmisStatus: guest?.fnmisStatus ?? "Not Required",
      notes,
    });
    onClose();
  }

  return (
    <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-3.5 sm:grid-cols-12">
      <FormField
        label="Full Name"
        htmlFor={`${baseId}-name`}
        required
        error={errors.fullName}
        className="sm:col-span-12"
      >
        <input
          id={`${baseId}-name`}
          type="text"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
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

      <FormField label="ID Document Type" htmlFor={`${baseId}-idtype`} className="sm:col-span-5">
        <select
          id={`${baseId}-idtype`}
          value={idType}
          onChange={(e) => setIdType(e.target.value as IdType)}
          className={controlBaseClass}
        >
          <option value="Citizenship">Citizenship</option>
          <option value="National ID">National ID</option>
          <option value="Driver's License">Driver&apos;s License</option>
          <option value="Passport">Passport</option>
        </select>
      </FormField>

      <FormField
        label="ID Number"
        htmlFor={`${baseId}-idnum`}
        required
        error={errors.idNumber}
        className="sm:col-span-7"
      >
        <input
          id={`${baseId}-idnum`}
          type="text"
          value={idNumber}
          onChange={(e) => setIdNumber(e.target.value)}
          className={`${controlBaseClass} font-mono`}
        />
      </FormField>

      <FormField
        label="Upload ID Copy"
        htmlFor={`${baseId}-scan`}
        hint={idScanAttached ? `Saved: ${idScanName}` : "Attach guest ID photo or PDF"}
        className="sm:col-span-12"
      >
        <input
          id={`${baseId}-scan`}
          type="file"
          accept="image/*,.pdf"
          onChange={handleFileAttach}
          className={controlBaseClass}
        />
      </FormField>

      <FormField
        label="Address"
        htmlFor={`${baseId}-addr`}
        required
        error={errors.addressNationality}
        className="sm:col-span-6"
      >
        <input
          id={`${baseId}-addr`}
          type="text"
          value={addressNationality}
          onChange={(e) => setAddressNationality(e.target.value)}
          className={controlBaseClass}
        />
      </FormField>

      <FormField label="Stays" htmlFor={`${baseId}-stays`} className="sm:col-span-3">
        <input
          id={`${baseId}-stays`}
          type="number"
          min={0}
          value={stayCount}
          onChange={(e) => setStayCount(e.target.value)}
          className={`${controlBaseClass} font-mono`}
        />
      </FormField>

      <FormField label="Loyalty Pts" htmlFor={`${baseId}-pts`} className="sm:col-span-3">
        <input
          id={`${baseId}-pts`}
          type="number"
          min={0}
          value={loyaltyPoints}
          onChange={(e) => setLoyaltyPoints(e.target.value)}
          className={`${controlBaseClass} font-mono`}
        />
      </FormField>

      <FormField label="Dietary Preference" htmlFor={`${baseId}-diet`} className="sm:col-span-6">
        <input
          id={`${baseId}-diet`}
          type="text"
          value={dietaryPreference}
          onChange={(e) => setDietaryPreference(e.target.value)}
          className={controlBaseClass}
        />
      </FormField>

      <FormField label="Room Preference" htmlFor={`${baseId}-rpref`} className="sm:col-span-6">
        <input
          id={`${baseId}-rpref`}
          type="text"
          value={roomPreference}
          onChange={(e) => setRoomPreference(e.target.value)}
          className={controlBaseClass}
        />
      </FormField>

      <div className="sm:col-span-6">
        <label className="flex cursor-pointer items-center gap-2 rounded border border-[#E6E4DF] bg-white px-3 py-2 text-[14px] text-[#18181B]">
          <input
            type="checkbox"
            checked={vip}
            onChange={(e) => setVip(e.target.checked)}
            className="h-4 w-4 accent-[#0F766E]"
          />
          <span className="font-medium">VIP Guest</span>
        </label>
      </div>

      <div className="sm:col-span-6">
        <label className="flex cursor-pointer items-center gap-2 rounded border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-[14px] text-[#B91C1C]">
          <input
            type="checkbox"
            checked={blacklisted}
            onChange={(e) => setBlacklisted(e.target.checked)}
            className="h-4 w-4 accent-[#DC2626]"
          />
          <span className="font-medium">Block Guest (Do Not Allow Booking)</span>
        </label>
      </div>

      {blacklisted ? (
        <FormField
          label="Reason for Blocking Guest"
          htmlFor={`${baseId}-blreason`}
          required
          error={errors.blacklistReason}
          className="sm:col-span-12"
        >
          <input
            id={`${baseId}-blreason`}
            type="text"
            value={blacklistReason}
            onChange={(e) => setBlacklistReason(e.target.value)}
            className={controlBaseClass}
          />
        </FormField>
      ) : null}

      <FormField label="Internal Notes" htmlFor={`${baseId}-notes`} className="sm:col-span-12">
        <textarea
          id={`${baseId}-notes`}
          rows={2}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          className={controlBaseClass}
        />
      </FormField>

      <div className="sm:col-span-12 flex flex-col-reverse gap-2 border-t border-[#E6E4DF] pt-3 sm:flex-row sm:justify-end">
        <button type="button" onClick={onClose} className={secondaryButtonClass}>
          Cancel
        </button>
        <button type="submit" className={primaryButtonClass}>
          {guest ? "Save Guest Profile" : "Add Guest"}
        </button>
      </div>
    </form>
  );
}

export function GuestDrawer({
  open,
  guest,
  onClose,
}: {
  open: boolean;
  guest: Guest | null;
  onClose: () => void;
}) {
  return (
    <SlideOver
      open={open}
      onClose={onClose}
      title={guest ? guest.fullName : "Add Guest"}
      subtitle={
        guest
          ? `${guest.id} · ${guest.nationality} · ${guest.loyaltyPoints} pts`
          : undefined
      }
      size="lg"
    >
      {open ? <GuestForm key={guest?.id ?? "new-guest"} guest={guest} onClose={onClose} /> : null}
    </SlideOver>
  );
}

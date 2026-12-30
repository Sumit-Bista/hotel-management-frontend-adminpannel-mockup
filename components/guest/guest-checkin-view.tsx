"use client";

import { Suspense, useEffect, useId, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { useSearchParams } from "next/navigation";
import { MapPinIcon, PlusIcon } from "./guest-icons";
import { useActiveGuestContext } from "./use-active-guest";
import {
  compactActionButtonClass,
  compactDangerActionClass,
  controlBaseClass,
  FormField,
  NoticeBanner,
  primaryButtonClass,
  TabStrip,
} from "@/components/ui/form-field";
import { PageHeader } from "@/components/ui/page-header";
import { StatusBadge } from "@/components/ui/status-badge";
import { guestActions, PRE_ARRIVAL_UPSELLS } from "@/lib/guest-store";
import type { GuestCheckInDetails, GuestCompanion } from "@/lib/guest-types";
import { formatMoneyFromNpr } from "@/lib/hotel-utils";
import type { IdType } from "@/lib/types";

function CheckInTabSync({ onTab }: { onTab: (t: "kyc" | "upsells" | "guide") => void }) {
  const params = useSearchParams();
  const qTab = params.get("tab");
  useEffect(() => {
    if (qTab === "kyc" || qTab === "upsells" || qTab === "guide") {
      onTab(qTab);
    }
  }, [onTab, qTab]);
  return null;
}

function SignaturePad({
  initialUrl,
  onSave,
}: {
  initialUrl: string;
  onSave: (url: string) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const [signed, setSigned] = useState(Boolean(initialUrl));

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.strokeStyle = "#18181B";
    ctx.lineWidth = 2;
    ctx.lineCap = "round";
  }, []);

  function getPoint(e: React.PointerEvent<HTMLCanvasElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * e.currentTarget.width,
      y: ((e.clientY - rect.top) / rect.height) * e.currentTarget.height,
    };
  }

  function handlePointerDown(e: React.PointerEvent<HTMLCanvasElement>) {
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    drawingRef.current = true;
    const pt = getPoint(e);
    ctx.beginPath();
    ctx.moveTo(pt.x, pt.y);
  }

  function handlePointerMove(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!drawingRef.current) return;
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    const pt = getPoint(e);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
    setSigned(true);
  }

  function handlePointerUp() {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    if (canvasRef.current) {
      onSave(canvasRef.current.toDataURL("image/png"));
    }
  }

  function handleClear() {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (canvas && ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    setSigned(false);
    onSave("");
  }

  return (
    <div className="space-y-1.5">
      <div className="overflow-hidden rounded-lg border border-[#D5D2CA] bg-white">
        <canvas
          ref={canvasRef}
          width={480}
          height={120}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerLeave={handlePointerUp}
          className="h-28 w-full touch-none cursor-crosshair"
        />
      </div>
      <div className="flex items-center justify-between text-[12.5px] text-[#6B6A65]">
        <span>{signed ? "Digital signature captured" : "Sign above with mouse or finger"}</span>
        <button type="button" onClick={handleClear} className={compactActionButtonClass}>
          Clear Signature
        </button>
      </div>
    </div>
  );
}

export function GuestCheckInView() {
  const { hotel, portal, booking, guest } = useActiveGuestContext();
  const baseId = useId();

  const existing = booking ? portal.checkIns[booking.id] : undefined;

  const [tab, setTab] = useState<"kyc" | "upsells" | "guide">("kyc");
  const [fullName, setFullName] = useState(guest?.fullName ?? booking?.guestName ?? "");
  const [nationality] = useState(guest?.nationality ?? booking?.nationality ?? "Nepal");
  const [dob, setDob] = useState(existing?.dob ?? "1990-01-15");
  const [phone, setPhone] = useState(guest?.phone ?? booking?.phone ?? "");
  const [email, setEmail] = useState(guest?.email ?? booking?.email ?? "");
  const [addressNationality, setAddressNationality] = useState(guest?.addressNationality ?? "");
  const [idType, setIdType] = useState<IdType>(guest?.idType ?? "Citizenship");
  const [idNumber, setIdNumber] = useState(guest?.idNumber ?? "");
  const [idScanAttached, setIdScanAttached] = useState(guest?.idScanAttached ?? false);
  const [idScanName, setIdScanName] = useState(guest?.idScanName ?? "");
  const [scanPreviewUrl, setScanPreviewUrl] = useState("");

  const [etaTime, setEtaTime] = useState(existing?.etaTime ?? hotel.settings.defaultCheckInTime);
  const [flightNumber, setFlightNumber] = useState(existing?.flightNumber ?? "");
  const [bedSetup, setBedSetup] = useState<GuestCheckInDetails["bedSetup"]>(existing?.bedSetup ?? "King");
  const [pillowPref, setPillowPref] = useState<GuestCheckInDetails["pillowPref"]>(
    existing?.pillowPref ?? "Soft Feather",
  );
  const [dietaryPreference, setDietaryPreference] = useState(guest?.dietaryPreference ?? "Garden");
  const [roomPreference, setRoomPreference] = useState(guest?.roomPreference ?? "");
  const [specialOccasion, setSpecialOccasion] = useState<GuestCheckInDetails["specialOccasion"]>(
    existing?.specialOccasion ?? "None",
  );
  const [companions, setCompanions] = useState<GuestCompanion[]>(existing?.companions ?? []);
  const [policyAccepted, setPolicyAccepted] = useState(existing?.policyAccepted ?? false);
  const [signatureDataUrl, setSignatureDataUrl] = useState(existing?.signatureDataUrl ?? "");
  const [upsellsSelected, setUpsellsSelected] = useState<string[]>(existing?.upsellsSelected ?? []);

  const [compName, setCompName] = useState("");
  const [compNat, setCompNat] = useState("Nepal");
  const [compRel, setCompRel] = useState("Spouse");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  if (!booking) return null;

  function handleFileUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setIdScanAttached(true);
    setIdScanName(file.name);
    if (file.type.startsWith("image/")) {
      const url = URL.createObjectURL(file);
      setScanPreviewUrl(url);
    } else {
      setScanPreviewUrl("");
    }
  }

  function addCompanion() {
    if (!compName.trim()) return;
    setCompanions((prev) => [
      ...prev,
      {
        id: `CMP-${prev.length + 1}-${compName.slice(0, 3)}`,
        fullName: compName.trim(),
        nationality: compNat,
        dob: "1992-01-01",
        relation: compRel,
      },
    ]);
    setCompName("");
  }

  function toggleUpsell(id: string) {
    setUpsellsSelected((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  }

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!fullName.trim() || !idNumber.trim() || !addressNationality.trim()) {
      setError("Full name, ID number, and home address are required for registration.");
      return;
    }
    if (!policyAccepted) {
      setError("Please accept hotel check-in terms before submitting.");
      return;
    }
    setError("");
    const activeBooking = booking!;

    const selectedAddonObjects = PRE_ARRIVAL_UPSELLS.filter((u) => upsellsSelected.includes(u.id));
    guestActions.savePreArrivalCheckIn(
      {
        bookingId: activeBooking.id,
        dob,
        etaTime,
        flightNumber,
        bedSetup,
        pillowPref,
        specialOccasion,
        companions,
        policyAccepted,
        signatureDataUrl,
        upsellsSelected,
      },
      {
        guestId: guest?.id,
        fullName,
        phone,
        email,
        nationality,
        idType,
        idNumber,
        visaNumber: guest?.visaNumber ?? "",
        visaExpiry: guest?.visaExpiry ?? "",
        idScanAttached,
        idScanName,
        addressNationality,
        dietaryPreference,
        roomPreference: `${bedSetup} · ${pillowPref}${roomPreference ? ` · ${roomPreference}` : ""}`,
        stayCount: guest?.stayCount,
        vip: guest?.vip,
        blacklisted: guest?.blacklisted,
        blacklistReason: guest?.blacklistReason,
        loyaltyPoints: guest?.loyaltyPoints,
        newUpsells: selectedAddonObjects,
      },
    );
    setNotice("Check-In details & preferences saved and synced to Front Desk.");
  }

  return (
    <div className="grid grid-cols-1 gap-4">
      <Suspense fallback={null}>
        <CheckInTabSync onTab={setTab} />
      </Suspense>
      <PageHeader
        title="Online Check-In"
        actions={<StatusBadge label={existing?.submittedAt ? "Submitted" : "Pending"} tone={existing?.submittedAt ? "green" : "amber"} />}
      />

      <TabStrip
        tabs={[
          { key: "kyc", label: "Your ID & Details" },
          { key: "upsells", label: "Room Extras", badge: upsellsSelected.length },
          { key: "guide", label: "Arrival Guide & Map" },
        ]}
        activeKey={tab}
        onChange={setTab}
      />

      <NoticeBanner message={notice} onDismiss={() => setNotice("")} />

      {error ? (
        <div className="rounded-lg border border-[#fecaca] bg-[#fef2f2] px-4 py-2.5 text-[14px] font-medium text-[#b91c1c]">
          {error}
        </div>
      ) : null}

      {tab === "kyc" ? (
        <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-4 xl:grid-cols-12">
          <section className="grid min-w-0 grid-cols-1 gap-4 rounded-md border border-[#E6E4DF] bg-white p-4 sm:grid-cols-12 sm:p-6 lg:col-span-7">
            <h2 className="text-[15.5px] font-semibold text-[#18181B] sm:col-span-12">
              Guest Details
            </h2>

            <FormField label="Full Name" htmlFor={`${baseId}-fn`} required className="sm:col-span-12">
              <input
                id={`${baseId}-fn`}
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className={controlBaseClass}
              />
            </FormField>

            <FormField label="Date of Birth" htmlFor={`${baseId}-dob`} className="sm:col-span-6 md:col-span-4">
              <input
                id={`${baseId}-dob`}
                type="date"
                value={dob}
                onChange={(e) => setDob(e.target.value)}
                className={`${controlBaseClass} font-mono`}
              />
            </FormField>

            <FormField label="Mobile Phone" htmlFor={`${baseId}-ph`} className="sm:col-span-6 md:col-span-4">
              <input
                id={`${baseId}-ph`}
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className={controlBaseClass}
              />
            </FormField>

            <FormField label="Email" htmlFor={`${baseId}-em`} className="sm:col-span-12 md:col-span-4">
              <input
                id={`${baseId}-em`}
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={controlBaseClass}
              />
            </FormField>

            <FormField label="Home / Permanent Address" htmlFor={`${baseId}-ad`} required className="sm:col-span-12">
              <input
                id={`${baseId}-ad`}
                type="text"
                value={addressNationality}
                onChange={(e) => setAddressNationality(e.target.value)}
                placeholder="City, Country"
                className={controlBaseClass}
              />
            </FormField>

            <FormField label="ID Document Type" htmlFor={`${baseId}-it`} className="sm:col-span-5">
              <select
                id={`${baseId}-it`}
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

            <FormField label="ID Number" htmlFor={`${baseId}-in`} required className="sm:col-span-7">
              <input
                id={`${baseId}-in`}
                type="text"
                value={idNumber}
                onChange={(e) => setIdNumber(e.target.value)}
                className={`${controlBaseClass} font-mono`}
              />
            </FormField>

            <FormField
              label="Upload ID Photo"
              htmlFor={`${baseId}-scan`}
              hint={idScanAttached ? `Uploaded: ${idScanName}` : "Accepted: JPG, PNG, PDF"}
              className="sm:col-span-12"
            >
              <input
                id={`${baseId}-scan`}
                type="file"
                accept="image/*,.pdf"
                onChange={handleFileUpload}
                className={controlBaseClass}
              />
              {scanPreviewUrl ? (
                <div className="mt-2 overflow-hidden rounded-md border border-[#E6E4DF] bg-white p-2">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={scanPreviewUrl}
                    alt="Uploaded ID preview"
                    className="max-h-36 rounded object-contain"
                  />
                </div>
              ) : null}
            </FormField>

            {/* Extra Guests */}
            <div className="rounded-lg border border-[#E6E4DF] bg-white p-3 sm:col-span-12">
              <p className="text-[13px] font-semibold text-[#18181B]">
                Other Guests with You ({companions.length})
              </p>
              {companions.length > 0 ? (
                <div className="mt-2 space-y-1.5">
                  {companions.map((c) => (
                    <div
                      key={c.id}
                      className="flex items-center justify-between rounded border border-[#E6E4DF] bg-white px-2.5 py-1.5 text-[13px]"
                    >
                      <span>
                        <strong>{c.fullName}</strong> ({c.nationality} · {c.relation})
                      </span>
                      <button
                        type="button"
                        onClick={() => setCompanions((p) => p.filter((x) => x.id !== c.id))}
                        className={compactDangerActionClass}
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              ) : null}
              <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-12">
                <input
                  id={`${baseId}-comp-name`}
                  aria-label="Extra Guest Name"
                  type="text"
                  value={compName}
                  onChange={(e) => setCompName(e.target.value)}
                  placeholder="Guest Name"
                  className="rounded-md border border-[#D5D2CA] bg-white px-2.5 py-2 text-[13px] sm:col-span-6 md:col-span-5"
                />
                <input
                  id={`${baseId}-comp-nat`}
                  aria-label="Extra Guest Country"
                  type="text"
                  value={compNat}
                  onChange={(e) => setCompNat(e.target.value)}
                  placeholder="Country"
                  className="rounded-md border border-[#D5D2CA] bg-white px-2.5 py-2 text-[13px] sm:col-span-6 md:col-span-3"
                />
                <input
                  id={`${baseId}-comp-rel`}
                  aria-label="Relationship"
                  type="text"
                  value={compRel}
                  onChange={(e) => setCompRel(e.target.value)}
                  placeholder="Relation"
                  className="rounded-md border border-[#D5D2CA] bg-white px-2.5 py-2 text-[13px] sm:col-span-6 md:col-span-2"
                />
                <button
                  type="button"
                  onClick={addCompanion}
                  className="inline-flex items-center justify-center gap-1 rounded-md border border-[#D5D2CA] bg-white px-2 py-2 text-[13px] font-semibold text-[#0F766E] sm:col-span-6 md:col-span-2"
                >
                  <PlusIcon className="h-3.5 w-3.5" />
                  Add
                </button>
              </div>
            </div>
          </section>

          {/* Preferences + Digital Signature */}
          <section className="min-w-0 space-y-4 rounded-md border border-[#E6E4DF] bg-white p-4 sm:p-6 lg:col-span-5">
            <h2 className="text-[15.5px] font-semibold text-[#18181B]">
              Arrival Time &amp; Room Setup
            </h2>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <FormField label="Expected Arrival Time" htmlFor={`${baseId}-eta`}>
                <input
                  id={`${baseId}-eta`}
                  type="time"
                  value={etaTime}
                  onChange={(e) => setEtaTime(e.target.value)}
                  className={`${controlBaseClass} font-mono`}
                />
              </FormField>
              <FormField label="Flight # (Optional)" htmlFor={`${baseId}-fl`}>
                <input
                  id={`${baseId}-fl`}
                  type="text"
                  value={flightNumber}
                  onChange={(e) => setFlightNumber(e.target.value)}
                  placeholder="QR 646 / U4"
                  className={`${controlBaseClass} font-mono`}
                />
              </FormField>
              <FormField label="Bed Setup" htmlFor={`${baseId}-bed`}>
                <select
                  id={`${baseId}-bed`}
                  value={bedSetup}
                  onChange={(e) => setBedSetup(e.target.value as GuestCheckInDetails["bedSetup"])}
                  className={controlBaseClass}
                >
                  <option value="King">King Bed</option>
                  <option value="Twin">Twin Beds</option>
                  <option value="Extra Bed">King + Extra Bed</option>
                </select>
              </FormField>
              <FormField label="Pillow Type" htmlFor={`${baseId}-pil`}>
                <select
                  id={`${baseId}-pil`}
                  value={pillowPref}
                  onChange={(e) => setPillowPref(e.target.value as GuestCheckInDetails["pillowPref"])}
                  className={controlBaseClass}
                >
                  <option value="Soft Feather">Soft Feather</option>
                  <option value="Firm Memory">Firm Memory</option>
                  <option value="Hypoallergenic">Hypoallergenic</option>
                </select>
              </FormField>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <FormField label="Special Occasion" htmlFor={`${baseId}-occ`}>
                <select
                  id={`${baseId}-occ`}
                  value={specialOccasion}
                  onChange={(e) =>
                    setSpecialOccasion(e.target.value as GuestCheckInDetails["specialOccasion"])
                  }
                  className={controlBaseClass}
                >
                  <option value="None">None</option>
                  <option value="Honeymoon">Honeymoon</option>
                  <option value="Birthday">Birthday</option>
                  <option value="Anniversary">Anniversary</option>
                </select>
              </FormField>
              <FormField label="Food Preference / Allergy" htmlFor={`${baseId}-diet`}>
                <input
                  id={`${baseId}-diet`}
                  type="text"
                  value={dietaryPreference}
                  onChange={(e) => setDietaryPreference(e.target.value)}
                  className={controlBaseClass}
                />
              </FormField>
            </div>

            <FormField label="Room Notes" htmlFor={`${baseId}-rpref`}>
              <input
                id={`${baseId}-rpref`}
                type="text"
                value={roomPreference}
                onChange={(e) => setRoomPreference(e.target.value)}
                placeholder="Quiet wing, high floor..."
                className={controlBaseClass}
              />
            </FormField>

            <div className="space-y-2 border-t border-[#E6E4DF] pt-3">
              <p className="text-[13px] font-medium text-[#6B6A65]">Digital Signature</p>
              <SignaturePad initialUrl={signatureDataUrl} onSave={setSignatureDataUrl} />
              <label className="flex items-start gap-2 pt-1 text-[13px] text-[#18181B]">
                <input
                  id={`${baseId}-policy`}
                  type="checkbox"
                  checked={policyAccepted}
                  onChange={(e) => setPolicyAccepted(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-[#0F766E]"
                />
                <span>
                  I confirm these details are right and agree to the check-out time ({hotel.settings.defaultCheckOutTime}) and no-smoking rules.
                </span>
              </label>
            </div>

            <button type="submit" className={`${primaryButtonClass} w-full justify-center`}>
              Save Check-In Details
            </button>
          </section>
        </form>
      ) : null}

      {tab === "upsells" ? (
        <div className="rounded-md border border-[#E6E4DF] bg-white p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
            <h2 className="text-[15.5px] font-semibold text-[#18181B]">
              Room Extras &amp; Upgrades
            </h2>
            <span className="text-[13px] text-[#6B6A65]">
              Selected extras will be added to your stay bill.
            </span>
          </div>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {PRE_ARRIVAL_UPSELLS.map((u) => {
              const selected = upsellsSelected.includes(u.id);
              return (
                <label
                  key={u.id}
                  className={`flex cursor-pointer items-center justify-between gap-3 rounded-lg border p-3.5 ${
                    selected
                      ? "border-[#0F766E] bg-[#F0FDFA]"
                      : "border-[#E6E4DF] bg-white"
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <input
                      type="checkbox"
                      checked={selected}
                      onChange={() => toggleUpsell(u.id)}
                      className="h-4 w-4 accent-[#0F766E]"
                    />
                    <span className="text-[14px] font-semibold text-[#18181B]">{u.label}</span>
                  </div>
                  <span className="font-mono text-[14px] font-semibold text-[#0F766E]">
                    {formatMoneyFromNpr(u.priceNpr, hotel.settings.currency, hotel.settings.nrbRates)}
                  </span>
                </label>
              );
            })}
          </div>
          <div className="mt-4 flex justify-end">
            <button
              type="button"
              onClick={() => {
                const selectedAddonObjects = PRE_ARRIVAL_UPSELLS.filter((u) =>
                  upsellsSelected.includes(u.id),
                );
                guestActions.savePreArrivalCheckIn(
                  {
                    bookingId: booking.id,
                    dob,
                    etaTime,
                    flightNumber,
                    bedSetup,
                    pillowPref,
                    specialOccasion,
                    companions,
                    policyAccepted: true,
                    signatureDataUrl,
                    upsellsSelected,
                  },
                  {
                    guestId: guest?.id,
                    fullName: fullName || booking.guestName,
                    phone: phone || booking.phone,
                    email: email || booking.email,
                    nationality,
                    idType,
                    idNumber: idNumber || "Pending ID",
                    visaNumber: guest?.visaNumber ?? "",
                    visaExpiry: guest?.visaExpiry ?? "",
                    idScanAttached,
                    idScanName,
                    addressNationality: addressNationality || nationality,
                    dietaryPreference,
                    roomPreference,
                    newUpsells: selectedAddonObjects,
                  },
                );
                setNotice("Selected add-ons confirmed and added to your live room bill.");
              }}
              className={primaryButtonClass}
            >
              Confirm Add-Ons to Bill
            </button>
          </div>
        </div>
      ) : null}

      {tab === "guide" ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <section className="space-y-3 rounded-md border border-[#E6E4DF] bg-white p-4">
            <div className="flex items-center gap-2">
              <MapPinIcon className="h-4 w-4 text-[#0F766E]" />
              <h2 className="text-[15.5px] font-semibold text-[#18181B]">
                Getting to {hotel.settings.hotelName}
              </h2>
            </div>
            <p className="text-[14px] text-[#6B6A65]">{hotel.settings.address}</p>
            <div className="space-y-2 border-t border-[#E6E4DF] pt-3 text-[13.5px] text-[#6B6A65]">
              <p>
                <strong className="text-[#18181B]">Travel to the resort:</strong>{" "}
                Contact Green Haven guest services to confirm your route and arrange a pickup.
              </p>
              <p>
                <strong className="text-[#18181B]">Parking:</strong> Complimentary secured courtyard &amp; underground valet parking on-site.
              </p>
              <p>
                <strong className="text-[#18181B]">Express Check-In Desk:</strong> Present your original ID at Lobby Reception or use your digital key upon arrival after {hotel.settings.defaultCheckInTime}.
              </p>
            </div>
            <a
              href={`https://maps.google.com/?q=${encodeURIComponent(hotel.settings.address)}`}
              target="_blank"
              rel="noreferrer"
              className={`${primaryButtonClass} inline-flex`}
            >
              Open Directions in Google Maps
            </a>
          </section>

          <section className="rounded-md border border-[#E6E4DF] bg-white p-4">
            <h2 className="pb-2 text-[15.5px] font-semibold text-[#18181B]">
              Neighborhood Landmarks (Walkable)
            </h2>
            <div className="divide-y divide-[#E6E4DF] text-[13.5px]">
              <div className="flex justify-between py-2">
                <span className="font-medium text-[#18181B]">Garden of Dreams</span>
                <span className="font-mono text-[#6B6A65]">8 min walk</span>
              </div>
              <div className="flex justify-between py-2">
                <span className="font-medium text-[#18181B]">Narayanhiti Palace Museum</span>
                <span className="font-mono text-[#6B6A65]">6 min walk</span>
              </div>
              <div className="flex justify-between py-2">
                <span className="font-medium text-[#18181B]">Thamel Craft Quarter</span>
                <span className="font-mono text-[#6B6A65]">10 min walk</span>
              </div>
              <div className="flex justify-between py-2">
                <span className="font-medium text-[#18181B]">Himalayan Bank ATM &amp; Pharmacy</span>
                <span className="font-mono text-[#6B6A65]">2 min walk</span>
              </div>
            </div>
          </section>
        </div>
      ) : null}
    </div>
  );
}

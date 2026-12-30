"use client";

import { Suspense, useEffect, useMemo, useState, type ChangeEvent, type FormEvent } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useActiveGuestContext } from "./use-active-guest";
import {
  compactActionButtonClass,
  controlBaseClass,
  FormField,
  NoticeBanner,
  primaryButtonClass,
  TabStrip,
} from "@/components/ui/form-field";
import { PageHeader } from "@/components/ui/page-header";
import { StatusBadge } from "@/components/ui/status-badge";
import { guestActions } from "@/lib/guest-store";
import type { MaintenanceTicket } from "@/lib/types";

function TabSync({ onTab }: { onTab: (t: "hk" | "issue") => void }) {
  const params = useSearchParams();
  const qTab = params.get("tab");
  useEffect(() => {
    if (qTab === "issue" || qTab === "hk") {
      onTab(qTab);
    }
  }, [onTab, qTab]);
  return null;
}

const AMENITY_CATALOG = [
  { key: "Bath Towels", label: "Extra Bath Towels" },
  { key: "Feather Pillows", label: "Extra Pillows" },
  { key: "Bottled Water", label: "Drinking Water Bottles" },
  { key: "Toiletries", label: "Shampoo & Bath Kit" },
  { key: "Dental & Shaving Kit", label: "Dental / Shaving Kit" },
];

export function GuestServicesView() {
  const { hotel, portal, copy, booking } = useActiveGuestContext();

  const [tab, setTab] = useState<"hk" | "issue">("hk");
  const [notice, setNotice] = useState("");

  // Amenities & Housekeeping state
  const [quantities, setQuantities] = useState<Record<string, number>>({
    "Bath Towels": 2,
    "Bottled Water": 2,
  });
  const [cleanSlot, setCleanSlot] = useState("11:00 – 13:00");
  const [turnDown, setTurnDown] = useState(true);

  // Maintenance Issue Reporter
  const [issueEquip, setIssueEquip] = useState<MaintenanceTicket["equipment"]>("AC");
  const [issueDesc, setIssueDesc] = useState("");
  const [photoName, setPhotoName] = useState("");

  const myAmenities = useMemo(() => {
    if (!booking) return [];
    return portal.amenityRequests.filter((a) => a.bookingId === booking.id);
  }, [booking, portal.amenityRequests]);

  const myMaintenance = useMemo(() => {
    if (!booking) return [];
    return hotel.maintenanceTickets.filter((m) => m.roomNumber === booking.roomNumber);
  }, [booking, hotel.maintenanceTickets]);

  if (!booking) return null;
  const isDnd = Boolean(portal.dndByRoom[booking.roomNumber]);

  function submitAmenities(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!booking) return;
    const summaryParts = AMENITY_CATALOG.filter((a) => (quantities[a.key] || 0) > 0).map(
      (a) => `${quantities[a.key]}x ${a.label}`,
    );
    const summary = summaryParts.length > 0 ? summaryParts.join(", ") : "Standard Room Cleaning";
    guestActions.requestAmenities({
      bookingId: booking.id,
      roomNumber: booking.roomNumber,
      itemsSummary: summary,
      preferredSlot: cleanSlot,
      turnDown,
    });
    setNotice("Housekeeping request sent directly to the floor attendant queue.");
  }

  function handlePhotoUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) setPhotoName(file.name);
  }

  function submitMaintenance(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!booking || !issueDesc.trim()) return;
    guestActions.reportMaintenanceIssue({
      roomNumber: booking.roomNumber,
      equipment: issueEquip,
      issue: issueDesc.trim(),
      photoName: photoName || undefined,
    });
    setIssueDesc("");
    setPhotoName("");
    setNotice("Repair ticket logged and assigned to Hotel Engineering.");
  }

  return (
    <div className="grid grid-cols-1 gap-4">
      <Suspense fallback={null}>
        <TabSync onTab={setTab} />
      </Suspense>

      <PageHeader
        title="Room Services"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/guest/concierge"
              className="rounded-md border border-[#D5D2CA] bg-white px-3 py-1.5 text-[13.5px] font-semibold text-[#0F766E] hover:bg-[#F8F7F4]"
            >
              Chat with Desk
            </Link>
            <button
              type="button"
              onClick={() => guestActions.toggleDnd(booking.roomNumber, booking.guestName)}
              className={`rounded-md border px-3 py-1.5 text-[13.5px] font-semibold ${
                isDnd
                  ? "border-[#fecaca] bg-[#fef2f2] text-[#b91c1c]"
                  : "border-[#D5D2CA] bg-white text-[#18181B] hover:bg-[#F8F7F4]"
              }`}
            >
              {isDnd ? copy.dndOn : copy.dndOff}
            </button>
          </div>
        }
      />

      <TabStrip
        tabs={[
          { key: "hk", label: "Room Cleaning & Supplies", badge: myAmenities.length },
          { key: "issue", label: "Report a Problem", badge: myMaintenance.length },
        ]}
        activeKey={tab}
        onChange={setTab}
      />

      <NoticeBanner message={notice} onDismiss={() => setNotice("")} />

      {tab === "hk" ? (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
          <form
            onSubmit={submitAmenities}
            className="min-w-0 space-y-4 rounded-md border border-[#E6E4DF] bg-white p-4 sm:p-6 lg:col-span-6"
          >
            <h2 className="text-[15.5px] font-semibold text-[#18181B]">
              Extra Supplies &amp; Cleaning
            </h2>
            <div className="divide-y divide-[#E6E4DF] border-y border-[#E6E4DF]">
              {AMENITY_CATALOG.map((item) => {
                const count = quantities[item.key] || 0;
                return (
                  <div key={item.key} className="flex items-center justify-between gap-3 px-2 py-2.5 text-[14px] sm:px-3">
                    <span className="min-w-0 font-medium text-[#18181B]">{item.label}</span>
                    <div className="flex shrink-0 items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setQuantities((p) => ({ ...p, [item.key]: Math.max(0, count - 1) }))
                        }
                        className={compactActionButtonClass}
                      >
                        -
                      </button>
                      <span className="w-5 text-center font-mono text-[13.5px] font-semibold">
                        {count}
                      </span>
                      <button
                        type="button"
                        onClick={() => setQuantities((p) => ({ ...p, [item.key]: count + 1 }))}
                        className={compactActionButtonClass}
                      >
                        +
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <FormField label="Preferred Cleaning Slot" htmlFor="guest-hk-slot">
                <select
                  id="guest-hk-slot"
                  value={cleanSlot}
                  onChange={(e) => setCleanSlot(e.target.value)}
                  className={controlBaseClass}
                >
                  <option value="09:00 – 11:00">Morning (09:00 – 11:00)</option>
                  <option value="11:00 – 13:00">Midday (11:00 – 13:00)</option>
                  <option value="14:00 – 16:00">Afternoon (14:00 – 16:00)</option>
                  <option value="Evening">Evening Service</option>
                </select>
              </FormField>
              <div className="flex items-end">
                <label className="flex w-full items-center gap-2 rounded-lg border border-[#E6E4DF] bg-white px-3 py-2 text-[13.5px] font-medium text-[#18181B]">
                  <input
                    id="guest-hk-turndown"
                    type="checkbox"
                    checked={turnDown}
                    onChange={(e) => setTurnDown(e.target.checked)}
                    className="h-4 w-4 accent-[#0F766E]"
                  />
                  Evening Bed Setup
                </label>
              </div>
            </div>

            <button type="submit" className={`${primaryButtonClass} w-full justify-center`}>
              Send Request
            </button>
          </form>

          <section className="min-w-0 rounded-md border border-[#E6E4DF] bg-white p-4 lg:col-span-6">
            <h2 className="pb-3 text-[15.5px] font-semibold text-[#18181B]">
              Your Recent Requests
            </h2>
            {myAmenities.length === 0 ? (
              <p className="text-[14px] text-[#6B6A65]">No room cleaning or supply requests yet.</p>
            ) : (
              <div className="divide-y divide-[#E6E4DF]">
                {myAmenities.map((a) => (
                  <div key={a.id} className="flex flex-wrap items-start justify-between gap-2 py-2.5 text-[13.5px]">
                    <div className="min-w-0">
                      <p className="font-semibold text-[#18181B]">{a.itemsSummary}</p>
                      <p className="text-[#6B6A65]">
                        Slot: {a.preferredSlot} · {a.createdAt}
                      </p>
                    </div>
                    <StatusBadge label={a.status} tone="blue" />
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      ) : null}

      {tab === "issue" ? (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
          <form
            onSubmit={submitMaintenance}
            className="min-w-0 space-y-3 rounded-md border border-[#E6E4DF] bg-white p-4 lg:col-span-5"
          >
            <h2 className="text-[15.5px] font-semibold text-[#18181B]">
              Report an Issue in Room {booking.roomNumber}
            </h2>
            <FormField label="Category" htmlFor="guest-issue-equip">
              <select
                id="guest-issue-equip"
                value={issueEquip}
                onChange={(e) => setIssueEquip(e.target.value as MaintenanceTicket["equipment"])}
                className={controlBaseClass}
              >
                <option value="AC">AC / Heater Temperature</option>
                <option value="Geyser">Hot Water / Geyser</option>
                <option value="Plumbing/Other">Plumbing / Lighting / Wi-Fi / TV</option>
                <option value="Generator">Power Socket / Electrical</option>
              </select>
            </FormField>
            <FormField label="Describe the Issue" htmlFor="guest-issue-desc" required>
              <textarea
                id="guest-issue-desc"
                rows={3}
                required
                value={issueDesc}
                onChange={(e) => setIssueDesc(e.target.value)}
                placeholder="Tell us what needs attention..."
                className={controlBaseClass}
              />
            </FormField>
            <FormField label="Attach Photo (Optional)" htmlFor="guest-issue-photo" hint={photoName || undefined}>
              <input
                id="guest-issue-photo"
                type="file"
                accept="image/*"
                onChange={handlePhotoUpload}
                className={controlBaseClass}
              />
            </FormField>
            <button type="submit" className={`${primaryButtonClass} w-full justify-center`}>
              Send Repair Request
            </button>
          </form>

          <section className="min-w-0 rounded-md border border-[#E6E4DF] bg-white p-4 lg:col-span-7">
            <h2 className="pb-3 text-[15.5px] font-semibold text-[#18181B]">
              Your Repair Requests
            </h2>
            {myMaintenance.length === 0 ? (
              <p className="rounded border border-[#E6E4DF] bg-white px-3 py-5 text-center text-[14px] text-[#6B6A65]">
                No room problems reported yet for Room {booking.roomNumber}.
              </p>
            ) : (
              <div className="space-y-2.5">
                {myMaintenance.map((mt) => (
                  <div
                    key={mt.id}
                    className="rounded-lg border border-[#E6E4DF] bg-white p-3 text-[13.5px]"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono font-semibold text-[#18181B]">
                        {mt.id} · {mt.equipment}
                      </span>
                      <StatusBadge label={mt.status} />
                    </div>
                    <p className="mt-1 text-[#6B6A65]">{mt.issue}</p>
                    <p className="mt-1 text-[12px] text-[#6B6A65]">
                      Assigned to: {mt.assignedStaff}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      ) : null}
    </div>
  );
}

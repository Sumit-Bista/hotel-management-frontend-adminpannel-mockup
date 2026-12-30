"use client";

import { useId, useMemo, useState, type FormEvent } from "react";
import { PlusIcon, PrinterIcon } from "@/components/icons";
import {
  compactActionButtonClass,
  controlBaseClass,
  FormField,
  NoticeBanner,
  primaryButtonClass,
  SearchParamTabSync,
  secondaryButtonClass,
  selectBaseClass,
  TabStrip,
} from "@/components/ui/form-field";
import { PageHeader } from "@/components/ui/page-header";
import { SlideOver } from "@/components/ui/slide-over";
import { StatusBadge } from "@/components/ui/status-badge";
import { hotelActions, useHotelStore } from "@/lib/hotel-store";
import {
  adToBsParts,
  daysBetweenISO,
  formatShortDate,
  getNepalFiscalYear,
} from "@/lib/hotel-utils";
import type { ComplianceLicense } from "@/lib/types";

const COMPLIANCE_TABS = ["police", "licenses", "bs"] as const;
type ComplianceTab = (typeof COMPLIANCE_TABS)[number];

function LicenseForm({
  license,
  onClose,
}: {
  license: ComplianceLicense | null;
  onClose: () => void;
}) {
  const { today } = useHotelStore();
  const baseId = useId();
  const [name, setName] = useState(license?.name ?? "");
  const [authority, setAuthority] = useState(license?.authority ?? "");
  const [licenseNumber, setLicenseNumber] = useState(license?.licenseNumber ?? "");
  const [expiryDate, setExpiryDate] = useState(license?.expiryDate ?? today);
  const [category, setCategory] = useState<ComplianceLicense["category"]>(
    license?.category ?? "Tourism",
  );

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!name.trim() || !licenseNumber.trim()) return;
    hotelActions.upsertLicense({
      id: license?.id,
      name: name.trim(),
      authority: authority.trim(),
      licenseNumber: licenseNumber.trim(),
      expiryDate,
      category,
    });
    onClose();
  }

  return (
    <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-3.5 sm:grid-cols-12">
      <FormField label="Permit / License Name" htmlFor={`${baseId}-nm`} className="sm:col-span-12">
        <input
          id={`${baseId}-nm`}
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Department of Tourism Star Classification"
          className={controlBaseClass}
          required
        />
      </FormField>
      <FormField label="Issuing Authority" htmlFor={`${baseId}-au`} className="sm:col-span-6">
        <input
          id={`${baseId}-au`}
          type="text"
          value={authority}
          onChange={(e) => setAuthority(e.target.value)}
          placeholder="DoT / Inland Revenue / Ward Office"
          className={controlBaseClass}
          required
        />
      </FormField>
      <FormField label="Category" htmlFor={`${baseId}-cat`} className="sm:col-span-6">
        <select
          id={`${baseId}-cat`}
          value={category}
          onChange={(e) => setCategory(e.target.value as ComplianceLicense["category"])}
          className={selectBaseClass}
        >
          <option value="Tourism">Tourism</option>
          <option value="Excise/Liquor">Excise/Liquor</option>
          <option value="Food/Hygiene">Food/Hygiene</option>
          <option value="Safety">Safety</option>
          <option value="Tax/Municipality">Tax/Municipality</option>
        </select>
      </FormField>
      <FormField label="License / Reg Number" htmlFor={`${baseId}-ln`} className="sm:col-span-6">
        <input
          id={`${baseId}-ln`}
          type="text"
          value={licenseNumber}
          onChange={(e) => setLicenseNumber(e.target.value)}
          className={controlBaseClass}
          required
        />
      </FormField>
      <FormField label="Expiry Date (AD)" htmlFor={`${baseId}-ex`} className="sm:col-span-6">
        <input
          id={`${baseId}-ex`}
          type="date"
          value={expiryDate}
          onChange={(e) => setExpiryDate(e.target.value)}
          className={controlBaseClass}
          required
        />
      </FormField>
      <div className="flex justify-end gap-2 border-t border-[#E6E4DF] pt-3 sm:col-span-12">
        <button type="button" onClick={onClose} className={secondaryButtonClass}>
          Cancel
        </button>
        <button type="submit" className={primaryButtonClass}>
          {license ? "Save Permit" : "Add Permit"}
        </button>
      </div>
    </form>
  );
}

function downloadCsv(filename: string, rows: string[][]) {
  const csv = rows
    .map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(","))
    .join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function ComplianceView() {
  const { guests, bookings, licenses, settings, today } = useHotelStore();

  const [tab, setTab] = useState<ComplianceTab>("police");
  const [notice, setNotice] = useState("");
  const [licenseDrawer, setLicenseDrawer] = useState(false);
  const [editingLicense, setEditingLicense] = useState<ComplianceLicense | null>(
    null,
  );
  const [adProbeDate, setAdProbeDate] = useState(today);

  // Active & Arrival register for Police Export
  const policeRows = useMemo(
    () =>
      bookings
        .filter(
          (b) =>
            b.bookingStatus === "Checked-In" ||
            (b.bookingStatus === "Confirmed" && b.checkInDate === today),
        )
        .map((b) => {
          const guest = guests.find(
            (g) =>
              (b.guestId && g.id === b.guestId) ||
              g.fullName.toLowerCase() === b.guestName.toLowerCase(),
          );
          return {
            bookingId: b.id,
            roomNumber: b.roomNumber,
            guestName: b.guestName,
            idType: guest?.idType ?? "Citizenship",
            idNumber: guest?.idNumber ?? "Pending ID",
            phone: b.phone,
            checkInDate: b.checkInDate,
            checkOutDate: b.checkOutDate,
            status: b.bookingStatus,
          };
        }),
    [bookings, guests, today],
  );

  const bsParts = useMemo(() => adToBsParts(adProbeDate), [adProbeDate]);
  const fyLabel = useMemo(() => getNepalFiscalYear(adProbeDate), [adProbeDate]);

  function exportPoliceCsv() {
    downloadCsv("police_guest_register.csv", [
      [
        "Room",
        "Guest Name",
        "ID Type",
        "ID #",
        "Check-In",
        "Check-Out",
        "Phone",
      ],
      ...policeRows.map((r) => [
        r.roomNumber,
        r.guestName,
        r.idType,
        r.idNumber,
        r.checkInDate,
        r.checkOutDate,
        r.phone,
      ]),
    ]);
    setNotice("Downloaded Police Guest Register CSV.");
  }

  return (
    <div className="grid grid-cols-1 gap-4">
      <SearchParamTabSync validTabs={COMPLIANCE_TABS} onSync={setTab} />
      <div className="no-print grid grid-cols-1 gap-4">
        <PageHeader
          title="Police Register & Licenses"
          actions={
            tab === "licenses" ? (
              <button
                type="button"
                onClick={() => {
                  setEditingLicense(null);
                  setLicenseDrawer(true);
                }}
                className={primaryButtonClass}
              >
                <PlusIcon className="h-4 w-4" />
                Add License / Permit
              </button>
            ) : null
          }
        />

        <TabStrip
          tabs={[
            { key: "police", label: "Daily Police Guest List", badge: policeRows.length },
            { key: "licenses", label: "Hotel Licenses & Renewals", badge: licenses.length },
            { key: "bs", label: "Nepali Date Converter" },
          ]}
          activeKey={tab}
          onChange={setTab}
        />

        <NoticeBanner message={notice} onDismiss={() => setNotice("")} />

        {tab === "licenses" ? (
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
            {/* Left 8 Cols: Regulatory Licenses Table */}
            <div className="min-w-0 overflow-hidden rounded-md border border-[#E6E4DF] bg-white xl:col-span-8">
              <div className="border-b border-[#E6E4DF] px-4 py-3">
                <h2 className="text-[16.5px] font-semibold text-[#18181B]">
                  Hotel Licenses &amp; Permits
                </h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[600px] border-collapse text-left text-[14px]">
                  <thead>
                    <tr className="border-b border-[#E6E4DF] bg-white text-[13px] font-medium uppercase tracking-wider text-[#6B6A65]">
                      <th className="px-3.5 py-2.5">Permit &amp; Authority</th>
                      <th className="px-3.5 py-2.5">License #</th>
                      <th className="px-3.5 py-2.5">Status</th>
                      <th className="px-3.5 py-2.5">Expires</th>
                      <th className="px-3.5 py-2.5 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E6E4DF]">
                    {licenses.map((lic) => {
                      const daysLeft = daysBetweenISO(today, lic.expiryDate);
                      const tone =
                        daysLeft <= 7 ? "red" : daysLeft <= 60 ? "amber" : "green";
                      const statusText =
                        daysLeft <= 7
                          ? `Critical (${daysLeft}d)`
                          : daysLeft <= 30
                            ? `Due 30d (${daysLeft}d)`
                            : daysLeft <= 60
                              ? `Notice (${daysLeft}d)`
                              : `Valid (${daysLeft}d)`;

                      return (
                        <tr key={lic.id} className="hover:bg-white">
                          <td className="px-3.5 py-2.5">
                            <p className="font-medium text-[#18181B]">{lic.name}</p>
                            <p className="text-[13.5px] text-[#6B6A65]">
                              {lic.category} · {lic.authority}
                            </p>
                          </td>
                          <td className="px-3.5 py-2.5 font-mono text-[14px] text-[#18181B]">
                            {lic.licenseNumber}
                          </td>
                          <td className="px-3.5 py-2.5">
                            <StatusBadge label={statusText} tone={tone} />
                          </td>
                          <td className="px-3.5 py-2.5 font-mono text-[14px] tabular-nums text-[#52525B]">
                            {formatShortDate(lic.expiryDate, settings.calendarMode)}
                          </td>
                          <td className="px-3.5 py-2.5 text-right">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingLicense(lic);
                                setLicenseDrawer(true);
                              }}
                              className={compactActionButtonClass}
                            >
                              Update
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Right 4 Cols: Renewal Summary Rail */}
            <aside className="min-w-0 space-y-4 xl:col-span-4">
              <div className="rounded-md border border-[#E6E4DF] bg-white p-4">
                <h2 className="border-b border-[#E6E4DF] pb-2.5 text-[16.5px] font-semibold text-[#18181B]">
                  Renewal Summary
                </h2>
                <dl className="mt-2.5 space-y-2 text-[14.5px]">
                  <div className="flex justify-between">
                    <dt className="text-[#6B6A65]">Total Tracked</dt>
                    <dd className="font-mono font-medium text-[#18181B]">{licenses.length}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-[#6B6A65]">Expiring ≤ 30 days</dt>
                    <dd className="font-mono font-medium text-[#B45309]">
                      {licenses.filter((l) => daysBetweenISO(today, l.expiryDate) <= 30).length}
                    </dd>
                  </div>
                </dl>
              </div>
            </aside>
          </div>
        ) : null}

        {tab === "bs" ? (
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
            <div className="min-w-0 rounded-md border border-[#E6E4DF] bg-white p-4 xl:col-span-8">
              <h2 className="border-b border-[#E6E4DF] pb-2.5 text-[16.5px] font-semibold text-[#18181B]">
                Nepali Date (BS) &amp; English Date (AD) Converter
              </h2>

              <div className="mt-3 space-y-3">
                <div>
                  <label className="text-[14px] font-medium text-[#52525B]">
                    Pick Gregorian (AD) Date
                  </label>
                  <input
                    type="date"
                    value={adProbeDate}
                    onChange={(e) => setAdProbeDate(e.target.value)}
                    className={`${controlBaseClass} mt-1 font-mono`}
                  />
                </div>
                <div className="rounded border border-[#E6E4DF] bg-white p-3.5">
                  <p className="text-[13px] font-medium uppercase tracking-wider text-[#6B6A65]">
                    Equivalent BS Date
                  </p>
                  <p className="mt-1 font-mono text-[20px] font-semibold text-[#18181B]">
                    {bsParts.monthName} {bsParts.day}, {bsParts.year} BS
                  </p>
                  <p className="mt-1 text-[14px] text-[#52525B]">
                    Nepal Fiscal Year: <strong className="font-mono">{fyLabel}</strong>
                  </p>
                </div>
              </div>
            </div>

            <div className="min-w-0 rounded-md border border-[#E6E4DF] bg-white p-4 xl:col-span-4">
              <h2 className="border-b border-[#E6E4DF] pb-2.5 text-[16.5px] font-semibold text-[#18181B]">
                Default Hotel Date Display
              </h2>
              <p className="mt-2.5 text-[14px] text-[#52525B]">
                Active calendar:{" "}
                <strong className="font-mono font-medium text-[#18181B]">
                  {settings.calendarMode === "AD" ? "English (AD)" : "Nepali (BS)"}
                </strong>
              </p>
              <button
                type="button"
                onClick={() => hotelActions.toggleCalendarMode()}
                className={`${primaryButtonClass} mt-4 w-full justify-center`}
              >
                Switch to {settings.calendarMode === "AD" ? "Nepali (BS)" : "English (AD)"}
              </button>
            </div>
          </div>
        ) : null}

        <SlideOver
          open={licenseDrawer}
          onClose={() => setLicenseDrawer(false)}
          title={editingLicense ? `Edit ${editingLicense.name}` : "Add Regulatory License"}
        >
          <LicenseForm
            key={editingLicense?.id ?? "new-lic"}
            license={editingLicense}
            onClose={() => setLicenseDrawer(false)}
          />
        </SlideOver>
      </div>

      {/* Ward & Tourist Police Arrival/In-House Register (visible when police tab is open & printable) */}
      {tab === "police" ? (
        <div className="print-sheet min-w-0 rounded-md border border-[#E6E4DF] bg-white p-4">
          <div className="no-print mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-[#E6E4DF] pb-2.5">
            <h2 className="text-[16.5px] font-semibold text-[#18181B]">
              Daily Police Guest Register
            </h2>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={exportPoliceCsv} className={secondaryButtonClass}>
                Download Police CSV
              </button>
              <button type="button" onClick={() => window.print()} className={primaryButtonClass}>
                <PrinterIcon className="h-4 w-4" />
                Print Guest List
              </button>
            </div>
          </div>

          <div className="mb-3">
            <h3 className="text-[16.5px] font-semibold text-[#18181B]">
              {settings.hotelName} — Official Guest Police Register
            </h3>
            <p className="text-[14px] text-[#6B6A65]">
              {settings.address} · Date:{" "}
              <span className="font-mono">
                {formatShortDate(today, settings.calendarMode)}
              </span>
            </p>
          </div>

          <div className="w-full overflow-x-auto">
            <table className="w-full min-w-[680px] border-collapse text-left text-[14.5px]">
              <thead>
                <tr className="border-b border-[#E6E4DF] bg-white text-[13px] font-medium uppercase tracking-wider text-[#6B6A65]">
                  <th className="px-3 py-2">Room</th>
                  <th className="px-3 py-2">Guest Name</th>
                  <th className="px-3 py-2">ID Document</th>
                  <th className="px-3 py-2">Stay Dates</th>
                  <th className="px-3 py-2">Phone</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6E4DF]">
                {policeRows.map((r) => (
                  <tr key={r.bookingId} className="hover:bg-white">
                    <td className="px-3 py-2 font-mono font-medium text-[#18181B]">
                      {r.roomNumber}
                    </td>
                    <td className="px-3 py-2 font-medium text-[#18181B]">{r.guestName}</td>
                    <td className="px-3 py-2 font-mono text-[14px] text-[#18181B]">
                      {r.idType}: {r.idNumber}
                    </td>
                    <td className="px-3 py-2 font-mono text-[14px] text-[#6B6A65]">
                      {formatShortDate(r.checkInDate, settings.calendarMode)} →{" "}
                      {formatShortDate(r.checkOutDate, settings.calendarMode)}
                    </td>
                    <td className="px-3 py-2 font-mono text-[#52525B]">{r.phone}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}
    </div>
  );
}

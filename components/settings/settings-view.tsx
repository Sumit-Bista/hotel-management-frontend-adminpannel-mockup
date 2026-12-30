"use client";

import { useId, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { CheckIcon } from "@/components/icons";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import {
  compactActionButtonClass,
  compactPrimaryActionClass,
  controlBaseClass,
  dangerButtonClass,
  FormField,
  NoticeBanner,
  primaryButtonClass,
  SearchInput,
  SearchParamTabSync,
  selectBaseClass,
  TabStrip,
} from "@/components/ui/form-field";
import { PageHeader } from "@/components/ui/page-header";
import { StatusBadge } from "@/components/ui/status-badge";
import { hotelActions, useHotelStore } from "@/lib/hotel-store";
import {
  formatCurrency,
  hasRolePermission,
  type PermissionKey,
} from "@/lib/hotel-utils";
import type { CalendarMode, HotelSettings, UserRole } from "@/lib/types";

type SettingsTab = "property" | "multiproperty" | "rbac" | "audit";

const ALL_ROLES: UserRole[] = [
  "Owner",
  "GM",
  "Front Desk Officer",
  "Night Auditor",
  "F&B Cashier",
  "Captain/Waiter",
  "Storekeeper",
  "Housekeeping Supervisor",
  "Accountant",
];

const PERMISSIONS: Array<{ key: PermissionKey; label: string }> = [
  { key: "editRates", label: "Override Rates & Discounts" },
  { key: "voidKot", label: "Void KOT / BOT Tickets" },
  { key: "runNightAudit", label: "Run Night Audit" },
  { key: "viewAccounting", label: "Accounting & Trial Balance" },
  { key: "managePayroll", label: "Staff Payroll" },
  { key: "managePos", label: "F&B POS & Tables" },
  { key: "manageHousekeeping", label: "Housekeeping & Rooms" },
  { key: "manageStores", label: "Stores & GRN/Wastage" },
  { key: "manageCompliance", label: "Police Register & Licenses" },
  { key: "deleteRecords", label: "Delete Draft Records" },
  { key: "manageSettings", label: "System Settings" },
];

function PropertySettingsForm({
  settings,
  onSaved,
}: {
  settings: HotelSettings;
  onSaved: (msg: string) => void;
}) {
  const baseId = useId();
  const canEditSettings = hasRolePermission(settings.activeRole, "manageSettings");

  const [hotelName, setHotelName] = useState(settings.hotelName);
  const [address, setAddress] = useState(settings.address);
  const [phone, setPhone] = useState(settings.phone);
  const [email, setEmail] = useState(settings.email);
  const [defaultCheckInTime, setDefaultCheckInTime] = useState(
    settings.defaultCheckInTime,
  );
  const [defaultCheckOutTime, setDefaultCheckOutTime] = useState(
    settings.defaultCheckOutTime,
  );
  const [calendarMode, setCalendarMode] = useState<CalendarMode>(
    settings.calendarMode,
  );
  const [smartRoomEnabled, setSmartRoomEnabled] = useState(
    settings.smartRoomEnabled ?? true,
  );
  const [staffDiscountLimitPct, setStaffDiscountLimitPct] = useState(
    String(settings.staffDiscountLimitPct),
  );

  function handleSave(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!canEditSettings) return;
    hotelActions.updateSettings({
      ...settings,
      hotelName,
      address,
      phone,
      email,
      defaultCheckInTime,
      defaultCheckOutTime,
      currency: "NPR",
      calendarMode,
      vatRate: 0,
      luxuryTaxEnabled: false,
      smartRoomEnabled,
      luxuryTaxRate: 0,
      staffDiscountLimitPct: Math.max(0, Number(staffDiscountLimitPct) || 0),
    });
    onSaved("Saved property settings.");
  }

  return (
    <form
      onSubmit={handleSave}
      className="grid grid-cols-1 gap-3.5 rounded-md border border-[#E6E4DF] bg-white p-4 sm:grid-cols-12"
    >
      <div className="border-b border-[#E6E4DF] pb-2 sm:col-span-12">
        <h2 className="text-[16.5px] font-semibold text-[#18181B]">
          Property Identity
        </h2>
      </div>
      {!canEditSettings ? (
        <div className="rounded border border-[#E6E4DF] border-l-2 border-l-[#D97706] bg-white px-3 py-2 text-[14px] text-[#52525B] sm:col-span-12">
          Active role ({settings.activeRole}) cannot modify property settings. Switch to Owner or GM under RBAC to edit.
        </div>
      ) : null}

      <FormField label="Property Name" htmlFor={`${baseId}-hn`} className="sm:col-span-6">
        <input
          id={`${baseId}-hn`}
          disabled={!canEditSettings}
          type="text"
          value={hotelName}
          onChange={(e) => setHotelName(e.target.value)}
          className={controlBaseClass}
          required
        />
      </FormField>

      <FormField label="Location Address" htmlFor={`${baseId}-ad`} className="sm:col-span-6">
        <input
          id={`${baseId}-ad`}
          disabled={!canEditSettings}
          type="text"
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          className={controlBaseClass}
        />
      </FormField>

      <FormField label="Phone" htmlFor={`${baseId}-ph`} className="sm:col-span-6 lg:col-span-4">
        <input
          id={`${baseId}-ph`}
          disabled={!canEditSettings}
          type="text"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          className={controlBaseClass}
        />
      </FormField>

      <FormField label="Official Email" htmlFor={`${baseId}-em`} className="sm:col-span-6 lg:col-span-4">
        <input
          id={`${baseId}-em`}
          disabled={!canEditSettings}
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className={controlBaseClass}
        />
      </FormField>

      <FormField label="Check-In / Out Time" htmlFor={`${baseId}-ci`} className="sm:col-span-12 lg:col-span-4">
        <div className="grid grid-cols-2 gap-2">
          <input
            id={`${baseId}-ci`}
            disabled={!canEditSettings}
            type="time"
            value={defaultCheckInTime}
            onChange={(e) => setDefaultCheckInTime(e.target.value)}
            className={controlBaseClass}
          />
          <input
            aria-label="Default check-out time"
            disabled={!canEditSettings}
            type="time"
            value={defaultCheckOutTime}
            onChange={(e) => setDefaultCheckOutTime(e.target.value)}
            className={controlBaseClass}
          />
        </div>
      </FormField>

      <FormField label="Default Calendar" htmlFor={`${baseId}-cal`} className="sm:col-span-6">
        <select
          id={`${baseId}-cal`}
          disabled={!canEditSettings}
          value={calendarMode}
          onChange={(e) => setCalendarMode(e.target.value as CalendarMode)}
          className={selectBaseClass}
        >
          <option value="AD">AD (Gregorian)</option>
          <option value="BS">BS (Bikram Sambat)</option>
        </select>
      </FormField>

      <FormField label="Max Staff Discount (%)" htmlFor={`${baseId}-dc`} className="sm:col-span-6">
        <input
          id={`${baseId}-dc`}
          disabled={!canEditSettings}
          type="number"
          min={0}
          max={100}
          value={staffDiscountLimitPct}
          onChange={(e) => setStaffDiscountLimitPct(e.target.value)}
          className={controlBaseClass}
        />
      </FormField>

      <div className="space-y-2 sm:col-span-12">
        <label className="flex cursor-pointer items-center justify-between gap-2 rounded border border-[#E6E4DF] bg-white px-3 py-2 text-[14.5px] font-medium text-[#18181B]">
          <span className="flex items-center gap-2.5">
            <input
              id={`${baseId}-smart-en`}
              type="checkbox"
              disabled={!canEditSettings}
              checked={smartRoomEnabled}
              onChange={(e) => setSmartRoomEnabled(e.target.checked)}
              className="h-3.5 w-3.5 accent-[#0F766E]"
            />
            Enable Guest Mobile Smart Room Controls (/guest/smart-room)
          </span>
          <Link href="/guest/smart-room" className="text-[14px] font-medium text-[#0F766E] hover:underline">
            Preview →
          </Link>
        </label>
      </div>

      <div className="flex justify-end sm:col-span-12">
        <button
          type="submit"
          disabled={!canEditSettings}
          className={`${primaryButtonClass} disabled:opacity-50`}
        >
          Save Property Settings
        </button>
      </div>
    </form>
  );
}

export function SettingsView() {
  const { settings, properties, auditLogs, offlineQueue } = useHotelStore();
  const [tab, setTab] = useState<SettingsTab>("property");
  const [auditQuery, setAuditQuery] = useState("");
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
  const [notice, setNotice] = useState("");

  const filteredLogs = useMemo(() => {
    const q = auditQuery.trim().toLowerCase();
    if (!q) return auditLogs;
    return auditLogs.filter(
      (log) =>
        log.action.toLowerCase().includes(q) ||
        log.module.toLowerCase().includes(q) ||
        log.detail.toLowerCase().includes(q) ||
        log.userName.toLowerCase().includes(q) ||
        (log.reason && log.reason.toLowerCase().includes(q)),
    );
  }, [auditLogs, auditQuery]);

  return (
    <div className="grid grid-cols-1 gap-4">
      <SearchParamTabSync
        validTabs={["property", "multiproperty", "rbac", "audit"] as const}
        onSync={setTab}
      />
      <PageHeader title="Settings" />

      <TabStrip
        tabs={[
          { key: "property", label: "Property & Tax" },
          { key: "multiproperty", label: "Branches", badge: properties.length },
          { key: "rbac", label: `Permissions (${settings.activeRole})` },
          { key: "audit", label: "Activity Log", badge: auditLogs.length },
        ]}
        activeKey={tab}
        onChange={setTab}
      />

      <NoticeBanner message={notice} onDismiss={() => setNotice("")} />

      {tab === "property" ? (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
          <div className="min-w-0 xl:col-span-8">
            <PropertySettingsForm
              key={`${settings.activePropertyId}-${settings.currency}-${settings.calendarMode}-${settings.vatRate}-${settings.luxuryTaxEnabled}`}
              settings={settings}
              onSaved={setNotice}
            />
          </div>

          {/* Right 4 Cols: Offline Mode & Reset Demo */}
          <div className="min-w-0 space-y-4 xl:col-span-4">
            <div className="rounded-md border border-[#E6E4DF] bg-white p-4">
              <div className="flex items-center justify-between gap-2 border-b border-[#E6E4DF] pb-2.5">
                <h2 className="text-[16.5px] font-semibold text-[#18181B]">
                  Offline Mode
                </h2>
                <button
                  type="button"
                  onClick={() => hotelActions.toggleOfflineMode()}
                  className={compactPrimaryActionClass}
                >
                  {settings.offlineMode ? "Go Online" : "Enable Offline"}
                </button>
              </div>
              <p className="mt-2.5 text-[14.5px] text-[#52525B]">
                Save check-ins and orders locally when offline (
                <span className="font-mono">{offlineQueue.length}</span> queued).
              </p>
              {offlineQueue.length > 0 ? (
                <div className="mt-3 space-y-2">
                  {offlineQueue.map((item) => (
                    <div
                      key={item.id}
                      className="rounded border border-[#E6E4DF] bg-white px-3 py-1.5 text-[14px] text-[#52525B]"
                    >
                      <span className="font-mono font-medium text-[#18181B]">
                        {item.module}:
                      </span>{" "}
                      {item.summary} (<span className="font-mono">{item.timestamp}</span>)
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() => {
                      hotelActions.syncOfflineQueue();
                      setNotice("Flushed queued offline transactions to ledger.");
                    }}
                    className={compactActionButtonClass}
                  >
                    Flush Queue Now
                  </button>
                </div>
              ) : null}
            </div>

            <div className="rounded-md border border-[#E6E4DF] bg-white p-4">
              <h2 className="border-b border-[#E6E4DF] pb-2.5 text-[16.5px] font-semibold text-[#18181B]">
                Reset Demo Data
              </h2>
              <p className="mt-2.5 text-[14.5px] text-[#52525B]">
                Restore sample rooms, bookings, orders, bills, and staff.
              </p>
              <div className="mt-3">
                <button
                  type="button"
                  onClick={() => setResetConfirmOpen(true)}
                  className={dangerButtonClass}
                >
                  Reset Data
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {tab === "multiproperty" ? (
        <div className="grid grid-cols-1 divide-y divide-[#E6E4DF] rounded-md border border-[#E6E4DF] bg-white md:grid-cols-3 md:divide-x md:divide-y-0">
          {properties.map((p) => {
            const active = p.id === settings.activePropertyId;
            return (
              <div
                key={p.id}
                className={`flex flex-col justify-between p-4 ${
                  active ? "bg-white" : "bg-white"
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-[13px] font-medium uppercase tracking-wider text-[#6B6A65]">
                        {p.tier}
                      </p>
                      <h3 className="mt-0.5 text-[15.5px] font-semibold text-[#18181B]">
                        {p.name}
                      </h3>
                      <p className="text-[14px] text-[#6B6A65]">{p.location}</p>
                    </div>
                    {active ? <StatusBadge label="Active" tone="green" /> : null}
                  </div>

                  <dl className="mt-3 space-y-1.5 border-t border-[#E6E4DF] pt-3 text-[14px]">
                    <div className="flex justify-between">
                      <dt className="text-[#6B6A65]">Occupancy %:</dt>
                      <dd className="font-mono font-medium text-[#18181B]">
                        {p.occupancyPct}%
                      </dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-[#6B6A65]">Avg. Room Rate:</dt>
                      <dd className="font-mono font-medium text-[#18181B]">
                        {formatCurrency(p.adrNpr, "NPR")}
                      </dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-[#6B6A65]">Avg. Per Total Room:</dt>
                      <dd className="font-mono font-medium text-[#18181B]">
                        {formatCurrency(p.revparNpr, "NPR")}
                      </dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-[#6B6A65]">Cash Flow:</dt>
                      <dd className="font-mono font-medium text-[#18181B]">
                        {formatCurrency(p.cashFlowNpr, "NPR")}
                      </dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-[#6B6A65]">Supplies Stock Value:</dt>
                      <dd className="font-mono text-[#52525B]">
                        {formatCurrency(p.inventoryValueNpr, "NPR")}
                      </dd>
                    </div>
                  </dl>
                </div>

                <button
                  type="button"
                  disabled={active}
                  onClick={() => {
                    hotelActions.switchProperty(p.id);
                    setNotice(`Switched active branch to ${p.name}.`);
                  }}
                  className={`${
                    active ? compactActionButtonClass : compactPrimaryActionClass
                  } mt-4 w-full justify-center disabled:opacity-50`}
                >
                  {active ? "Currently Selected" : "Switch Active Branch"}
                </button>
              </div>
            );
          })}
        </div>
      ) : null}

      {tab === "rbac" ? (
        <div className="grid grid-cols-1 gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-[16.5px] font-semibold text-[#18181B]">
              Staff Permissions by Role
            </h2>
            <select
              id="settings-rbac-role"
              aria-label="Switch active role"
              value={settings.activeRole}
              onChange={(e) => {
                const role = e.target.value as UserRole;
                hotelActions.setActiveRole(role);
                setNotice(`Operator role switched to ${role}.`);
              }}
              className="select-chevron rounded border border-[#0F766E] bg-white px-3 py-1.5 text-[14.5px] font-medium text-[#18181B]"
            >
              {ALL_ROLES.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>

          <div className="w-full min-w-0 overflow-x-auto rounded-md border border-[#E6E4DF] bg-white">
            <table className="w-full min-w-[780px] border-collapse text-left text-[14.5px]">
              <thead>
                <tr className="border-b border-[#E6E4DF] bg-white text-[13px] font-medium uppercase tracking-wider text-[#6B6A65]">
                  <th className="px-3.5 py-2.5">Role</th>
                  {PERMISSIONS.map((perm) => (
                    <th key={perm.key} className="px-2 py-2.5 text-center">
                      {perm.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6E4DF]">
                {ALL_ROLES.map((role) => {
                  const isCurrent = role === settings.activeRole;
                  return (
                    <tr key={role} className={isCurrent ? "bg-[#F8F7F4]" : "hover:bg-white"}>
                      <td className="px-3.5 py-2.5 font-medium text-[#18181B]">
                        {role}{" "}
                        {isCurrent ? (
                          <span className="ml-1 font-mono text-[13px] text-[#0F766E]">
                            (Active)
                          </span>
                        ) : null}
                      </td>
                      {PERMISSIONS.map((perm) => {
                        const allowed = hasRolePermission(role, perm.key);
                        return (
                          <td key={perm.key} className="px-2 py-2.5 text-center">
                            {allowed ? (
                              <CheckIcon
                                className="mx-auto h-4 w-4 text-[#0F766E]"
                                aria-label="Allowed"
                              />
                            ) : (
                              <span className="text-[#D5D2CA]" aria-label="Not allowed">—</span>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}

      {tab === "audit" ? (
        <div className="grid grid-cols-1 gap-4">
          <SearchInput
            id="settings-audit-search"
            value={auditQuery}
            onChange={setAuditQuery}
            placeholder="Search who changed a rate, cancelled an order, closed the day..."
            ariaLabel="Search system activity log"
          />

          <div className="w-full min-w-0 overflow-x-auto rounded-md border border-[#E6E4DF] bg-white">
            <table className="w-full min-w-[720px] border-collapse text-left text-[14.5px]">
              <thead>
                <tr className="border-b border-[#E6E4DF] bg-white text-[13px] font-medium uppercase tracking-wider text-[#6B6A65]">
                  <th className="px-3.5 py-2.5">Date, Time &amp; Staff</th>
                  <th className="px-3.5 py-2.5">Action &amp; Section</th>
                  <th className="px-3.5 py-2.5">What Changed &amp; Reason</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6E4DF]">
                {filteredLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-white">
                    <td className="px-3.5 py-2.5">
                      <p className="font-mono text-[14px] text-[#18181B]">{log.timestamp}</p>
                      <p className="text-[13px] text-[#6B6A65]">
                        {log.userName} ({log.userRole})
                      </p>
                    </td>
                    <td className="px-3.5 py-2.5">
                      <p className="text-[14.5px] font-medium text-[#18181B]">
                        {log.action}
                      </p>
                      <p className="mt-0.5 text-[13px] text-[#6B6A65]">{log.module}</p>
                    </td>
                    <td className="px-3.5 py-2.5 text-[#18181B]">
                      <p>{log.detail}</p>
                      {log.reason ? (
                        <p className="mt-0.5 text-[13px] font-medium text-[#B45309]">
                          Reason: {log.reason}
                        </p>
                      ) : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}

      <ConfirmDialog
        open={resetConfirmOpen}
        onCancel={() => setResetConfirmOpen(false)}
        onConfirm={() => {
          hotelActions.resetDemoData();
          setResetConfirmOpen(false);
          setNotice("Restored initial seeded Hotel ERP data.");
        }}
        title="Reset Hotel Demo Dataset"
        message="This clears localStorage changes and restores all bookings, POS tickets, IRD invoices, stores, compliance licenses, and payroll to default values."
        confirmLabel="Reset Data"
        tone="danger"
      />
    </div>
  );
}

"use client";

import { useId, useMemo, useState, type FormEvent } from "react";
import { PlusIcon, TrashIcon } from "@/components/icons";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
import {
  compactActionButtonClass,
  compactDangerActionClass,
  compactPrimaryActionClass,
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
  calculateStaffPayroll,
  formatCurrency,
  hasRolePermission,
} from "@/lib/hotel-utils";
import type { StaffMember, UserRole } from "@/lib/types";

const HR_TABS = ["roster", "payroll"] as const;
type HrTab = (typeof HR_TABS)[number];

const ROLES: UserRole[] = [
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

const DEPARTMENTS: StaffMember["department"][] = [
  "Front Office",
  "F&B",
  "Housekeeping",
  "Engineering",
  "Accounts",
  "Management",
];

const SHIFTS: Array<{ name: StaffMember["shift"]; hours: string }> = [
  { name: "Morning", hours: "06:30–14:30" },
  { name: "Evening", hours: "14:00–22:00" },
  { name: "Night", hours: "21:30–06:30" },
  { name: "Split", hours: "10:00–14:00 & 17:30–21:30" },
];

function StaffForm({
  member,
  onClose,
}: {
  member: StaffMember | null;
  onClose: () => void;
}) {
  const baseId = useId();
  const [name, setName] = useState(member?.name ?? "");
  const [role, setRole] = useState<UserRole>(member?.role ?? "Front Desk Officer");
  const [department, setDepartment] = useState<StaffMember["department"]>(
    member?.department ?? "Front Office",
  );
  const [shift, setShift] = useState<StaffMember["shift"]>(member?.shift ?? "Morning");
  const [shiftHours, setShiftHours] = useState(member?.shiftHours ?? "06:30–14:30");
  const [phone, setPhone] = useState(member?.phone ?? "");
  const [overtimeHours, setOvertimeHours] = useState(String(member?.overtimeHours ?? 0));
  const [nightShiftsCount, setNightShiftsCount] = useState(
    String(member?.nightShiftsCount ?? 0),
  );
  const [leaveBalance, setLeaveBalance] = useState(String(member?.leaveBalance ?? 14));
  const [basicSalary, setBasicSalary] = useState(String(member?.basicSalary ?? 22000));
  const [gradeIncrement, setGradeIncrement] = useState(
    String(member?.gradeIncrement ?? 1200),
  );
  const [allowances, setAllowances] = useState(String(member?.allowances ?? 3000));
  const [ssfEnrolled] = useState(member?.ssfEnrolled ?? true);
  const [mealDeduction, setMealDeduction] = useState(
    String(member?.mealDeduction ?? 900),
  );
  const [advanceDeduction, setAdvanceDeduction] = useState(
    String(member?.advanceDeduction ?? 0),
  );
  const [tipsShare, setTipsShare] = useState(String(member?.tipsShare ?? 1500));

  function handleShiftChange(next: StaffMember["shift"]) {
    setShift(next);
    const found = SHIFTS.find((s) => s.name === next);
    if (found) setShiftHours(found.hours);
  }

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!name.trim()) return;
    hotelActions.upsertStaff({
      id: member?.id,
      name: name.trim(),
      role,
      department,
      shift,
      shiftHours,
      phone: phone.trim(),
      active: member?.active ?? true,
      biometricStatus: member?.biometricStatus ?? "Clocked Out",
      overtimeHours: Math.max(0, Number(overtimeHours) || 0),
      nightShiftsCount: Math.max(0, Number(nightShiftsCount) || 0),
      leaveBalance: Math.max(0, Number(leaveBalance) || 0),
      basicSalary: Math.max(0, Number(basicSalary) || 0),
      gradeIncrement: Math.max(0, Number(gradeIncrement) || 0),
      allowances: Math.max(0, Number(allowances) || 0),
      ssfEnrolled,
      mealDeduction: Math.max(0, Number(mealDeduction) || 0),
      advanceDeduction: Math.max(0, Number(advanceDeduction) || 0),
      tipsShare: Math.max(0, Number(tipsShare) || 0),
    });
    onClose();
  }

  return (
    <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-3.5 sm:grid-cols-12">
      <FormField label="Full Name" htmlFor={`${baseId}-nm`} className="sm:col-span-6">
        <input
          id={`${baseId}-nm`}
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className={controlBaseClass}
          required
        />
      </FormField>
      <FormField label="Phone" htmlFor={`${baseId}-ph`} className="sm:col-span-6">
        <input
          id={`${baseId}-ph`}
          type="text"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          className={controlBaseClass}
        />
      </FormField>

      <FormField label="RBAC Role" htmlFor={`${baseId}-rl`} className="sm:col-span-6">
        <select
          id={`${baseId}-rl`}
          value={role}
          onChange={(e) => setRole(e.target.value as UserRole)}
          className={controlBaseClass}
        >
          {ROLES.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>
      </FormField>

      <FormField label="Department" htmlFor={`${baseId}-dp`} className="sm:col-span-6">
        <select
          id={`${baseId}-dp`}
          value={department}
          onChange={(e) => setDepartment(e.target.value as StaffMember["department"])}
          className={controlBaseClass}
        >
          {DEPARTMENTS.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>
      </FormField>

      <FormField label="Shift Roster" htmlFor={`${baseId}-sh`} className="sm:col-span-6">
        <select
          id={`${baseId}-sh`}
          value={shift}
          onChange={(e) => handleShiftChange(e.target.value as StaffMember["shift"])}
          className={controlBaseClass}
        >
          {SHIFTS.map((s) => (
            <option key={s.name} value={s.name}>
              {s.name} ({s.hours})
            </option>
          ))}
        </select>
      </FormField>

      <FormField label="Leave Balance (Days)" htmlFor={`${baseId}-lv`} className="sm:col-span-3">
        <input
          id={`${baseId}-lv`}
          type="number"
          min={0}
          value={leaveBalance}
          onChange={(e) => setLeaveBalance(e.target.value)}
          className={controlBaseClass}
        />
      </FormField>

      <FormField label="Overtime Hrs" htmlFor={`${baseId}-ot`} className="sm:col-span-3">
        <input
          id={`${baseId}-ot`}
          type="number"
          min={0}
          value={overtimeHours}
          onChange={(e) => setOvertimeHours(e.target.value)}
          className={controlBaseClass}
        />
      </FormField>

      <FormField label="Basic Salary (NPR)" htmlFor={`${baseId}-bs`} className="sm:col-span-4">
        <input
          id={`${baseId}-bs`}
          type="number"
          min={0}
          value={basicSalary}
          onChange={(e) => setBasicSalary(e.target.value)}
          className={controlBaseClass}
        />
      </FormField>

      <FormField label="Annual Grade Incr." htmlFor={`${baseId}-gr`} className="sm:col-span-4">
        <input
          id={`${baseId}-gr`}
          type="number"
          min={0}
          value={gradeIncrement}
          onChange={(e) => setGradeIncrement(e.target.value)}
          className={controlBaseClass}
        />
      </FormField>

      <FormField label="Allowances (Excl SSF)" htmlFor={`${baseId}-al`} className="sm:col-span-4">
        <input
          id={`${baseId}-al`}
          type="number"
          min={0}
          value={allowances}
          onChange={(e) => setAllowances(e.target.value)}
          className={controlBaseClass}
        />
      </FormField>

      <FormField label="Night Shifts Count" htmlFor={`${baseId}-ns`} className="sm:col-span-4">
        <input
          id={`${baseId}-ns`}
          type="number"
          min={0}
          value={nightShiftsCount}
          onChange={(e) => setNightShiftsCount(e.target.value)}
          className={controlBaseClass}
        />
      </FormField>

      <FormField label="Voluntary Tips Pool" htmlFor={`${baseId}-tp`} className="sm:col-span-4">
        <input
          id={`${baseId}-tp`}
          type="number"
          min={0}
          value={tipsShare}
          onChange={(e) => setTipsShare(e.target.value)}
          className={controlBaseClass}
        />
      </FormField>

      <FormField label="Meal / Advance Ded." htmlFor={`${baseId}-md`} className="sm:col-span-4">
        <div className="grid grid-cols-2 gap-1.5">
          <input
            id={`${baseId}-md`}
            type="number"
            min={0}
            value={mealDeduction}
            onChange={(e) => setMealDeduction(e.target.value)}
            placeholder="Meal"
            className={controlBaseClass}
          />
          <input
            type="number"
            min={0}
            value={advanceDeduction}
            onChange={(e) => setAdvanceDeduction(e.target.value)}
            placeholder="Adv"
            className={controlBaseClass}
          />
        </div>
      </FormField>

      <div className="flex justify-end gap-2 border-t border-[#E6E4DF] pt-3 sm:col-span-12">
        <button type="button" onClick={onClose} className={secondaryButtonClass}>
          Cancel
        </button>
        <button type="submit" className={primaryButtonClass}>
          {member ? "Save Staff Profile" : "Add Staff Member"}
        </button>
      </div>
    </form>
  );
}

export function HrView() {
  const { staff, settings } = useHotelStore();
  const [tab, setTab] = useState<HrTab>("roster");
  const [deptFilter, setDeptFilter] = useState("All");
  const [shiftFilter, setShiftFilter] = useState("All");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingStaff, setEditingStaff] = useState<StaffMember | null>(null);
  const [deletingStaff, setDeletingStaff] = useState<StaffMember | null>(null);
  const [notice, setNotice] = useState("");

  const canManagePayroll = hasRolePermission(settings.activeRole, "managePayroll");

  const filteredStaff = useMemo(
    () =>
      staff.filter((s) => {
        if (deptFilter !== "All" && s.department !== deptFilter) return false;
        if (shiftFilter !== "All" && s.shift !== shiftFilter) return false;
        return true;
      }),
    [staff, deptFilter, shiftFilter],
  );

  const payrollTotals = useMemo(() => {
    let gross = 0;
    let deductions = 0;
    let net = 0;
    for (const s of staff.filter((m) => m.active)) {
      const p = calculateStaffPayroll(s);
      const ded = s.mealDeduction + s.advanceDeduction;
      gross += p.grossSalary;
      deductions += ded;
      net += Math.max(0, p.grossSalary - ded);
    }
    return { gross, deductions, net };
  }, [staff]);

  const rosterColumns = useMemo<DataTableColumn<StaffMember>[]>(
    () => [
      {
        key: "name",
        header: "Employee",
        sortValue: (s) => s.name,
        render: (s) => (
          <div>
            <p className="text-[14px] font-medium text-[#18181B]">{s.name}</p>
            <p className="text-[14px] text-[#6B6A65]">
              {s.role} · {s.department} ·{" "}
              <span className="font-mono tabular-nums">{s.phone}</span>
            </p>
          </div>
        ),
      },
      {
        key: "shift",
        header: "24/7 Shift Roster",
        sortValue: (s) => s.shift,
        render: (s) => (
          <div>
            <p className="text-[14px] font-medium text-[#18181B]">{s.shift}</p>
            <p className="font-mono text-[13.5px] tabular-nums text-[#6B6A65]">
              {s.shiftHours}
            </p>
          </div>
        ),
      },
      {
        key: "attendance",
        header: "OT / Night / Leave",
        render: (s) => (
          <p className="font-mono text-[14px] tabular-nums text-[#52525B]">
            OT {s.overtimeHours}h · Night {s.nightShiftsCount} · Leave {s.leaveBalance}d
          </p>
        ),
      },
      {
        key: "biometric",
        header: "Biometric",
        sortValue: (s) => s.biometricStatus,
        render: (s) => <StatusBadge label={s.biometricStatus} />,
      },
      {
        key: "actions",
        header: "Actions",
        align: "right",
        render: (s) => (
          <div className="flex items-center justify-end gap-1.5 whitespace-nowrap">
            <button
              type="button"
              onClick={() => hotelActions.toggleBiometricClock(s.id)}
              className={
                s.biometricStatus === "Clocked In"
                  ? compactActionButtonClass
                  : compactPrimaryActionClass
              }
            >
              {s.biometricStatus === "Clocked In" ? "Clock Out" : "Clock In"}
            </button>
            <button
              type="button"
              onClick={() => {
                setEditingStaff(s);
                setDrawerOpen(true);
              }}
              className={compactActionButtonClass}
            >
              Edit
            </button>
            <button
              type="button"
              onClick={() => setDeletingStaff(s)}
              aria-label={`Remove ${s.name}`}
              className={compactDangerActionClass}
            >
              <TrashIcon className="h-4 w-4 text-slate-400" />
            </button>
          </div>
        ),
      },
    ],
    [],
  );

  function exportPayrollCsv() {
    const headers = [
      "Staff ID",
      "Name",
      "Basic+Grade",
      "Gross Salary",
      "Meal & Adv Ded",
      "Net Payable NPR",
    ];
    const lines = staff
      .filter((s) => s.active)
      .map((s) => {
        const p = calculateStaffPayroll(s);
        const ded = s.mealDeduction + s.advanceDeduction;
        return [
          s.id,
          s.name,
          p.basicWithGrade,
          p.grossSalary,
          ded,
          Math.max(0, Math.round(p.grossSalary - ded)),
        ].join(",");
      });
    const csv = [headers.join(","), ...lines].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "monthly_staff_payroll.csv";
    a.click();
    URL.revokeObjectURL(url);
    setNotice("Exported monthly staff payroll CSV.");
  }

  return (
    <div className="grid grid-cols-1 gap-4">
      <SearchParamTabSync validTabs={HR_TABS} onSync={setTab} />
      <PageHeader
        title="Staff Shifts & Payroll"
        actions={
          <button
            type="button"
            onClick={() => {
              setEditingStaff(null);
              setDrawerOpen(true);
            }}
            className={primaryButtonClass}
          >
            <PlusIcon className="h-4 w-4" />
            Add Staff
          </button>
        }
      />

      <TabStrip
        tabs={[
          { key: "roster", label: "Shift Schedule & Attendance", badge: staff.length },
          {
            key: "payroll",
            label: "Monthly Payroll",
            badge: staff.filter((s) => s.active).length,
          },
        ]}
        activeKey={tab}
        onChange={setTab}
      />

      <NoticeBanner message={notice} onDismiss={() => setNotice("")} />

      {tab === "roster" ? (
        <div className="grid grid-cols-1 gap-4">
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-12">
            <div className="sm:col-span-6">
              <select
                id="hr-dept-filter"
                aria-label="Filter department"
                value={deptFilter}
                onChange={(e) => setDeptFilter(e.target.value)}
                className={selectBaseClass}
              >
                <option value="All">All Departments</option>
                {DEPARTMENTS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-6">
              <select
                id="hr-shift-filter"
                aria-label="Filter shift"
                value={shiftFilter}
                onChange={(e) => setShiftFilter(e.target.value)}
                className={selectBaseClass}
              >
                <option value="All">All 24/7 Shifts</option>
                {SHIFTS.map((s) => (
                  <option key={s.name} value={s.name}>
                    {s.name} Shift ({s.hours})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <DataTable
            data={filteredStaff}
            columns={rosterColumns}
            getRowKey={(s) => s.id}
            defaultSortKey="name"
            defaultSortDir="asc"
            emptyTitle="No staff match filters."
          />
        </div>
      ) : null}

      {tab === "payroll" ? (
        <div className="grid grid-cols-1 gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[#E6E4DF] bg-white px-4 py-2.5 text-[14.5px] text-[#18181B]">
            <span>
              Monthly staff salary summary based on attendance, overtime, allowances, and meal/advance deductions.
            </span>
            <button type="button" onClick={exportPayrollCsv} className={compactPrimaryActionClass}>
              Export Payroll CSV
            </button>
          </div>
          <div className="grid grid-cols-1 divide-y divide-[#E6E4DF] rounded-md border border-[#E6E4DF] bg-white sm:grid-cols-3 sm:divide-x sm:divide-y-0">
            <div className="px-4 py-3">
              <p className="text-[13px] font-medium uppercase tracking-wider text-[#6B6A65]">
                Total Gross Pay
              </p>
              <p className="mt-1 font-mono text-[19px] font-semibold tabular-nums text-[#18181B]">
                {formatCurrency(payrollTotals.gross, "NPR")}
              </p>
            </div>
            <div className="px-4 py-3">
              <p className="text-[13px] font-medium uppercase tracking-wider text-[#6B6A65]">
                Meal &amp; Advance Deductions
              </p>
              <p className="mt-1 font-mono text-[19px] font-semibold tabular-nums text-[#18181B]">
                {formatCurrency(payrollTotals.deductions, "NPR")}
              </p>
            </div>
            <div className="px-4 py-3">
              <p className="text-[13px] font-medium uppercase tracking-wider text-[#6B6A65]">
                Final Take-Home Pay
              </p>
              <p className="mt-1 font-mono text-[19px] font-semibold tabular-nums text-[#18181B]">
                {formatCurrency(payrollTotals.net, "NPR")}
              </p>
            </div>
          </div>

          {!canManagePayroll ? (
            <div className="rounded border border-[#E6E4DF] border-l-2 border-l-[#D97706] bg-white px-3.5 py-2 text-[14px] text-[#52525B]">
              Only Accountant, GM, or Owner can edit salary details ({settings.activeRole} is view-only).
            </div>
          ) : null}

          <div className="w-full min-w-0 overflow-x-auto rounded-md border border-[#E6E4DF] bg-white">
            <table className="w-full min-w-[700px] border-collapse text-left text-[14px]">
              <thead>
                <tr className="border-b border-[#E6E4DF] bg-white text-[13px] font-medium uppercase tracking-wider text-[#6B6A65]">
                  <th className="px-3.5 py-2.5">Staff &amp; Role</th>
                  <th className="px-3.5 py-2.5 text-right">Base + Raise</th>
                  <th className="px-3.5 py-2.5 text-right">Overtime &amp; Tips</th>
                  <th className="px-3.5 py-2.5 text-right">Gross Pay</th>
                  <th className="px-3.5 py-2.5 text-right">Deductions</th>
                  <th className="px-3.5 py-2.5 text-right">Take-Home Pay</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6E4DF]">
                {staff
                  .filter((s) => s.active)
                  .map((s) => {
                    const p = calculateStaffPayroll(s);
                    const ded = s.mealDeduction + s.advanceDeduction;
                    const net = Math.max(0, p.grossSalary - ded);
                    return (
                      <tr key={s.id} className="hover:bg-white">
                        <td className="px-3.5 py-2.5">
                          <p className="font-medium text-[#18181B]">{s.name}</p>
                          <p className="text-[13px] text-[#6B6A65]">{s.department}</p>
                        </td>
                        <td className="px-3.5 py-2.5 text-right font-mono text-[#18181B]">
                          Rs. {Math.round(p.basicWithGrade)}
                        </td>
                        <td className="px-3.5 py-2.5 text-right font-mono text-[#52525B]">
                          Rs. {Math.round(p.overtimePay + p.nightAllowance + s.tipsShare + s.allowances)}
                        </td>
                        <td className="px-3.5 py-2.5 text-right font-mono font-medium text-[#18181B]">
                          Rs. {Math.round(p.grossSalary)}
                        </td>
                        <td className="px-3.5 py-2.5 text-right font-mono text-[#6B6A65]">
                          Rs. {Math.round(ded)}
                        </td>
                        <td className="px-3.5 py-2.5 text-right font-mono font-semibold text-[#18181B]">
                          Rs. {Math.round(net)}
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}

      <SlideOver
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title={editingStaff ? `Edit ${editingStaff.name}` : "Add Staff Member"}
        size="lg"
      >
        <StaffForm
          key={editingStaff?.id ?? "new-staff"}
          member={editingStaff}
          onClose={() => setDrawerOpen(false)}
        />
      </SlideOver>

      <ConfirmDialog
        open={Boolean(deletingStaff)}
        onCancel={() => setDeletingStaff(null)}
        onConfirm={() => {
          if (deletingStaff) {
            hotelActions.deleteStaff(deletingStaff.id);
            setDeletingStaff(null);
          }
        }}
        title="Remove Staff Member"
        message={`Remove ${deletingStaff?.name ?? ""} from HR roster and payroll?`}
        confirmLabel="Remove"
        tone="danger"
      />
    </div>
  );
}

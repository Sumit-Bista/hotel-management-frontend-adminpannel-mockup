import type {
  Booking,
  CalendarMode,
  CurrencyCode,
  Invoice,
  MealPlan,
  PaymentStatus,
  Room,
  StaffMember,
  TariffTier,
  UserRole,
} from "./types";

const CURRENCY_CONFIG: Record<CurrencyCode, { symbol: string; decimals: number }> = {
  NPR: { symbol: "Rs. ", decimals: 0 },
  USD: { symbol: "$", decimals: 2 },
  EUR: { symbol: "€", decimals: 2 },
  GBP: { symbol: "£", decimals: 2 },
  INR: { symbol: "₹", decimals: 0 },
};

const SHORT_MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

const BS_MONTH_NAMES = [
  "Baisakh",
  "Jestha",
  "Ashadh",
  "Shrawan",
  "Bhadra",
  "Ashwin",
  "Kartik",
  "Mangsir",
  "Poush",
  "Magh",
  "Falgun",
  "Chaitra",
];

// BS month lengths anchored to Baisakh 1, 2081 BS = 2024-04-13 AD
const BS_YEARS_DATA: Array<{ bsYear: number; startAd: string; months: number[] }> = [
  {
    bsYear: 2081,
    startAd: "2024-04-13",
    months: [31, 32, 31, 32, 31, 30, 30, 30, 29, 30, 29, 31],
  },
  {
    bsYear: 2082,
    startAd: "2025-04-14",
    months: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
  },
  {
    bsYear: 2083,
    startAd: "2026-04-14",
    months: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
  },
  {
    bsYear: 2084,
    startAd: "2027-04-14",
    months: [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 31],
  },
  {
    bsYear: 2085,
    startAd: "2028-04-13",
    months: [31, 32, 31, 32, 31, 30, 30, 30, 29, 30, 29, 31],
  },
];

export function getLocalTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function formatNowLabel(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  const hh = String(now.getHours()).padStart(2, "0");
  const mm = String(now.getMinutes()).padStart(2, "0");
  return `${y}-${m}-${d} ${hh}:${mm}`;
}

function parseISODateUTC(iso: string): number {
  const [y, m, d] = iso.split("-").map(Number);
  if (!y || !m || !d) return Number.NaN;
  return Date.UTC(y, m - 1, d);
}

export function addDaysISO(isoDate: string, days: number): string {
  const ms = parseISODateUTC(isoDate);
  if (Number.isNaN(ms)) return isoDate;
  const target = new Date(ms + days * 86_400_000);
  const y = target.getUTCFullYear();
  const m = String(target.getUTCMonth() + 1).padStart(2, "0");
  const d = String(target.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function daysBetweenISO(fromIso: string, toIso: string): number {
  const a = parseISODateUTC(fromIso);
  const b = parseISODateUTC(toIso);
  if (Number.isNaN(a) || Number.isNaN(b)) return 0;
  return Math.round((b - a) / 86_400_000);
}

export function calculateNights(checkInDate: string, checkOutDate: string): number {
  const diff = daysBetweenISO(checkInDate, checkOutDate);
  return Math.max(1, diff);
}

export function isCheckOutAfterCheckIn(checkInDate: string, checkOutDate: string): boolean {
  return daysBetweenISO(checkInDate, checkOutDate) > 0;
}

export function adToBsParts(isoDate: string): {
  year: number;
  month: number;
  day: number;
  monthName: string;
} {
  const targetMs = parseISODateUTC(isoDate);
  if (Number.isNaN(targetMs)) {
    return { year: 2083, month: 9, day: 2, monthName: "Poush" };
  }
  for (let i = BS_YEARS_DATA.length - 1; i >= 0; i--) {
    const entry = BS_YEARS_DATA[i];
    const startMs = parseISODateUTC(entry.startAd);
    if (targetMs >= startMs) {
      let remaining = Math.floor((targetMs - startMs) / 86_400_000);
      for (let mIdx = 0; mIdx < 12; mIdx++) {
        const len = entry.months[mIdx];
        if (remaining < len) {
          return {
            year: entry.bsYear,
            month: mIdx + 1,
            day: remaining + 1,
            monthName: BS_MONTH_NAMES[mIdx],
          };
        }
        remaining -= len;
      }
    }
  }
  return { year: 2083, month: 9, day: 2, monthName: "Poush" };
}

export function formatShortDate(isoDate: string, mode: CalendarMode = "AD"): string {
  if (mode === "BS") {
    const bs = adToBsParts(isoDate);
    return `${bs.monthName} ${bs.day}, ${bs.year} BS`;
  }
  const parts = isoDate.split("-");
  if (parts.length !== 3) return isoDate;
  const year = parts[0];
  const monthIdx = Number(parts[1]) - 1;
  const day = Number(parts[2]);
  const monthName = SHORT_MONTHS[monthIdx];
  if (!monthName || Number.isNaN(day)) return isoDate;
  return `${monthName} ${day}, ${year}`;
}

export function formatCompactDate(isoDate: string, mode: CalendarMode = "AD"): string {
  if (mode === "BS") {
    const bs = adToBsParts(isoDate);
    return `${bs.monthName.slice(0, 3)} ${bs.day}`;
  }
  const parts = isoDate.split("-");
  if (parts.length !== 3) return isoDate;
  const monthIdx = Number(parts[1]) - 1;
  const day = Number(parts[2]);
  const monthName = SHORT_MONTHS[monthIdx];
  if (!monthName || Number.isNaN(day)) return isoDate;
  return `${monthName} ${day}`;
}

export function getNepalFiscalYear(isoDate: string): string {
  const bs = adToBsParts(isoDate);
  const startYear = bs.month >= 4 ? bs.year : bs.year - 1;
  const endTwo = String((startYear + 1) % 100).padStart(2, "0");
  return `${startYear}/${endTwo}`;
}

export function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function formatCurrency(
  amountInCurrency: number,
  currency: CurrencyCode = "NPR",
): string {
  const cfg = CURRENCY_CONFIG[currency] ?? CURRENCY_CONFIG.NPR;
  const safe = Number.isFinite(amountInCurrency) ? amountInCurrency : 0;
  const sign = safe < 0 ? "-" : "";
  const formatted = new Intl.NumberFormat("en-US", {
    minimumFractionDigits: cfg.decimals,
    maximumFractionDigits: cfg.decimals,
  }).format(Math.abs(safe));
  return `${sign}${cfg.symbol}${formatted}`;
}

export function formatMoneyFromNpr(
  amountNpr: number,
  currency: CurrencyCode,
  nrbRates: Record<CurrencyCode, number>,
): string {
  const rate = nrbRates[currency] || 1;
  const converted = currency === "NPR" ? amountNpr : roundMoney(amountNpr / rate);
  return formatCurrency(converted, currency);
}

export function mealPlanSupplementNpr(plan: MealPlan): number {
  switch (plan) {
    case "EP":
      return 0;
    case "BB":
      return 950;
    case "MAP":
      return 2400;
    case "AP":
      return 3800;
  }
}

export function tariffTierMultiplier(tier: TariffTier): number {
  switch (tier) {
    case "Nepali":
      return 0.85;
    case "SAARC":
      return 0.95;
    case "Foreigner":
      return 1;
    case "B2B Agency Net":
      return 0.8;
  }
}

export function derivePaymentStatus(grandTotal: number, paidAmount: number): PaymentStatus {
  const total = roundMoney(Math.max(0, grandTotal));
  const paid = roundMoney(Math.max(0, paidAmount));
  if (total === 0 || paid >= total) return "Paid";
  if (paid > 0) return "Partial";
  return "Unpaid";
}

export interface InvoiceTotals {
  extraTotalNpr: number;
  subtotalNpr: number;
  discountNpr: number;
  taxableBaseNpr: number;
  luxuryTaxNpr: number;
  vatNpr: number;
  voluntaryTipNpr: number;
  creditNotesNpr: number;
  grandTotalNpr: number;
  balanceDueNpr: number;
  companyShareNpr: number;
  guestShareNpr: number;
  derivedStatus: PaymentStatus;
}

export function calculateInvoiceTotals(
  invoice: Pick<
    Invoice,
    | "roomChargesNpr"
    | "extraCharges"
    | "discountNpr"
    | "applyLuxuryTax"
    | "applyVat"
    | "voluntaryTipNpr"
    | "paidAmountNpr"
    | "splitToCityLedger"
    | "creditNotes"
  >,
  vatRate: number,
  luxuryTaxRate: number,
  hotelLuxuryEnabled: boolean,
): InvoiceTotals {
  const roomChargesNpr = Math.max(0, Number(invoice.roomChargesNpr) || 0);
  const extraTotalNpr = roundMoney(
    invoice.extraCharges.reduce((sum, item) => sum + Math.max(0, Number(item.amountNpr) || 0), 0),
  );
  const subtotalNpr = roundMoney(roomChargesNpr + extraTotalNpr);
  const discountNpr = roundMoney(
    Math.min(subtotalNpr, Math.max(0, Number(invoice.discountNpr) || 0)),
  );
  const taxableBaseNpr = roundMoney(Math.max(0, subtotalNpr - discountNpr));

  const effectiveLuxuryRate =
    invoice.applyLuxuryTax && hotelLuxuryEnabled ? Math.max(0, Number(luxuryTaxRate) || 0) : 0;
  const luxuryTaxNpr = roundMoney((taxableBaseNpr * effectiveLuxuryRate) / 100);

  const effectiveVatRate = invoice.applyVat ? Math.max(0, Number(vatRate) || 0) : 0;
  // 13% VAT applies on top of taxable amount + 2% luxury tax per Nepal IRD rules.
  const vatNpr = roundMoney(((taxableBaseNpr + luxuryTaxNpr) * effectiveVatRate) / 100);

  const voluntaryTipNpr = roundMoney(Math.max(0, Number(invoice.voluntaryTipNpr) || 0));
  const creditNotesNpr = roundMoney(
    (invoice.creditNotes ?? []).reduce((s, c) => s + Math.max(0, c.amountNpr), 0),
  );

  const grandTotalNpr = roundMoney(
    Math.max(0, taxableBaseNpr + luxuryTaxNpr + vatNpr + voluntaryTipNpr - creditNotesNpr),
  );
  const paidAmountNpr = roundMoney(Math.max(0, Number(invoice.paidAmountNpr) || 0));
  const balanceDueNpr = roundMoney(Math.max(0, grandTotalNpr - paidAmountNpr));
  const derivedStatus = derivePaymentStatus(grandTotalNpr, paidAmountNpr);

  const roomRatio = subtotalNpr > 0 ? roomChargesNpr / subtotalNpr : 1;
  const companyShareNpr = invoice.splitToCityLedger
    ? roundMoney(Math.max(0, grandTotalNpr - voluntaryTipNpr) * roomRatio)
    : 0;
  const guestShareNpr = roundMoney(Math.max(0, grandTotalNpr - companyShareNpr));

  return {
    extraTotalNpr,
    subtotalNpr,
    discountNpr,
    taxableBaseNpr,
    luxuryTaxNpr,
    vatNpr,
    voluntaryTipNpr,
    creditNotesNpr,
    grandTotalNpr,
    balanceDueNpr,
    companyShareNpr,
    guestShareNpr,
    derivedStatus,
  };
}

export interface PayrollCalculation {
  basicWithGrade: number;
  overtimePay: number;
  nightAllowance: number;
  grossSalary: number;
  employerSsf20: number;
  employeeSsf11: number;
  totalSsf31: number;
  annualTaxableIncome: number;
  monthlyTds: number;
  netPayable: number;
}

export function calculateStaffPayroll(member: StaffMember): PayrollCalculation {
  const basicWithGrade = Math.max(0, member.basicSalary + member.gradeIncrement);
  const hourlyRate = basicWithGrade / 208;
  const overtimePay = roundMoney(member.overtimeHours * hourlyRate * 1.5);
  const nightAllowance = roundMoney(member.nightShiftsCount * 250);
  const grossSalary = roundMoney(
    basicWithGrade +
      member.allowances +
      overtimePay +
      nightAllowance +
      member.tipsShare,
  );

  const employerSsf20 = member.ssfEnrolled ? roundMoney(basicWithGrade * 0.2) : 0;
  const employeeSsf11 = member.ssfEnrolled ? roundMoney(basicWithGrade * 0.11) : 0;
  const totalSsf31 = roundMoney(employerSsf20 + employeeSsf11);

  const annualTaxableIncome = Math.max(0, (grossSalary - employeeSsf11) * 12);
  let annualTax = 0;
  let rem = annualTaxableIncome;

  // First slab up to 500,000: 1% SST waived for SSF-enrolled staff.
  const slab1 = Math.min(rem, 500_000);
  if (!member.ssfEnrolled) {
    annualTax += slab1 * 0.01;
  }
  rem -= slab1;

  if (rem > 0) {
    const slab2 = Math.min(rem, 200_000);
    annualTax += slab2 * 0.1;
    rem -= slab2;
  }
  if (rem > 0) {
    const slab3 = Math.min(rem, 300_000);
    annualTax += slab3 * 0.2;
    rem -= slab3;
  }
  if (rem > 0) {
    const slab4 = Math.min(rem, 1_000_000);
    annualTax += slab4 * 0.3;
    rem -= slab4;
  }
  if (rem > 0) {
    annualTax += rem * 0.36;
  }

  const monthlyTds = roundMoney(annualTax / 12);
  const netPayable = roundMoney(
    Math.max(
      0,
      grossSalary -
        employeeSsf11 -
        monthlyTds -
        member.mealDeduction -
        member.advanceDeduction,
    ),
  );

  return {
    basicWithGrade,
    overtimePay,
    nightAllowance,
    grossSalary,
    employerSsf20,
    employeeSsf11,
    totalSsf31,
    annualTaxableIncome,
    monthlyTds,
    netPayable,
  };
}

export type PermissionKey =
  | "editRates"
  | "deleteRecords"
  | "voidKot"
  | "runNightAudit"
  | "managePayroll"
  | "manageSettings"
  | "managePos"
  | "manageStores"
  | "manageHousekeeping"
  | "manageCompliance"
  | "viewAccounting";

const ROLE_PERMISSIONS: Record<UserRole, PermissionKey[]> = {
  Owner: [
    "editRates",
    "deleteRecords",
    "voidKot",
    "runNightAudit",
    "managePayroll",
    "manageSettings",
    "managePos",
    "manageStores",
    "manageHousekeeping",
    "manageCompliance",
    "viewAccounting",
  ],
  GM: [
    "editRates",
    "deleteRecords",
    "voidKot",
    "runNightAudit",
    "managePayroll",
    "manageSettings",
    "managePos",
    "manageStores",
    "manageHousekeeping",
    "manageCompliance",
    "viewAccounting",
  ],
  "Front Desk Officer": ["manageCompliance", "managePos"],
  "Night Auditor": ["runNightAudit", "viewAccounting", "manageCompliance"],
  "F&B Cashier": ["managePos"],
  "Captain/Waiter": ["managePos"],
  Storekeeper: ["manageStores"],
  "Housekeeping Supervisor": ["manageHousekeeping"],
  Accountant: ["viewAccounting", "managePayroll", "manageCompliance", "runNightAudit"],
};

export function hasRolePermission(role: UserRole, permission: PermissionKey): boolean {
  return ROLE_PERMISSIONS[role]?.includes(permission) ?? false;
}

export function generateNextId(prefix: string, existingIds: string[], startAt = 1001): string {
  let maxNum = startAt - 1;
  for (const id of existingIds) {
    if (!id.startsWith(prefix)) continue;
    const suffix = id.slice(prefix.length);
    const parsed = Number.parseInt(suffix, 10);
    if (!Number.isNaN(parsed) && parsed > maxNum) {
      maxNum = parsed;
    }
  }
  return `${prefix}${maxNum + 1}`;
}

export function hasRoomDateOverlap(
  bookings: Booking[],
  roomNumber: string,
  checkInDate: string,
  checkOutDate: string,
  ignoreBookingId?: string,
): Booking | undefined {
  return bookings.find((b) => {
    if (b.id === ignoreBookingId) return false;
    if (b.roomNumber !== roomNumber) return false;
    if (b.bookingStatus === "Cancelled" || b.bookingStatus === "Checked-Out") return false;
    return checkInDate < b.checkOutDate && checkOutDate > b.checkInDate;
  });
}

export function sortRoomsByNumber(rooms: Room[]): Room[] {
  return [...rooms].sort((a, b) =>
    a.roomNumber.localeCompare(b.roomNumber, undefined, { numeric: true }),
  );
}

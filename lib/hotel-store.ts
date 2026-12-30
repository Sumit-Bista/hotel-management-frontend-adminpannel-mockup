"use client";

import { useSyncExternalStore } from "react";
import {
  calculateInvoiceTotals,
  calculateNights,
  formatNowLabel,
  generateNextId,
  getLocalTodayISO,
  getNepalFiscalYear,
  mealPlanSupplementNpr,
  roundMoney,
  sortRoomsByNumber,
  tariffTierMultiplier,
} from "./hotel-utils";
import { createSeedState, STATIC_SEED_STATE } from "./seed-data";
import type {
  AccountingEntry,
  AuditLogEntry,
  BanquetEvent,
  Booking,
  ComplianceLicense,
  ExtraChargeCategory,
  Guest,
  GuestMessageLog,
  HotelSettings,
  HotelState,
  HousekeepingCondition,
  HousekeepingPriority,
  HousekeepingTask,
  Invoice,
  KitchenTicket,
  KitchenTicketItem,
  LostFoundItem,
  MaintenanceTicket,
  MenuItem,
  PaymentMethod,
  PosTable,
  RatePlan,
  Room,
  RoomStatus,
  StaffMember,
  StoreName,
  StoreTransaction,
  UserRole,
} from "./types";

const STORAGE_KEY = "lazimpat-courtyard-admin:v1";

let clientState: HotelState = STATIC_SEED_STATE;
let clientInitialized = false;
let storageBound = false;
const listeners = new Set<() => void>();

function emit(): void {
  for (const listener of listeners) {
    listener();
  }
}

function isValidHotelState(value: unknown): value is HotelState {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Partial<HotelState>;
  return (
    typeof candidate.today === "string" &&
    Boolean(candidate.settings) &&
    Array.isArray(candidate.rooms) &&
    Array.isArray(candidate.bookings) &&
    Array.isArray(candidate.guests) &&
    Array.isArray(candidate.housekeeping) &&
    Array.isArray(candidate.invoices) &&
    Array.isArray(candidate.staff) &&
    Array.isArray(candidate.kitchenTickets) &&
    Array.isArray(candidate.auditLogs)
  );
}

function normalizeRoomCategory(category: string): Room["category"] {
  if (category === "Farm View" || category === "Deluxe") return "Farm View";
  if (category === "Family" || category === "Suite") return "Family";
  return "Garden";
}

function persistState(nextState: HotelState): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextState));
  } catch {
    // Ignore storage quota errors.
  }
}

function handleStorageEvent(event: StorageEvent): void {
  if (event.key !== STORAGE_KEY || !event.newValue) return;
  try {
    const parsed: unknown = JSON.parse(event.newValue);
    if (isValidHotelState(parsed)) {
      clientState = parsed;
      emit();
    }
  } catch {
    // Ignore malformed payloads.
  }
}

function ensureClientInitialized(): void {
  if (clientInitialized || typeof window === "undefined") return;
  clientInitialized = true;
  const realToday = getLocalTodayISO();
  let loaded: HotelState | null = null;

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      if (isValidHotelState(parsed)) {
        const normalizedSettings: HotelSettings = {
          ...parsed.settings,
          activePropertyId: STATIC_SEED_STATE.settings.activePropertyId,
          hotelName: STATIC_SEED_STATE.settings.hotelName,
          address: STATIC_SEED_STATE.settings.address,
          phone: STATIC_SEED_STATE.settings.phone,
          email: STATIC_SEED_STATE.settings.email,
          currency: "NPR",
          vatRate: 0,
          luxuryTaxRate: 0,
          luxuryTaxEnabled: false,
        };
        const seedRoomById = new Map(STATIC_SEED_STATE.rooms.map((r) => [r.id, r]));
        loaded = {
          ...parsed,
          properties: STATIC_SEED_STATE.properties,
          rooms: parsed.rooms.map((room) => {
            const seedRoom = seedRoomById.get(room.id);
            const hasAirCon = room.amenities.some((a) => a.toLowerCase().includes("a/c"));
            return {
              ...room,
              category: normalizeRoomCategory(room.category),
              amenities: !hasAirCon && seedRoom ? seedRoom.amenities : room.amenities,
            };
          }),
          bookings: parsed.bookings.map((booking) => ({
            ...booking,
            roomType: normalizeRoomCategory(booking.roomType),
          })),
          today: parsed.today === realToday ? parsed.today : realToday,
          settings: normalizedSettings,
        };
      }
    }
  } catch {
    loaded = null;
  }

  if (!loaded) {
    loaded = createSeedState(realToday);
    persistState(loaded);
  }

  if (loaded !== clientState) {
    clientState = loaded;
    queueMicrotask(emit);
  }
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  if (typeof window !== "undefined") {
    ensureClientInitialized();
    if (!storageBound) {
      window.addEventListener("storage", handleStorageEvent);
      storageBound = true;
    }
  }

  return () => {
    listeners.delete(listener);
    if (listeners.size === 0 && storageBound && typeof window !== "undefined") {
      window.removeEventListener("storage", handleStorageEvent);
      storageBound = false;
    }
  };
}

function getSnapshot(): HotelState {
  return clientState;
}

function getServerSnapshot(): HotelState {
  return STATIC_SEED_STATE;
}

function withAudit(
  state: HotelState,
  action: string,
  module: string,
  detail: string,
  reason?: string,
): HotelState {
  const actor =
    state.staff.find((s) => s.role === state.settings.activeRole) ?? state.staff[0];
  const entry: AuditLogEntry = {
    id: generateNextId(
      "AUD-",
      state.auditLogs.map((a) => a.id),
      101,
    ),
    timestamp: formatNowLabel(),
    userRole: state.settings.activeRole,
    userName: actor?.name ?? state.settings.activeRole,
    action,
    module,
    detail,
    reason,
  };
  const offlineQueue =
    state.settings.offlineMode && action !== "OFFLINE_SYNC"
      ? [
          {
            id: generateNextId(
              "OFF-",
              state.offlineQueue.map((o) => o.id),
              1,
            ),
            timestamp: entry.timestamp,
            module,
            summary: `${action}: ${detail}`,
          },
          ...state.offlineQueue,
        ]
      : state.offlineQueue;

  return {
    ...state,
    auditLogs: [entry, ...state.auditLogs].slice(0, 120),
    offlineQueue,
  };
}

function updateState(updater: (prev: HotelState) => HotelState): void {
  ensureClientInitialized();
  const next = updater(clientState);
  if (next === clientState) return;
  clientState = next;
  persistState(next);
  emit();
}

export function useHotelStore(): HotelState {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

function roomStatusFromCondition(
  condition: HousekeepingCondition,
  isRoomOccupied: boolean,
): RoomStatus {
  if (condition === "Out of Order") return "Out of Order";
  if (isRoomOccupied) return "Occupied";
  if (condition === "Inspected") return "Inspected";
  if (condition === "Clean") return "Vacant Clean";
  return "Vacant Dirty";
}

function conditionFromRoomStatus(status: RoomStatus): HousekeepingCondition {
  switch (status) {
    case "Out of Order":
      return "Out of Order";
    case "Inspected":
      return "Inspected";
    case "Vacant Clean":
      return "Clean";
    case "Occupied":
      return "Inspected";
    case "Vacant Dirty":
      return "Dirty";
  }
}

function upsertHousekeepingForRoom(
  tasks: HousekeepingTask[],
  roomNumber: string,
  condition: HousekeepingCondition,
  notes: string,
  priority: HousekeepingPriority = "Normal",
  staff: StaffMember[] = [],
): HousekeepingTask[] {
  const nowLabel = formatNowLabel();
  const existing = tasks.find((t) => t.roomNumber === roomNumber);
  if (existing) {
    return tasks.map((t) =>
      t.id === existing.id
        ? {
            ...t,
            condition,
            priority: priority === "Urgent" ? "Urgent" : t.priority,
            lastUpdated: nowLabel,
            notes: notes || t.notes,
          }
        : t,
    );
  }

  const defaultStaff =
    staff.find(
      (s) =>
        s.active &&
        (condition === "Out of Order"
          ? s.role === "Storekeeper" || s.role === "Housekeeping Supervisor"
          : s.role === "Housekeeping Supervisor"),
    )?.name ?? "Sabina Rai";

  const newTask: HousekeepingTask = {
    id: generateNextId(
      "HK-",
      tasks.map((t) => t.id),
      101,
    ),
    roomNumber,
    condition,
    assignedStaff: defaultStaff,
    shift: "Morning",
    priority,
    linenStatus: condition === "Dirty" ? "In Laundry" : "Fresh",
    checklist: {
      bedMade: condition === "Clean" || condition === "Inspected",
      bathSanitized: condition === "Clean" || condition === "Inspected",
      minibarChecked: true,
      amenitiesRestocked: condition === "Clean" || condition === "Inspected",
    },
    minibarPosted: false,
    lastUpdated: nowLabel,
    notes,
  };
  return [newTask, ...tasks];
}

function ensureInvoiceForBooking(state: HotelState, booking: Booking): Invoice[] {
  const existing = state.invoices.find((inv) => inv.bookingRef === booking.id);
  if (existing) {
    if (existing.finalized) return state.invoices;
    return state.invoices.map((inv) => {
      if (inv.id !== existing.id) return inv;
      const updatedBase = {
        ...inv,
        guestName: booking.guestName,
        roomNumber: booking.roomNumber,
        roomChargesNpr: booking.totalAmountNpr,
        splitToCityLedger: booking.splitFolio,
        cityLedgerAccountId: booking.cityLedgerAccountId,
      };
      const totals = calculateInvoiceTotals(
        updatedBase,
        state.settings.vatRate,
        state.settings.luxuryTaxRate,
        state.settings.luxuryTaxEnabled,
      );
      return {
        ...updatedBase,
        status: totals.derivedStatus,
      };
    });
  }

  const fyPrefix = `INV-${state.settings.fiscalYear.slice(0, 4)}-`;
  const invoiceNumber = generateNextId(
    fyPrefix,
    state.invoices.map((i) => i.invoiceNumber),
    1,
  ).replace(fyPrefix, (m) => m) ;
  const paddedNumber = `${fyPrefix}${String(
    Math.max(
      1,
      ...state.invoices
        .filter((i) => i.invoiceNumber.startsWith(fyPrefix))
        .map((i) => Number.parseInt(i.invoiceNumber.slice(fyPrefix.length), 10) || 0),
    ) + 1,
  ).padStart(3, "0")}`;

  const draftBase: Omit<Invoice, "status"> = {
    id: invoiceNumber === paddedNumber ? paddedNumber : paddedNumber,
    invoiceNumber: paddedNumber,
    fiscalYear: getNepalFiscalYear(state.today),
    bookingRef: booking.id,
    guestName: booking.guestName,
    roomNumber: booking.roomNumber,
    department: "Rooms",
    roomChargesNpr: booking.totalAmountNpr,
    extraCharges: [],
    discountNpr: 0,
    applyLuxuryTax: false,
    applyVat: false,
    voluntaryTipNpr: 0,
    currency: "NPR",
    exchangeRateToNpr: 1,
    paidAmountNpr: 0,
    paymentMethod: booking.splitFolio ? "City Ledger" : "Card",
    splitToCityLedger: booking.splitFolio,
    cityLedgerAccountId: booking.cityLedgerAccountId,
    cbmsSynced: false,
    finalized: false,
    creditNotes: [],
    issuedDate: state.today,
    notes: "",
  };

  const totals = calculateInvoiceTotals(
    draftBase,
    state.settings.vatRate,
    state.settings.luxuryTaxRate,
    state.settings.luxuryTaxEnabled,
  );
  const initialPaid =
    booking.paymentStatus === "Paid"
      ? totals.grandTotalNpr
      : booking.paymentStatus === "Partial"
        ? roundMoney(totals.grandTotalNpr * 0.45)
        : 0;

  const finalTotals = calculateInvoiceTotals(
    { ...draftBase, paidAmountNpr: initialPaid },
    state.settings.vatRate,
    state.settings.luxuryTaxRate,
    state.settings.luxuryTaxEnabled,
  );

  return [
    {
      ...draftBase,
      paidAmountNpr: initialPaid,
      status: finalTotals.derivedStatus,
    },
    ...state.invoices,
  ];
}

export type BookingInput = Omit<Booking, "id" | "nights" | "totalAmountNpr"> & {
  id?: string;
  createGuestIfNew?: boolean;
  guestKyc?: {
    idType?: Guest["idType"];
    idNumber?: string;
    idScanAttached?: boolean;
    idScanName?: string;
    vip?: boolean;
    roomPreference?: string;
  };
};

export type RoomInput = Omit<Room, "id"> & { id?: string };
export type GuestInput = Omit<Guest, "id"> & { id?: string };
export type HousekeepingInput = Omit<HousekeepingTask, "id" | "lastUpdated"> & { id?: string };
export type InvoiceInput = Omit<Invoice, "id" | "invoiceNumber" | "status" | "fiscalYear"> & {
  id?: string;
  invoiceNumber?: string;
};
export type StaffInput = Omit<StaffMember, "id"> & { id?: string };

export const hotelActions = {
  setActiveRole(role: UserRole): void {
    updateState((prev) =>
      withAudit(
        {
          ...prev,
          settings: { ...prev.settings, activeRole: role },
        },
        "SWITCH_ROLE",
        "Governance",
        `Active operator role switched to ${role}`,
      ),
    );
  },

  switchProperty(propertyId: string): void {
    updateState((prev) => {
      const target = prev.properties.find((p) => p.id === propertyId);
      if (!target) return prev;
      return withAudit(
        {
          ...prev,
          settings: {
            ...prev.settings,
            activePropertyId: target.id,
            hotelName: target.name,
            address: `${target.location}, Nepal`,
            luxuryTaxEnabled: false,
          },
        },
        "SWITCH_PROPERTY",
        "Multi-Property",
        `Switched active branch to ${target.name}`,
      );
    });
  },

  toggleCalendarMode(): void {
    updateState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        calendarMode: prev.settings.calendarMode === "AD" ? "BS" : "AD",
      },
    }));
  },

  toggleOfflineMode(): void {
    updateState((prev) => {
      const nextOffline = !prev.settings.offlineMode;
      const syncedCount = prev.offlineQueue.length;
      const next: HotelState = {
        ...prev,
        settings: { ...prev.settings, offlineMode: nextOffline },
        offlineQueue: nextOffline ? prev.offlineQueue : [],
      };
      return withAudit(
        next,
        nextOffline ? "OFFLINE_MODE_ON" : "OFFLINE_SYNC",
        "Architecture",
        nextOffline
          ? "Switched to Offline-First mode; local mutations queued"
          : `Reconnected online and synced ${syncedCount} queued mutations`,
      );
    });
  },

  syncOfflineQueue(): void {
    updateState((prev) => {
      const count = prev.offlineQueue.length;
      if (count === 0) return prev;
      return withAudit(
        { ...prev, offlineQueue: [] },
        "OFFLINE_SYNC",
        "Architecture",
        `Flushed ${count} offline-queued operations to ledger`,
      );
    });
  },

  checkInBooking(bookingId: string): void {
    updateState((prev) => {
      const target = prev.bookings.find((b) => b.id === bookingId);
      if (!target || target.bookingStatus === "Checked-In" || target.bookingStatus === "Cancelled") {
        return prev;
      }

      const updatedBooking: Booking = {
        ...target,
        bookingStatus: "Checked-In",
        kycVerified: true,
      };
      const bookings = prev.bookings.map((b) => (b.id === bookingId ? updatedBooking : b));
      const rooms = prev.rooms.map((r) =>
        r.roomNumber === updatedBooking.roomNumber ? { ...r, status: "Occupied" as const } : r,
      );
      const housekeeping = prev.housekeeping.map((t) =>
        t.roomNumber === updatedBooking.roomNumber
          ? { ...t, condition: "Inspected" as const, lastUpdated: formatNowLabel() }
          : t,
      );
      const invoices = ensureInvoiceForBooking({ ...prev, bookings }, updatedBooking);

      return withAudit(
        { ...prev, bookings, rooms, housekeeping, invoices },
        "CHECK_IN",
        "Front Office",
        `Checked in ${updatedBooking.guestName} (${updatedBooking.id}) to Room ${updatedBooking.roomNumber}`,
      );
    });
  },

  checkOutBooking(bookingId: string): void {
    updateState((prev) => {
      const target = prev.bookings.find((b) => b.id === bookingId);
      if (!target || target.bookingStatus === "Checked-Out" || target.bookingStatus === "Cancelled") {
        return prev;
      }

      const updatedBooking: Booking = { ...target, bookingStatus: "Checked-Out" };
      const bookings = prev.bookings.map((b) => (b.id === bookingId ? updatedBooking : b));

      const stillOccupied = bookings.some(
        (b) => b.roomNumber === updatedBooking.roomNumber && b.bookingStatus === "Checked-In",
      );
      const rooms = prev.rooms.map((r) =>
        r.roomNumber === updatedBooking.roomNumber && !stillOccupied
          ? { ...r, status: "Vacant Dirty" as const }
          : r,
      );

      const arrivalTodayForRoom = bookings.some(
        (b) =>
          b.roomNumber === updatedBooking.roomNumber &&
          b.checkInDate === prev.today &&
          b.bookingStatus === "Confirmed",
      );

      const housekeeping = upsertHousekeepingForRoom(
        prev.housekeeping,
        updatedBooking.roomNumber,
        "Dirty",
        `Checkout turnover after ${updatedBooking.guestName}.`,
        arrivalTodayForRoom ? "Urgent" : "Normal",
        prev.staff,
      );

      const guests = prev.guests.map((g) => {
        const matches =
          (updatedBooking.guestId && g.id === updatedBooking.guestId) ||
          g.fullName.toLowerCase() === updatedBooking.guestName.toLowerCase();
        return matches
          ? {
              ...g,
              stayCount: g.stayCount + 1,
              loyaltyPoints: g.loyaltyPoints + Math.round(updatedBooking.totalAmountNpr / 100),
            }
          : g;
      });

      return withAudit(
        { ...prev, bookings, rooms, housekeeping, guests },
        "CHECK_OUT",
        "Front Office",
        `Checked out ${updatedBooking.guestName} from Room ${updatedBooking.roomNumber}; room flagged Vacant Dirty`,
      );
    });
  },

  moveBookingRoom(bookingId: string, targetRoomNumber: string): void {
    updateState((prev) => {
      const target = prev.bookings.find((b) => b.id === bookingId);
      const newRoom = prev.rooms.find((r) => r.roomNumber === targetRoomNumber);
      if (!target || !newRoom || target.roomNumber === targetRoomNumber) return prev;

      const oldRoomNumber = target.roomNumber;
      const updatedBooking: Booking = {
        ...target,
        roomNumber: newRoom.roomNumber,
        roomType: newRoom.category,
      };
      const bookings = prev.bookings.map((b) => (b.id === bookingId ? updatedBooking : b));

      let rooms = prev.rooms;
      if (target.bookingStatus === "Checked-In") {
        const oldStillOccupied = bookings.some(
          (b) => b.roomNumber === oldRoomNumber && b.bookingStatus === "Checked-In",
        );
        rooms = rooms.map((r) => {
          if (r.roomNumber === oldRoomNumber && !oldStillOccupied) {
            return { ...r, status: "Vacant Dirty" as const };
          }
          if (r.roomNumber === newRoom.roomNumber) {
            return { ...r, status: "Occupied" as const };
          }
          return r;
        });
      }

      const invoices = prev.invoices.map((inv) =>
        inv.bookingRef === bookingId && !inv.finalized
          ? { ...inv, roomNumber: newRoom.roomNumber }
          : inv,
      );

      return withAudit(
        { ...prev, bookings, rooms, invoices },
        "ROOM_MOVE",
        "Tape Chart",
        `Moved ${target.id} (${target.guestName}) from Room ${oldRoomNumber} to Room ${newRoom.roomNumber} (${newRoom.category})`,
      );
    });
  },

  upsertBooking(input: BookingInput): string {
    let savedBookingId = input.id ?? "";
    updateState((prev) => {
      const existing = input.id ? prev.bookings.find((b) => b.id === input.id) : undefined;
      const room = prev.rooms.find((r) => r.roomNumber === input.roomNumber);
      const nights =
        input.stayType === "Day-Use"
          ? 1
          : calculateNights(input.checkInDate, input.checkOutDate);

      const baseRateNpr = room ? room.nightlyRateNpr : input.baseRateNpr || 11500;
      const tierRate = Math.round(baseRateNpr * tariffTierMultiplier(input.tariffTier));
      const effectiveNightly =
        (input.rateOverrideNpr && input.rateOverrideNpr > 0 ? input.rateOverrideNpr : tierRate) +
        mealPlanSupplementNpr(input.mealPlan);

      const chargeableNights = Math.max(0, nights - (input.complimentaryNights || 0));
      const gross = effectiveNightly * chargeableNights + (input.earlyLateFeeNpr || 0);
      const totalAmountNpr = Math.max(
        0,
        Math.round(gross * (1 - (input.discountPct || 0) / 100)),
      );

      let guests = prev.guests;
      let guestId = input.guestId;
      if (!guestId) {
        const matched = guests.find(
          (g) =>
            g.fullName.trim().toLowerCase() === input.guestName.trim().toLowerCase() ||
            (input.email && g.email.trim().toLowerCase() === input.email.trim().toLowerCase()),
        );
        if (matched) {
          guestId = matched.id;
          if (input.guestKyc) {
            guests = guests.map((g) =>
              g.id === matched.id
                ? {
                    ...g,
                    idType: input.guestKyc?.idType ?? g.idType,
                    idNumber: input.guestKyc?.idNumber ?? g.idNumber,
                    idScanAttached: input.guestKyc?.idScanAttached ?? g.idScanAttached,
                    idScanName: input.guestKyc?.idScanName ?? g.idScanName,
                    vip: input.guestKyc?.vip ?? g.vip,
                    roomPreference: input.guestKyc?.roomPreference ?? g.roomPreference,
                  }
                : g,
            );
          }
        } else if (input.createGuestIfNew !== false && input.guestName.trim()) {
          const newGuestId = generateNextId(
            "GST-",
            guests.map((g) => g.id),
            101,
          );
          guestId = newGuestId;
          guests = [
            {
              id: newGuestId,
              fullName: input.guestName.trim(),
              phone: input.phone.trim(),
              email: input.email.trim(),
              nationality: input.nationality || "Nepal",
              idType:
                input.guestKyc?.idType ??
                (input.nationality === "Nepal" ? "Citizenship" : "Passport"),
              idNumber: input.guestKyc?.idNumber ?? "Pending KYC",
              visaNumber: "",
              visaExpiry: "",
              idScanAttached: input.guestKyc?.idScanAttached ?? false,
              idScanName: input.guestKyc?.idScanName ?? "",
              addressNationality: input.nationality || "Nepal",
              stayCount: input.bookingStatus === "Checked-Out" ? 1 : 0,
              vip: input.guestKyc?.vip ?? false,
              blacklisted: false,
              blacklistReason: "",
              dietaryPreference: "Standard",
              roomPreference: input.guestKyc?.roomPreference ?? "",
              loyaltyPoints: 0,
              fnmisStatus: input.nationality === "Nepal" ? "Not Required" : "Pending",
              notes: input.specialRequests,
            },
            ...guests,
          ];
        }
      }

      const bookingId =
        existing?.id ??
        generateNextId(
          "BK-",
          prev.bookings.map((b) => b.id),
          1035,
        );
      savedBookingId = bookingId;

      const { createGuestIfNew: _omitCreate, guestKyc: _omitKyc, ...bookingFields } = input;
      void _omitCreate;
      void _omitKyc;

      const nextBooking: Booking = {
        ...bookingFields,
        id: bookingId,
        guestId,
        guestName: input.guestName.trim(),
        phone: input.phone.trim(),
        email: input.email.trim(),
        roomType: room?.category ?? input.roomType,
        baseRateNpr,
        nights,
        totalAmountNpr,
        specialRequests: input.specialRequests.trim(),
      };

      const bookings = existing
        ? prev.bookings.map((b) => (b.id === existing.id ? nextBooking : b))
        : [nextBooking, ...prev.bookings];

      let rooms = prev.rooms;
      let housekeeping = prev.housekeeping;

      if (existing && existing.roomNumber !== nextBooking.roomNumber) {
        const oldStillOccupied = bookings.some(
          (b) => b.roomNumber === existing.roomNumber && b.bookingStatus === "Checked-In",
        );
        if (!oldStillOccupied) {
          rooms = rooms.map((r) =>
            r.roomNumber === existing.roomNumber && r.status === "Occupied"
              ? { ...r, status: "Vacant Clean" as const }
              : r,
          );
        }
      }

      if (nextBooking.bookingStatus === "Checked-In") {
        rooms = rooms.map((r) =>
          r.roomNumber === nextBooking.roomNumber ? { ...r, status: "Occupied" as const } : r,
        );
      } else if (
        existing?.bookingStatus === "Checked-In" &&
        nextBooking.bookingStatus === "Checked-Out"
      ) {
        const stillOccupied = bookings.some(
          (b) => b.roomNumber === nextBooking.roomNumber && b.bookingStatus === "Checked-In",
        );
        if (!stillOccupied) {
          rooms = rooms.map((r) =>
            r.roomNumber === nextBooking.roomNumber ? { ...r, status: "Vacant Dirty" as const } : r,
          );
          housekeeping = upsertHousekeepingForRoom(
            housekeeping,
            nextBooking.roomNumber,
            "Dirty",
            `Checkout turnover after ${nextBooking.guestName}.`,
            "Normal",
            prev.staff,
          );
        }
      } else if (
        existing?.bookingStatus === "Checked-In" &&
        (nextBooking.bookingStatus === "Cancelled" || nextBooking.bookingStatus === "Confirmed")
      ) {
        const stillOccupied = bookings.some(
          (b) => b.roomNumber === nextBooking.roomNumber && b.bookingStatus === "Checked-In",
        );
        if (!stillOccupied) {
          rooms = rooms.map((r) =>
            r.roomNumber === nextBooking.roomNumber && r.status === "Occupied"
              ? { ...r, status: "Vacant Clean" as const }
              : r,
          );
        }
      }

      const hasInvoice = prev.invoices.some((inv) => inv.bookingRef === nextBooking.id);
      const shouldEnsureInvoice =
        hasInvoice ||
        nextBooking.bookingStatus === "Checked-In" ||
        nextBooking.paymentStatus !== "Unpaid";
      const invoices = shouldEnsureInvoice
        ? ensureInvoiceForBooking({ ...prev, bookings }, nextBooking)
        : prev.invoices;

      const isRateOverride = Boolean(nextBooking.rateOverrideNpr);
      const actionName = isRateOverride
        ? "RATE_OVERRIDE"
        : existing
          ? "UPDATE_BOOKING"
          : "CREATE_BOOKING";
      const detail = isRateOverride
        ? `${nextBooking.id} manual rate override Rs. ${nextBooking.rateOverrideNpr} (${nextBooking.discountPct}% disc)`
        : `${nextBooking.id} · ${nextBooking.guestName} · Rm ${nextBooking.roomNumber} (${nextBooking.nights}n)`;

      return withAudit(
        { ...prev, bookings, rooms, guests, housekeeping, invoices },
        actionName,
        "Bookings",
        detail,
        nextBooking.overrideReason,
      );
    });
    return savedBookingId;
  },

  deleteBooking(bookingId: string): void {
    updateState((prev) => {
      const target = prev.bookings.find((b) => b.id === bookingId);
      if (!target) return prev;
      const bookings = prev.bookings.filter((b) => b.id !== bookingId);
      const stillOccupied = bookings.some(
        (b) => b.roomNumber === target.roomNumber && b.bookingStatus === "Checked-In",
      );
      const rooms = prev.rooms.map((r) =>
        r.roomNumber === target.roomNumber && r.status === "Occupied" && !stillOccupied
          ? { ...r, status: "Vacant Clean" as const }
          : r,
      );
      return withAudit(
        { ...prev, bookings, rooms },
        "DELETE_BOOKING",
        "Bookings",
        `Deleted reservation ${target.id} (${target.guestName})`,
      );
    });
  },

  upsertRoom(input: RoomInput): void {
    updateState((prev) => {
      const existing = input.id ? prev.rooms.find((r) => r.id === input.id) : undefined;
      const nextRoom: Room = {
        ...input,
        id:
          existing?.id ??
          generateNextId(
            "RM-",
            prev.rooms.map((r) => r.id),
            101,
          ),
        roomNumber: input.roomNumber.trim(),
        bedType: input.bedType.trim(),
      };
      const rooms = sortRoomsByNumber(
        existing
          ? prev.rooms.map((r) => (r.id === existing.id ? nextRoom : r))
          : [...prev.rooms, nextRoom],
      );
      const housekeeping = upsertHousekeepingForRoom(
        prev.housekeeping,
        nextRoom.roomNumber,
        conditionFromRoomStatus(nextRoom.status),
        `Room status updated to ${nextRoom.status}.`,
        nextRoom.status === "Out of Order" ? "Urgent" : "Normal",
        prev.staff,
      );
      return withAudit(
        { ...prev, rooms, housekeeping },
        existing ? "UPDATE_ROOM" : "CREATE_ROOM",
        "Rooms",
        `Room ${nextRoom.roomNumber} (${nextRoom.category}) rate Rs. ${nextRoom.nightlyRateNpr}, status ${nextRoom.status}`,
      );
    });
  },

  setRoomStatus(roomNumber: string, status: RoomStatus): void {
    updateState((prev) => {
      const rooms = prev.rooms.map((r) => (r.roomNumber === roomNumber ? { ...r, status } : r));
      const housekeeping = upsertHousekeepingForRoom(
        prev.housekeeping,
        roomNumber,
        conditionFromRoomStatus(status),
        `Room set to ${status}.`,
        status === "Out of Order" ? "Urgent" : "Normal",
        prev.staff,
      );
      return withAudit(
        { ...prev, rooms, housekeeping },
        "ROOM_STATUS",
        "Rooms",
        `Room ${roomNumber} set to ${status}`,
      );
    });
  },

  deleteRoom(roomId: string): void {
    updateState((prev) => {
      const target = prev.rooms.find((r) => r.id === roomId);
      if (!target) return prev;
      return withAudit(
        {
          ...prev,
          rooms: prev.rooms.filter((r) => r.id !== roomId),
          housekeeping: prev.housekeeping.filter((t) => t.roomNumber !== target.roomNumber),
        },
        "DELETE_ROOM",
        "Rooms",
        `Removed Room ${target.roomNumber} from inventory`,
      );
    });
  },

  updateOtaChannel(
    channelId: string,
    patch: Partial<Pick<HotelState["otaChannels"][number], "connected" | "minStay" | "stopSell" | "commissionPct">>,
  ): void {
    updateState((prev) => ({
      ...prev,
      otaChannels: prev.otaChannels.map((c) =>
        c.id === channelId ? { ...c, ...patch, lastSynced: formatNowLabel() } : c,
      ),
    }));
  },

  syncAllOtaChannels(): void {
    updateState((prev) => {
      const now = formatNowLabel();
      return withAudit(
        {
          ...prev,
          otaChannels: prev.otaChannels.map((c) => ({ ...c, lastSynced: now })),
        },
        "OTA_SYNC",
        "Channel Manager",
        "Synced live room availability, rates, and Out-of-Order blocks across all 6 OTAs",
      );
    });
  },

  upsertRatePlan(plan: Omit<RatePlan, "id"> & { id?: string }): void {
    updateState((prev) => {
      const existing = plan.id ? prev.ratePlans.find((r) => r.id === plan.id) : undefined;
      const next: RatePlan = {
        ...plan,
        id:
          existing?.id ??
          generateNextId(
            "RP-",
            prev.ratePlans.map((r) => r.id),
            1,
          ),
      };
      const ratePlans = existing
        ? prev.ratePlans.map((r) => (r.id === existing.id ? next : r))
        : [...prev.ratePlans, next];
      return withAudit(
        { ...prev, ratePlans },
        "UPDATE_RATE_PLAN",
        "Rate Plans",
        `${next.name} (${next.tier}, ${next.adjustmentPct >= 0 ? "+" : ""}${next.adjustmentPct}%)`,
      );
    });
  },

  upsertGuest(input: GuestInput): void {
    updateState((prev) => {
      const existing = input.id ? prev.guests.find((g) => g.id === input.id) : undefined;
      const nextGuest: Guest = {
        ...input,
        id:
          existing?.id ??
          generateNextId(
            "GST-",
            prev.guests.map((g) => g.id),
            101,
          ),
        fullName: input.fullName.trim(),
        phone: input.phone.trim(),
        email: input.email.trim(),
      };
      const guests = existing
        ? prev.guests.map((g) => (g.id === existing.id ? nextGuest : g))
        : [nextGuest, ...prev.guests];
      return withAudit(
        { ...prev, guests },
        existing ? "UPDATE_GUEST" : "CREATE_GUEST",
        "Guests & CRM",
        `${nextGuest.fullName} (${nextGuest.nationality} · ${nextGuest.idType})`,
      );
    });
  },

  deleteGuest(guestId: string): void {
    updateState((prev) => {
      const target = prev.guests.find((g) => g.id === guestId);
      if (!target) return prev;
      return withAudit(
        {
          ...prev,
          guests: prev.guests.filter((g) => g.id !== guestId),
        },
        "DELETE_GUEST",
        "Guests & CRM",
        `Deleted guest profile ${target.fullName}`,
      );
    });
  },

  markGuestFnmisSynced(guestId: string): void {
    updateState((prev) => {
      const target = prev.guests.find((g) => g.id === guestId);
      if (!target) return prev;
      const guests = prev.guests.map((g) =>
        g.id === guestId ? { ...g, fnmisStatus: "Synced" as const } : g,
      );
      const bookings = prev.bookings.map((b) =>
        b.guestId === guestId || b.guestName.toLowerCase() === target.fullName.toLowerCase()
          ? { ...b, fnmisSynced: true }
          : b,
      );
      return withAudit(
        { ...prev, guests, bookings },
        "FNMIS_SYNC",
        "Nepal Compliance",
        `Synced FNMIS Immigration record for ${target.fullName} (${target.idNumber})`,
      );
    });
  },

  sendGuestMessage(input: Omit<GuestMessageLog, "id" | "sentAt">): void {
    updateState((prev) => {
      const msg: GuestMessageLog = {
        ...input,
        id: generateNextId(
          "MSG-",
          prev.guestMessages.map((m) => m.id),
          101,
        ),
        sentAt: formatNowLabel(),
      };
      return withAudit(
        { ...prev, guestMessages: [msg, ...prev.guestMessages] },
        "GUEST_MESSAGE",
        "Guest CRM",
        `Sent ${msg.channel} (${msg.trigger}) to ${msg.guestName}`,
      );
    });
  },

  // Menu Builder & F&B POS, KOT/BOT, KDS & Banquets
  upsertMenuItem(input: {
    id?: string;
    name: string;
    priceNpr: number;
    category?: MenuItem["category"];
    happyHourPriceNpr?: number;
    isImportedLiquor?: boolean;
  }): MenuItem {
    let saved!: MenuItem;
    updateState((prev) => {
      const existing = input.id
        ? prev.menuItems.find((m) => m.id === input.id)
        : undefined;
      const id =
        existing?.id ??
        generateNextId(
          "MENU-",
          prev.menuItems.map((m) => m.id),
          1,
        );
      const cleanName = input.name.trim();
      const priceNpr = roundMoney(Math.max(1, input.priceNpr));
      saved = {
        id,
        name: cleanName,
        category: input.category ?? existing?.category ?? "Food",
        priceNpr,
        happyHourPriceNpr: roundMoney(
          input.happyHourPriceNpr ?? existing?.happyHourPriceNpr ?? priceNpr,
        ),
        isImportedLiquor: input.isImportedLiquor ?? existing?.isImportedLiquor ?? false,
        linkedStoreItemId: existing?.linkedStoreItemId,
        recipeQty: existing?.recipeQty,
      };
      const menuItems = existing
        ? prev.menuItems.map((m) => (m.id === existing.id ? saved : m))
        : [saved, ...prev.menuItems];
      return withAudit(
        { ...prev, menuItems },
        existing ? "UPDATE_MENU_ITEM" : "CREATE_MENU_ITEM",
        "Menu Builder",
        `${saved.name} (Rs. ${saved.priceNpr})`,
      );
    });
    return saved;
  },

  deleteMenuItem(itemId: string): void {
    updateState((prev) => {
      const target = prev.menuItems.find((m) => m.id === itemId);
      if (!target) return prev;
      return withAudit(
        { ...prev, menuItems: prev.menuItems.filter((m) => m.id !== itemId) },
        "DELETE_MENU_ITEM",
        "Menu Builder",
        `Removed ${target.name}`,
      );
    });
  },

  createPosTicket(input: {
    kind: "KOT" | "BOT";
    tableId: string;
    tableLabel: string;
    source: "POS Waiter" | "In-Room QR";
    roomNumber?: string;
    guestName?: string;
    items: KitchenTicketItem[];
    discountAmtNpr?: number;
  }): void {
    updateState((prev) => {
      const prefix = input.kind === "KOT" ? "KOT-" : "BOT-";
      const ticketNumber = generateNextId(
        prefix,
        prev.kitchenTickets.map((k) => k.ticketNumber),
        501,
      );
      const actor =
        prev.staff.find((s) => s.role === prev.settings.activeRole)?.name ??
        prev.settings.activeRole;

      const ticket: KitchenTicket = {
        id: ticketNumber,
        ticketNumber,
        kind: input.kind,
        tableId: input.tableId,
        tableLabel: input.tableLabel,
        source: input.source,
        roomNumber: input.roomNumber,
        guestName: input.guestName,
        items: input.items,
        status: "Pending",
        discountAmtNpr: Math.max(0, input.discountAmtNpr ?? 0),
        createdAt: formatNowLabel(),
        createdBy: input.source === "In-Room QR" ? "In-Room QR" : actor,
      };

      // Recipe-to-Stock & Bar Pour theoretical deduction
      const storeItems = prev.storeItems.map((si) => {
        let deduct = 0;
        for (const item of input.items) {
          const menu = prev.menuItems.find((m) => m.id === item.menuItemId);
          if (menu?.linkedStoreItemId === si.id && menu.recipeQty) {
            deduct += menu.recipeQty * item.qty;
          }
        }
        if (deduct === 0) return si;
        return {
          ...si,
          theoreticalStock: roundMoney(Math.max(0, si.theoreticalStock - deduct)),
          currentStock: roundMoney(Math.max(0, si.currentStock - deduct)),
        };
      });

      const existingTable = prev.posTables.find((t) => t.id === input.tableId);
      const posTables: PosTable[] = existingTable
        ? prev.posTables.map((t) =>
            t.id === input.tableId
              ? {
                  ...t,
                  status: "Occupied",
                  mergedWith: undefined,
                  guestName: input.guestName ?? t.guestName,
                  roomNumber: input.roomNumber ?? t.roomNumber,
                }
              : t,
          )
        : [
            ...prev.posTables,
            {
              id: input.tableId,
              label: input.tableLabel,
              zone: "Main Dining",
              seats: 4,
              status: "Occupied",
              guestName: input.guestName,
              roomNumber: input.roomNumber,
            },
          ];

      return withAudit(
        {
          ...prev,
          kitchenTickets: [ticket, ...prev.kitchenTickets],
          storeItems,
          posTables,
        },
        `CREATE_${input.kind}`,
        "F&B POS",
        `Fired ${ticketNumber} for ${input.tableLabel} (${input.items.length} items)`,
      );
    });
  },

  advanceTicketStatus(
    ticketId: string,
    status: "Preparing" | "Ready" | "Served",
  ): void {
    updateState((prev) => ({
      ...prev,
      kitchenTickets: prev.kitchenTickets.map((k) =>
        k.id === ticketId ? { ...k, status } : k,
      ),
    }));
  },

  postTicketToRoom(ticketId: string, roomNumber: string): void {
    updateState((prev) => {
      const ticket = prev.kitchenTickets.find((k) => k.id === ticketId);
      const checkedInBooking = prev.bookings.find(
        (b) => b.roomNumber === roomNumber && b.bookingStatus === "Checked-In",
      );
      if (!ticket || !checkedInBooking) return prev;

      const gross = ticket.items.reduce((s, i) => s + i.qty * i.unitPriceNpr, 0);
      const netAmount = Math.max(0, gross - ticket.discountAmtNpr);
      const desc = `${ticket.ticketNumber} · ${ticket.items.map((i) => `${i.qty}x ${i.name}`).join(", ")}`;

      let invoices = ensureInvoiceForBooking(prev, checkedInBooking);
      invoices = invoices.map((inv) => {
        if (inv.bookingRef !== checkedInBooking.id || inv.finalized) return inv;
        const ecId = generateNextId(
          "EC-",
          inv.extraCharges.map((e) => e.id),
          1,
        );
        const updated = {
          ...inv,
          extraCharges: [
            ...inv.extraCharges,
            {
              id: ecId,
              category: "Restaurant/Bar" as ExtraChargeCategory,
              description: desc,
              amountNpr: netAmount,
            },
          ],
        };
        const totals = calculateInvoiceTotals(
          updated,
          prev.settings.vatRate,
          prev.settings.luxuryTaxRate,
          prev.settings.luxuryTaxEnabled,
        );
        return { ...updated, status: totals.derivedStatus };
      });

      const kitchenTickets = prev.kitchenTickets.map((k) =>
        k.id === ticketId
          ? {
              ...k,
              status: "Posted to Room" as const,
              roomNumber,
              guestName: checkedInBooking.guestName,
            }
          : k,
      );

      const hasRemainingOpen = kitchenTickets.some(
        (k) =>
          k.tableId === ticket.tableId &&
          k.status !== "Settled" &&
          k.status !== "Posted to Room" &&
          k.status !== "Voided",
      );

      const posTables = prev.posTables.map((t) =>
        t.id === ticket.tableId && !hasRemainingOpen
          ? {
              ...t,
              status: (ticket.tableId === "TBL-8" ? "Free" : "Needs Cleaning") as PosTable["status"],
              mergedWith: undefined,
              guestName: undefined,
              roomNumber: undefined,
              seatedCount: undefined,
            }
          : t,
      );

      return withAudit(
        { ...prev, kitchenTickets, invoices, posTables },
        "POST_TO_ROOM",
        "F&B POS",
        `Posted ${ticket.ticketNumber} (Rs. ${netAmount}) to Room ${roomNumber} (${checkedInBooking.guestName})`,
      );
    });
  },

  settlePosTicket(ticketId: string, paymentMethod: PaymentMethod): void {
    updateState((prev) => {
      const ticket = prev.kitchenTickets.find((k) => k.id === ticketId);
      if (!ticket) return prev;
      const gross = ticket.items.reduce((s, i) => s + i.qty * i.unitPriceNpr, 0);
      const net = Math.max(0, gross - ticket.discountAmtNpr);
      const kitchenTickets = prev.kitchenTickets.map((k) =>
        k.id === ticketId ? { ...k, status: "Settled" as const, paymentMethod } : k,
      );
      const hasRemainingOpen = kitchenTickets.some(
        (k) =>
          k.tableId === ticket.tableId &&
          k.status !== "Settled" &&
          k.status !== "Posted to Room" &&
          k.status !== "Voided",
      );

      const posTables = prev.posTables.map((t) =>
        t.id === ticket.tableId && !hasRemainingOpen
          ? {
              ...t,
              status: (ticket.tableId === "TBL-8" ? "Free" : "Needs Cleaning") as PosTable["status"],
              mergedWith: undefined,
              guestName: undefined,
              roomNumber: undefined,
              seatedCount: undefined,
            }
          : t,
      );
      const cashierShifts = prev.cashierShifts.map((sh) => {
        if (sh.closed) return sh;
        if (paymentMethod === "Cash") {
          return {
            ...sh,
            cashSalesNpr: sh.cashSalesNpr + net,
            actualCashCountedNpr: sh.actualCashCountedNpr + net,
          };
        }
        if (paymentMethod === "Card") {
          return { ...sh, cardSalesNpr: sh.cardSalesNpr + net };
        }
        return { ...sh, digitalSalesNpr: sh.digitalSalesNpr + net };
      });
      return withAudit(
        { ...prev, kitchenTickets, posTables, cashierShifts },
        "SETTLE_POS",
        "F&B POS",
        `Settled ${ticket.ticketNumber} via ${paymentMethod} (Rs. ${net})`,
      );
    });
  },

  voidPosTicket(ticketId: string, reason: string): void {
    updateState((prev) => {
      const ticket = prev.kitchenTickets.find((k) => k.id === ticketId);
      if (!ticket || !reason.trim()) return prev;
      const kitchenTickets = prev.kitchenTickets.map((k) =>
        k.id === ticketId ? { ...k, status: "Voided" as const, voidReason: reason.trim() } : k,
      );
      const hasRemainingOpen = kitchenTickets.some(
        (k) =>
          k.tableId === ticket.tableId &&
          k.status !== "Settled" &&
          k.status !== "Posted to Room" &&
          k.status !== "Voided",
      );
      const posTables = prev.posTables.map((t) =>
        t.id === ticket.tableId && !hasRemainingOpen
          ? {
              ...t,
              status: "Free" as const,
              mergedWith: undefined,
              guestName: undefined,
              roomNumber: undefined,
              seatedCount: undefined,
            }
          : t,
      );
      return withAudit(
        { ...prev, kitchenTickets, posTables },
        `VOID_${ticket.kind}`,
        "F&B POS",
        `Voided ${ticket.ticketNumber} (${ticket.tableLabel})`,
        reason.trim(),
      );
    });
  },

  setPosTableStatus(
    tableId: string,
    status: "Free" | "Occupied" | "Needs Cleaning",
    meta?: {
      label?: string;
      seats?: number;
      guestName?: string;
      roomNumber?: string;
      seatedCount?: number;
    },
  ): void {
    updateState((prev) => {
      const existing = prev.posTables.find((t) => t.id === tableId);
      const clearGuest = status !== "Occupied";
      const nextTable: PosTable = existing
        ? {
            ...existing,
            status,
            mergedWith: status === "Free" || status === "Needs Cleaning" ? undefined : existing.mergedWith,
            guestName: clearGuest ? undefined : meta?.guestName ?? existing.guestName,
            roomNumber: clearGuest ? undefined : meta?.roomNumber ?? existing.roomNumber,
            seatedCount: clearGuest ? undefined : meta?.seatedCount ?? existing.seatedCount,
          }
        : {
            id: tableId,
            label: meta?.label ?? `Table ${tableId}`,
            zone: "Main Dining",
            seats: meta?.seats ?? 4,
            status,
            guestName: clearGuest ? undefined : meta?.guestName,
            roomNumber: clearGuest ? undefined : meta?.roomNumber,
            seatedCount: clearGuest ? undefined : meta?.seatedCount,
          };

      const posTables = existing
        ? prev.posTables.map((t) => (t.id === tableId ? nextTable : t))
        : [...prev.posTables, nextTable];

      const actionLabel =
        status === "Needs Cleaning"
          ? `Marked ${nextTable.label} as Needs Cleaning`
          : status === "Free"
            ? `Cleaned and freed ${nextTable.label}`
            : `Seated ${nextTable.guestName || "guest"} at ${nextTable.label}`;

      return withAudit({ ...prev, posTables }, "TABLE_STATUS", "F&B POS", actionLabel);
    });
  },

  mergeOrTransferTable(sourceTableId: string, targetTableId: string, mode: "merge" | "transfer"): void {
    updateState((prev) => {
      const targetTable = prev.posTables.find((t) => t.id === targetTableId) ?? {
        id: targetTableId,
        label: `Table ${targetTableId}`,
        zone: "Main Dining" as const,
        seats: 4,
        status: "Free" as const,
      };
      if (sourceTableId === targetTableId) return prev;
      const kitchenTickets = prev.kitchenTickets.map((k) =>
        k.tableId === sourceTableId &&
        k.status !== "Settled" &&
        k.status !== "Posted to Room" &&
        k.status !== "Voided"
          ? { ...k, tableId: targetTable.id, tableLabel: targetTable.label }
          : k,
      );
      const hasTarget = prev.posTables.some((t) => t.id === targetTableId);
      const baseTables = hasTarget ? prev.posTables : [...prev.posTables, targetTable];
      const posTables = baseTables.map((t) => {
        if (t.id === sourceTableId) {
          return mode === "merge"
            ? { ...t, status: "Merged" as const, mergedWith: targetTable.label }
            : { ...t, status: "Free" as const, mergedWith: undefined, guestName: undefined, roomNumber: undefined, seatedCount: undefined };
        }
        if (t.id === targetTableId) {
          return { ...t, status: "Occupied" as const };
        }
        return t;
      });
      return withAudit(
        { ...prev, kitchenTickets, posTables },
        mode === "merge" ? "TABLE_MERGE" : "TABLE_TRANSFER",
        "F&B POS",
        `${mode === "merge" ? "Merged" : "Transferred"} ${sourceTableId} → ${targetTable.label}`,
      );
    });
  },

  upsertBanquetEvent(input: Omit<BanquetEvent, "id" | "beoNumber"> & { id?: string; beoNumber?: string }): void {
    updateState((prev) => {
      const existing = input.id ? prev.banquetEvents.find((e) => e.id === input.id) : undefined;
      const id =
        existing?.id ??
        generateNextId(
          "EVT-",
          prev.banquetEvents.map((e) => e.id),
          101,
        );
      const beoNumber =
        existing?.beoNumber ??
        input.beoNumber ??
        generateNextId(
          "BEO-",
          prev.banquetEvents.map((e) => e.beoNumber),
          8301,
        );
      const next: BanquetEvent = { ...input, id, beoNumber };
      const banquetEvents = existing
        ? prev.banquetEvents.map((e) => (e.id === existing.id ? next : e))
        : [next, ...prev.banquetEvents];
      return withAudit(
        { ...prev, banquetEvents },
        existing ? "UPDATE_BEO" : "CREATE_BEO",
        "Banquets",
        `${next.beoNumber} · ${next.eventName} (${next.hallName} on ${next.eventDate})`,
      );
    });
  },

  // Housekeeping, Lost & Found, Engineering, Stores
  upsertHousekeepingTask(input: HousekeepingInput): void {
    updateState((prev) => {
      const existing = input.id ? prev.housekeeping.find((t) => t.id === input.id) : undefined;
      const nextTask: HousekeepingTask = {
        ...input,
        id:
          existing?.id ??
          generateNextId(
            "HK-",
            prev.housekeeping.map((t) => t.id),
            101,
          ),
        lastUpdated: formatNowLabel(),
      };
      const housekeeping = existing
        ? prev.housekeeping.map((t) => (t.id === existing.id ? nextTask : t))
        : [nextTask, ...prev.housekeeping];
      const isOccupied = prev.bookings.some(
        (b) => b.roomNumber === nextTask.roomNumber && b.bookingStatus === "Checked-In",
      );
      const nextRoomStatus = roomStatusFromCondition(nextTask.condition, isOccupied);
      const rooms = prev.rooms.map((r) =>
        r.roomNumber === nextTask.roomNumber ? { ...r, status: nextRoomStatus } : r,
      );
      return withAudit(
        { ...prev, housekeeping, rooms },
        "HOUSEKEEPING_UPDATE",
        "Housekeeping",
        `Room ${nextTask.roomNumber} condition -> ${nextTask.condition}`,
      );
    });
  },

  setHousekeepingCondition(taskId: string, condition: HousekeepingCondition): void {
    updateState((prev) => {
      const target = prev.housekeeping.find((t) => t.id === taskId);
      if (!target) return prev;
      const housekeeping = prev.housekeeping.map((t) =>
        t.id === taskId
          ? {
              ...t,
              condition,
              linenStatus: condition === "Clean" || condition === "Inspected" ? "Fresh" : t.linenStatus,
              lastUpdated: formatNowLabel(),
            }
          : t,
      );
      const isOccupied = prev.bookings.some(
        (b) => b.roomNumber === target.roomNumber && b.bookingStatus === "Checked-In",
      );
      const nextRoomStatus = roomStatusFromCondition(condition, isOccupied);
      const rooms = prev.rooms.map((r) =>
        r.roomNumber === target.roomNumber ? { ...r, status: nextRoomStatus } : r,
      );
      return withAudit(
        { ...prev, housekeeping, rooms },
        "HOUSEKEEPING_STATUS",
        "Housekeeping",
        `Room ${target.roomNumber} marked ${condition} (Room status: ${nextRoomStatus})`,
      );
    });
  },

  updateHousekeepingChecklist(
    taskId: string,
    checklist: HousekeepingTask["checklist"],
  ): void {
    updateState((prev) => ({
      ...prev,
      housekeeping: prev.housekeeping.map((t) =>
        t.id === taskId ? { ...t, checklist, lastUpdated: formatNowLabel() } : t,
      ),
    }));
  },

  postMinibarToRoom(taskId: string, amountNpr: number, description: string): void {
    updateState((prev) => {
      const task = prev.housekeeping.find((t) => t.id === taskId);
      const booking = task
        ? prev.bookings.find(
            (b) => b.roomNumber === task.roomNumber && b.bookingStatus === "Checked-In",
          )
        : undefined;
      if (!task || !booking || amountNpr <= 0) return prev;

      let invoices = ensureInvoiceForBooking(prev, booking);
      invoices = invoices.map((inv) => {
        if (inv.bookingRef !== booking.id || inv.finalized) return inv;
        const ecId = generateNextId(
          "EC-",
          inv.extraCharges.map((e) => e.id),
          1,
        );
        const updated = {
          ...inv,
          extraCharges: [
            ...inv.extraCharges,
            {
              id: ecId,
              category: "Minibar" as ExtraChargeCategory,
              description,
              amountNpr,
            },
          ],
        };
        const totals = calculateInvoiceTotals(
          updated,
          prev.settings.vatRate,
          prev.settings.luxuryTaxRate,
          prev.settings.luxuryTaxEnabled,
        );
        return { ...updated, status: totals.derivedStatus };
      });

      const housekeeping = prev.housekeeping.map((t) =>
        t.id === taskId ? { ...t, minibarPosted: true, lastUpdated: formatNowLabel() } : t,
      );

      return withAudit(
        { ...prev, invoices, housekeeping },
        "MINIBAR_POST",
        "Housekeeping",
        `Posted minibar Rs. ${amountNpr} (${description}) to Room ${task.roomNumber}`,
      );
    });
  },

  deleteHousekeepingTask(taskId: string): void {
    updateState((prev) => ({
      ...prev,
      housekeeping: prev.housekeeping.filter((t) => t.id !== taskId),
    }));
  },

  upsertLostFound(input: Omit<LostFoundItem, "id"> & { id?: string }): void {
    updateState((prev) => {
      const existing = input.id ? prev.lostFound.find((l) => l.id === input.id) : undefined;
      const next: LostFoundItem = {
        ...input,
        id:
          existing?.id ??
          generateNextId(
            "LF-",
            prev.lostFound.map((l) => l.id),
            101,
          ),
      };
      const lostFound = existing
        ? prev.lostFound.map((l) => (l.id === existing.id ? next : l))
        : [next, ...prev.lostFound];
      return { ...prev, lostFound };
    });
  },

  upsertMaintenanceTicket(input: Omit<MaintenanceTicket, "id" | "createdAt"> & { id?: string }): void {
    updateState((prev) => {
      const existing = input.id
        ? prev.maintenanceTickets.find((m) => m.id === input.id)
        : undefined;
      const next: MaintenanceTicket = {
        ...input,
        id:
          existing?.id ??
          generateNextId(
            "MT-",
            prev.maintenanceTickets.map((m) => m.id),
            201,
          ),
        createdAt: existing?.createdAt ?? formatNowLabel(),
      };
      const maintenanceTickets = existing
        ? prev.maintenanceTickets.map((m) => (m.id === existing.id ? next : m))
        : [next, ...prev.maintenanceTickets];

      let rooms = prev.rooms;
      let otaChannels = prev.otaChannels;
      if (next.roomNumber && next.blocksRoom) {
        if (next.status !== "Resolved") {
          rooms = rooms.map((r) =>
            r.roomNumber === next.roomNumber ? { ...r, status: "Out of Order" as const } : r,
          );
          otaChannels = otaChannels.map((c) => ({ ...c, lastSynced: formatNowLabel() }));
        } else {
          rooms = rooms.map((r) =>
            r.roomNumber === next.roomNumber && r.status === "Out of Order"
              ? { ...r, status: "Vacant Dirty" as const }
              : r,
          );
        }
      }
      return withAudit(
        { ...prev, maintenanceTickets, rooms, otaChannels },
        "MAINTENANCE_TICKET",
        "Engineering",
        `${next.id} · ${next.equipment}${next.roomNumber ? ` (Room ${next.roomNumber})` : ""} — ${next.status}`,
      );
    });
  },

  recordStoreTransaction(input: {
    type: StoreTransaction["type"];
    store: StoreName;
    itemId: string;
    qty: number;
    unitRateNpr: number;
    reason: string;
  }): void {
    updateState((prev) => {
      const item = prev.storeItems.find((s) => s.id === input.itemId);
      if (!item || input.qty <= 0) return prev;
      const rateAlert =
        input.type === "GRN" && input.unitRateNpr > item.lastUnitRateNpr * 1.1;
      const actor =
        prev.staff.find((s) => s.role === prev.settings.activeRole)?.name ??
        prev.settings.activeRole;

      const tx: StoreTransaction = {
        id: generateNextId(
          "TX-",
          prev.storeTransactions.map((t) => t.id),
          101,
        ),
        type: input.type,
        store: input.store,
        itemId: item.id,
        itemName: item.name,
        qty: input.qty,
        unitRateNpr: input.unitRateNpr,
        rateAlert,
        reason: input.reason.trim(),
        date: prev.today,
        recordedBy: actor,
      };

      const storeItems = prev.storeItems.map((si) => {
        if (si.id !== item.id) return si;
        const delta =
          input.type === "GRN" || input.type === "Return"
            ? input.qty
            : input.type === "Issue" || input.type === "Wastage"
              ? -input.qty
              : 0;
        const nextStock = roundMoney(Math.max(0, si.currentStock + delta));
        const nextTheo =
          input.type === "Wastage"
            ? si.theoreticalStock
            : roundMoney(Math.max(0, si.theoreticalStock + delta));
        return {
          ...si,
          currentStock: nextStock,
          theoreticalStock: nextTheo,
          previousUnitRateNpr: input.type === "GRN" ? si.lastUnitRateNpr : si.previousUnitRateNpr,
          lastUnitRateNpr: input.type === "GRN" ? input.unitRateNpr : si.lastUnitRateNpr,
        };
      });

      return withAudit(
        {
          ...prev,
          storeItems,
          storeTransactions: [tx, ...prev.storeTransactions],
        },
        rateAlert ? "GRN_RATE_ALERT" : `STORE_${input.type.toUpperCase()}`,
        "Store Inventory",
        `${input.type} ${input.qty} ${item.unit} of ${item.name} @ Rs. ${input.unitRateNpr}`,
        input.reason.trim(),
      );
    });
  },

  // Billing, IRD CBMS, City Ledger, Forex, Night Audit, Accounting
  upsertInvoice(input: InvoiceInput): void {
    updateState((prev) => {
      const existing = input.id ? prev.invoices.find((i) => i.id === input.id) : undefined;
      if (existing?.finalized) return prev;

      const fyPrefix = `INV-${prev.settings.fiscalYear.slice(0, 4)}-`;
      const nextNum =
        existing?.invoiceNumber ??
        input.invoiceNumber?.trim() ??
        `${fyPrefix}${String(
          Math.max(
            1,
            ...prev.invoices
              .filter((i) => i.invoiceNumber.startsWith(fyPrefix))
              .map((i) => Number.parseInt(i.invoiceNumber.slice(fyPrefix.length), 10) || 0),
          ) + 1,
        ).padStart(3, "0")}`;

      const base: Omit<Invoice, "status"> = {
        ...input,
        id: existing?.id ?? nextNum,
        invoiceNumber: nextNum,
        fiscalYear: existing?.fiscalYear ?? prev.settings.fiscalYear,
        bookingRef: input.bookingRef.trim(),
        guestName: input.guestName.trim(),
        roomNumber: input.roomNumber.trim(),
        issuedDate: input.issuedDate || prev.today,
        notes: input.notes.trim(),
      };

      const totals = calculateInvoiceTotals(
        base,
        prev.settings.vatRate,
        prev.settings.luxuryTaxRate,
        prev.settings.luxuryTaxEnabled,
      );
      const nextInvoice: Invoice = { ...base, status: totals.derivedStatus };

      const invoices = existing
        ? prev.invoices.map((i) => (i.id === existing.id ? nextInvoice : i))
        : [nextInvoice, ...prev.invoices];

      const bookings = prev.bookings.map((b) =>
        b.id === nextInvoice.bookingRef ? { ...b, paymentStatus: nextInvoice.status } : b,
      );

      return withAudit(
        { ...prev, invoices, bookings },
        existing ? "UPDATE_INVOICE" : "CREATE_INVOICE",
        "Billing",
        `Folio ${nextInvoice.invoiceNumber} · ${nextInvoice.guestName} (Total Rs. ${totals.grandTotalNpr})`,
      );
    });
  },

  finalizeAndSyncCbms(invoiceId: string): void {
    updateState((prev) => {
      const target = prev.invoices.find((i) => i.id === invoiceId);
      if (!target) return prev;
      const invoices = prev.invoices.map((i) =>
        i.id === invoiceId ? { ...i, finalized: true, cbmsSynced: true } : i,
      );
      return withAudit(
        { ...prev, invoices },
        "FINALIZE_INVOICE",
        "Billing",
        `Finalized bill ${target.invoiceNumber}`,
      );
    });
  },

  issueCreditNote(invoiceId: string, amountNpr: number, reason: string): void {
    updateState((prev) => {
      const target = prev.invoices.find((i) => i.id === invoiceId);
      if (!target || amountNpr <= 0 || !reason.trim()) return prev;
      const cnNumber = generateNextId(
        "CN-2083-",
        prev.invoices.flatMap((i) => i.creditNotes.map((c) => c.number)),
        1,
      );
      const invoices = prev.invoices.map((inv) => {
        if (inv.id !== invoiceId) return inv;
        const updated = {
          ...inv,
          creditNotes: [
            ...inv.creditNotes,
            {
              id: cnNumber,
              number: cnNumber,
              amountNpr,
              reason: reason.trim(),
              date: prev.today,
            },
          ],
        };
        const totals = calculateInvoiceTotals(
          updated,
          prev.settings.vatRate,
          prev.settings.luxuryTaxRate,
          prev.settings.luxuryTaxEnabled,
        );
        return { ...updated, status: totals.derivedStatus };
      });
      return withAudit(
        { ...prev, invoices },
        "CREDIT_NOTE",
        "Billing & IRD",
        `Issued ${cnNumber} (Rs. ${amountNpr}) against ${target.invoiceNumber}`,
        reason.trim(),
      );
    });
  },

  deleteInvoice(invoiceId: string): void {
    updateState((prev) => {
      const target = prev.invoices.find((i) => i.id === invoiceId);
      if (!target || target.finalized) return prev;
      return withAudit(
        {
          ...prev,
          invoices: prev.invoices.filter((i) => i.id !== invoiceId),
        },
        "DELETE_DRAFT_INVOICE",
        "Billing & IRD",
        `Deleted unfinalized draft folio ${target.invoiceNumber}`,
      );
    });
  },

  settleCityLedgerAccount(accountId: string, paymentNpr: number): void {
    updateState((prev) => {
      const acct = prev.cityLedger.find((c) => c.id === accountId);
      if (!acct || paymentNpr <= 0) return prev;
      const cityLedger = prev.cityLedger.map((c) => {
        if (c.id !== accountId) return c;
        let rem = paymentNpr;
        const aging61PlusNpr = Math.max(0, c.aging61PlusNpr - rem);
        rem = Math.max(0, rem - c.aging61PlusNpr);
        const aging31to60Npr = Math.max(0, c.aging31to60Npr - rem);
        rem = Math.max(0, rem - c.aging31to60Npr);
        const aging0to30Npr = Math.max(0, c.aging0to30Npr - rem);
        return {
          ...c,
          currentBalanceNpr: Math.max(0, c.currentBalanceNpr - paymentNpr),
          aging0to30Npr,
          aging31to60Npr,
          aging61PlusNpr,
        };
      });
      return withAudit(
        { ...prev, cityLedger },
        "CITY_LEDGER_PAYMENT",
        "City Ledger",
        `Recorded Rs. ${paymentNpr} settlement from ${acct.companyName}`,
      );
    });
  },

  recordForexEntry(input: {
    guestName: string;
    passportNumber: string;
    currency: HotelSettings["currency"];
    foreignAmount: number;
  }): void {
    updateState((prev) => {
      const nrbRate = prev.settings.nrbRates[input.currency] || 1;
      const nprEquivalent = roundMoney(input.foreignAmount * nrbRate);
      const receiptNo = generateNextId(
        "NRB-FX-2083-",
        prev.forexLedger.map((f) => f.receiptNo),
        18,
      );
      const entry = {
        id: generateNextId(
          "FX-",
          prev.forexLedger.map((f) => f.id),
          101,
        ),
        date: prev.today,
        guestName: input.guestName.trim(),
        passportNumber: input.passportNumber.trim(),
        currency: input.currency,
        foreignAmount: input.foreignAmount,
        nrbRate,
        nprEquivalent,
        receiptNo,
      };
      return withAudit(
        { ...prev, forexLedger: [entry, ...prev.forexLedger] },
        "NRB_FOREX_ENCASH",
        "Forex Ledger",
        `Encashed ${input.currency} ${input.foreignAmount} @ ${nrbRate} = Rs. ${nprEquivalent} (${receiptNo})`,
      );
    });
  },

  closeCashierShift(shiftId: string, actualCashCountedNpr: number): void {
    updateState((prev) => {
      const target = prev.cashierShifts.find((s) => s.id === shiftId);
      if (!target) return prev;
      const cashierShifts = prev.cashierShifts.map((s) =>
        s.id === shiftId ? { ...s, actualCashCountedNpr, closed: true } : s,
      );
      return withAudit(
        { ...prev, cashierShifts },
        "SHIFT_HANDOVER",
        "Cashier Drawer",
        `Closed ${target.shift} shift (${target.cashierName}), counted cash Rs. ${actualCashCountedNpr}`,
      );
    });
  },

  runNightAudit(): void {
    updateState((prev) => {
      const checkedInCount = prev.bookings.filter(
        (b) => b.bookingStatus === "Checked-In",
      ).length;
      const noShowCandidates = prev.bookings.filter(
        (b) => b.checkInDate < prev.today && b.bookingStatus === "Confirmed",
      ).length;
      const totalRevenueNpr = prev.invoices.reduce((sum, inv) => {
        const t = calculateInvoiceTotals(
          inv,
          prev.settings.vatRate,
          prev.settings.luxuryTaxRate,
          prev.settings.luxuryTaxEnabled,
        );
        return sum + t.grandTotalNpr;
      }, 0);
      const actor =
        prev.staff.find((s) => s.role === prev.settings.activeRole)?.name ??
        prev.settings.activeRole;

      return withAudit(
        {
          ...prev,
          nightAudit: {
            ...prev.nightAudit,
            businessDate: prev.today,
            closedBy: actor,
            closedAt: formatNowLabel(),
            roomsPosted: checkedInCount,
            noShowsFlagged: noShowCandidates,
            totalRevenueNpr: roundMoney(totalRevenueNpr),
            status: "Closed",
          },
        },
        "NIGHT_AUDIT_CLOSE",
        "Night Audit",
        `Closed Night Audit for ${prev.today} (${checkedInCount} rooms posted, ${noShowCandidates} no-shows flagged, Rs. ${roundMoney(totalRevenueNpr)})`,
      );
    });
  },

  addAccountingEntry(input: Omit<AccountingEntry, "id">): void {
    updateState((prev) => {
      const entry: AccountingEntry = {
        ...input,
        id: generateNextId(
          "ACC-",
          prev.accountingEntries.map((a) => a.id),
          101,
        ),
      };
      return withAudit(
        { ...prev, accountingEntries: [entry, ...prev.accountingEntries] },
        "ACCOUNTING_ENTRY",
        "Accounting",
        `${entry.type}: ${entry.description} (Rs. ${entry.amountNpr})`,
      );
    });
  },

  // HR & Payroll
  upsertStaff(input: StaffInput): void {
    updateState((prev) => {
      const existing = input.id ? prev.staff.find((s) => s.id === input.id) : undefined;
      const nextMember: StaffMember = {
        ...input,
        id:
          existing?.id ??
          generateNextId(
            "STF-",
            prev.staff.map((s) => s.id),
            101,
          ),
        name: input.name.trim(),
      };
      const staff = existing
        ? prev.staff.map((s) => (s.id === existing.id ? nextMember : s))
        : [...prev.staff, nextMember];
      return withAudit(
        { ...prev, staff },
        existing ? "UPDATE_STAFF" : "CREATE_STAFF",
        "HR & Payroll",
        `${nextMember.name} (${nextMember.role} · ${nextMember.shift})`,
      );
    });
  },

  toggleStaffActive(staffId: string): void {
    updateState((prev) => ({
      ...prev,
      staff: prev.staff.map((s) => (s.id === staffId ? { ...s, active: !s.active } : s)),
    }));
  },

  toggleBiometricClock(staffId: string): void {
    updateState((prev) => ({
      ...prev,
      staff: prev.staff.map((s) => {
        if (s.id !== staffId) return s;
        const nextStatus =
          s.biometricStatus === "Clocked In" ? "Clocked Out" : "Clocked In";
        return { ...s, biometricStatus: nextStatus };
      }),
    }));
  },

  deleteStaff(staffId: string): void {
    updateState((prev) => ({
      ...prev,
      staff: prev.staff.filter((s) => s.id !== staffId),
    }));
  },

  // Compliance Licenses & Settings
  upsertLicense(input: Omit<ComplianceLicense, "id"> & { id?: string }): void {
    updateState((prev) => {
      const existing = input.id ? prev.licenses.find((l) => l.id === input.id) : undefined;
      const next: ComplianceLicense = {
        ...input,
        id:
          existing?.id ??
          generateNextId(
            "LIC-",
            prev.licenses.map((l) => l.id),
            1,
          ),
      };
      const licenses = existing
        ? prev.licenses.map((l) => (l.id === existing.id ? next : l))
        : [...prev.licenses, next];
      return withAudit(
        { ...prev, licenses },
        "UPDATE_LICENSE",
        "Nepal Compliance",
        `${next.name} (${next.licenseNumber}) expires ${next.expiryDate}`,
      );
    });
  },

  updateSettings(nextSettings: HotelSettings): void {
    updateState((prev) => {
      const cleanSettings: HotelSettings = {
        ...nextSettings,
        hotelName: nextSettings.hotelName.trim() || "Hotel Admin",
        address: nextSettings.address.trim(),
        phone: nextSettings.phone.trim(),
        email: nextSettings.email.trim(),
        vatRate: Math.max(0, Number(nextSettings.vatRate) || 0),
        luxuryTaxRate: Math.max(0, Number(nextSettings.luxuryTaxRate) || 0),
      };

      const invoices = prev.invoices.map((inv) => {
        if (inv.finalized) return inv;
        const totals = calculateInvoiceTotals(
          inv,
          cleanSettings.vatRate,
          cleanSettings.luxuryTaxRate,
          cleanSettings.luxuryTaxEnabled,
        );
        return { ...inv, status: totals.derivedStatus };
      });

      const statusByBooking = new Map(invoices.map((i) => [i.bookingRef, i.status]));
      const bookings = prev.bookings.map((b) => {
        const syncedStatus = statusByBooking.get(b.id);
        return syncedStatus ? { ...b, paymentStatus: syncedStatus } : b;
      });

      return withAudit(
        { ...prev, settings: cleanSettings, invoices, bookings },
        "UPDATE_SETTINGS",
        "Settings",
        `Updated property settings for ${cleanSettings.hotelName}`,
      );
    });
  },

  resetDemoData(): void {
    updateState(() => createSeedState(getLocalTodayISO()));
  },

  placeGuestRoomOrder(input: {
    roomNumber: string;
    guestName: string;
    bookingId: string;
    items: KitchenTicketItem[];
    chargeToRoom: boolean;
    paymentMethod?: PaymentMethod;
    deliverySpot?: string;
    tableId?: string;
    notes?: string;
  }): string {
    let createdTicketNumber = "";
    updateState((prev) => {
      const booking = prev.bookings.find((b) => b.id === input.bookingId);
      const matchedTable = input.tableId
        ? prev.posTables.find((t) => t.id === input.tableId)
        : undefined;
      const hasBar = input.items.some((i) => {
        const menu = prev.menuItems.find((m) => m.id === i.menuItemId);
        return menu?.category === "Bar/Liquor" || menu?.category === "Beverage";
      });
      const kind: "KOT" | "BOT" = hasBar && input.items.length === 1 ? "BOT" : "KOT";
      const prefix = kind === "BOT" ? "BOT-" : "KOT-";
      const ticketNumber = generateNextId(
        prefix,
        prev.kitchenTickets.map((k) => k.ticketNumber),
        501,
      );
      createdTicketNumber = ticketNumber;

      const resolvedTableId = matchedTable?.id ?? "TBL-8";
      const resolvedTableLabel = matchedTable
        ? `${matchedTable.label} · Rm ${input.roomNumber}`
        : input.deliverySpot
          ? `Room ${input.roomNumber} · ${input.deliverySpot}`
          : `Room QR · ${input.roomNumber}`;

      const noteSuffix = input.notes?.trim() ? ` · Note: ${input.notes.trim()}` : "";
      const ticket: KitchenTicket = {
        id: ticketNumber,
        ticketNumber,
        kind,
        tableId: resolvedTableId,
        tableLabel: resolvedTableLabel,
        source: "In-Room QR",
        roomNumber: input.roomNumber,
        guestName: input.guestName,
        items: input.items,
        status: "Pending",
        discountAmtNpr: 0,
        paymentMethod: input.chargeToRoom ? undefined : input.paymentMethod,
        createdAt: formatNowLabel(),
        createdBy:
          (input.chargeToRoom ? "Guest App QR · Posted to Folio" : "Guest App QR · Paid Online") +
          noteSuffix,
      };

      const posTables = matchedTable
        ? prev.posTables.map((t) =>
            t.id === matchedTable.id ? { ...t, status: "Occupied" as const } : t,
          )
        : prev.posTables;

      const storeItems = prev.storeItems.map((si) => {
        let deduct = 0;
        for (const item of input.items) {
          const menu = prev.menuItems.find((m) => m.id === item.menuItemId);
          if (menu?.linkedStoreItemId === si.id && menu.recipeQty) {
            deduct += menu.recipeQty * item.qty;
          }
        }
        if (deduct === 0) return si;
        return {
          ...si,
          theoreticalStock: roundMoney(Math.max(0, si.theoreticalStock - deduct)),
          currentStock: roundMoney(Math.max(0, si.currentStock - deduct)),
        };
      });

      let invoices = prev.invoices;
      if (input.chargeToRoom && booking) {
        const netAmount = input.items.reduce((s, i) => s + i.qty * i.unitPriceNpr, 0);
        const desc = `${ticketNumber} · ${input.items.map((i) => `${i.qty}x ${i.name}`).join(", ")}`;
        invoices = ensureInvoiceForBooking(prev, booking).map((inv) => {
          if (inv.bookingRef !== booking.id || inv.finalized) return inv;
          const ecId = generateNextId(
            "EC-",
            inv.extraCharges.map((e) => e.id),
            1,
          );
          const updated = {
            ...inv,
            extraCharges: [
              ...inv.extraCharges,
              {
                id: ecId,
                category: "Room Service" as ExtraChargeCategory,
                description: desc,
                amountNpr: netAmount,
              },
            ],
          };
          const totals = calculateInvoiceTotals(
            updated,
            prev.settings.vatRate,
            prev.settings.luxuryTaxRate,
            prev.settings.luxuryTaxEnabled,
          );
          return { ...updated, status: totals.derivedStatus };
        });
      }

      return withAudit(
        {
          ...prev,
          kitchenTickets: [ticket, ...prev.kitchenTickets],
          storeItems,
          posTables,
          invoices,
        },
        "GUEST_ROOM_ORDER",
        "Guest Portal -> POS",
        `${ticketNumber} placed by ${resolvedTableLabel} (${input.chargeToRoom ? "Posted to Folio" : `Paid ${input.paymentMethod ?? "Online"}`})`,
      );
    });
    return createdTicketNumber;
  },

  addBookingExtraCharge(
    bookingId: string,
    category: ExtraChargeCategory,
    description: string,
    amountNpr: number,
  ): void {
    updateState((prev) => {
      const booking = prev.bookings.find((b) => b.id === bookingId);
      if (!booking || amountNpr <= 0) return prev;
      const invoices = ensureInvoiceForBooking(prev, booking).map((inv) => {
        if (inv.bookingRef !== booking.id || inv.finalized) return inv;
        const ecId = generateNextId(
          "EC-",
          inv.extraCharges.map((e) => e.id),
          1,
        );
        const updated = {
          ...inv,
          extraCharges: [
            ...inv.extraCharges,
            { id: ecId, category, description, amountNpr },
          ],
        };
        const totals = calculateInvoiceTotals(
          updated,
          prev.settings.vatRate,
          prev.settings.luxuryTaxRate,
          prev.settings.luxuryTaxEnabled,
        );
        return { ...updated, status: totals.derivedStatus };
      });
      return withAudit(
        { ...prev, invoices },
        "GUEST_FOLIO_CHARGE",
        "Guest Portal -> Billing",
        `Added ${category} (${description}) Rs. ${amountNpr} to ${booking.id}`,
      );
    });
  },

  recordGuestPayment(
    bookingId: string,
    amountNpr: number,
    paymentMethod: PaymentMethod,
    voluntaryTipNpr = 0,
  ): void {
    updateState((prev) => {
      const booking = prev.bookings.find((b) => b.id === bookingId);
      if (!booking || (amountNpr <= 0 && voluntaryTipNpr <= 0)) return prev;
      const invoices = ensureInvoiceForBooking(prev, booking).map((inv) => {
        if (inv.bookingRef !== booking.id) return inv;
        const updated = {
          ...inv,
          paidAmountNpr: roundMoney(inv.paidAmountNpr + Math.max(0, amountNpr)),
          voluntaryTipNpr: roundMoney(inv.voluntaryTipNpr + Math.max(0, voluntaryTipNpr)),
          paymentMethod,
        };
        const totals = calculateInvoiceTotals(
          updated,
          prev.settings.vatRate,
          prev.settings.luxuryTaxRate,
          prev.settings.luxuryTaxEnabled,
        );
        return { ...updated, status: totals.derivedStatus };
      });

      const updatedInv = invoices.find((i) => i.bookingRef === bookingId);
      const bookings = prev.bookings.map((b) =>
        b.id === bookingId && updatedInv ? { ...b, paymentStatus: updatedInv.status } : b,
      );

      return withAudit(
        { ...prev, invoices, bookings },
        "GUEST_ONLINE_PAYMENT",
        "Guest Portal -> Billing",
        `${booking.guestName} paid Rs. ${roundMoney(amountNpr)} via ${paymentMethod}${voluntaryTipNpr > 0 ? ` (+Rs. ${voluntaryTipNpr} tip)` : ""}`,
      );
    });
  },

  flagDutyManagerAlert(bookingId: string, rating: number, comment: string): void {
    updateState((prev) => {
      const booking = prev.bookings.find((b) => b.id === bookingId);
      return withAudit(
        prev,
        "URGENT_DUTY_MANAGER_ALERT",
        "Service Recovery",
        `Low In-Stay Pulse (${rating}/5) from ${booking?.guestName ?? "Guest"} in Room ${booking?.roomNumber ?? "N/A"}`,
        comment.trim() || "Immediate manager follow-up requested",
      );
    });
  },

  recordGuestCheckInSubmission(bookingId: string, guestName: string, etaTime: string): void {
    updateState((prev) =>
      withAudit(
        prev,
        "GUEST_ONLINE_CHECKIN",
        "Guest Portal -> Front Office",
        `${guestName} (${bookingId}) submitted online check-in & ID details (ETA ${etaTime || "standard"})`,
      ),
    );
  },

  verifyBookingKyc(bookingId: string): void {
    updateState((prev) => {
      const target = prev.bookings.find((b) => b.id === bookingId);
      if (!target) return prev;
      const bookings = prev.bookings.map((b) =>
        b.id === bookingId ? { ...b, kycVerified: true } : b,
      );
      return withAudit(
        { ...prev, bookings },
        "VERIFY_KYC",
        "Front Office",
        `Verified guest ID & online check-in for ${target.guestName} (${target.id})`,
      );
    });
  },
};

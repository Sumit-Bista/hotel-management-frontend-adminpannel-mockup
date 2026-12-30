"use client";

import { useId, useMemo, useState, type FormEvent } from "react";
import { MenuBuilderSheet } from "./menu-builder-sheet";
import { PhoneIcon, PlusIcon, PrinterIcon } from "@/components/icons";
import {
  RestaurantFloorPlan,
  type AreaKey,
  type DiningTableItem,
} from "@/components/guest/restaurant-floor-plan";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
import {
  compactActionButtonClass,
  compactDangerActionClass,
  compactPrimaryActionClass,
  compactSelectClass,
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
import { StatusBadge, type StatusTone } from "@/components/ui/status-badge";
import {
  ALL_FLOOR_TABLES,
  AREA_OPTIONS,
  AREA_TABLES,
  formatTicketLocation,
  getCanonicalPosTableId,
  getLinkedTableIds,
  type FloorTableSpec,
} from "@/lib/dining-tables";
import { guestActions, useGuestPortalStore } from "@/lib/guest-store";
import { hotelActions, useHotelStore } from "@/lib/hotel-store";
import {
  formatMoneyFromNpr,
  formatShortDate,
  hasRolePermission,
} from "@/lib/hotel-utils";
import type { GuestFacilityBooking } from "@/lib/guest-types";
import type {
  BanquetEvent,
  Booking,
  KitchenTicket,
  KitchenTicketItem,
  MenuItem,
  PaymentMethod,
  PosTable,
} from "@/lib/types";

const POS_TABS = ["pos", "kds", "banquets"] as const;
type PosTab = (typeof POS_TABS)[number];

const SETTLE_METHODS: PaymentMethod[] = [
  "Cash",
  "Card",
  "eSewa",
  "Khalti",
  "Fonepay QR",
  "ConnectIPS",
  "IME Pay",
];

const VOID_REASONS = [
  "Guest changed mind before prep",
  "Wrong table / duplicate punch",
  "Kitchen out of stock",
  "Quality complaint — GM approved",
  "Waiter entry error",
];

function BanquetForm({
  event,
  onClose,
}: {
  event: BanquetEvent | null;
  onClose: () => void;
}) {
  const { banquetHalls, banquetEvents, today, settings } = useHotelStore();
  const baseId = useId();
  const [hallId, setHallId] = useState(event?.hallId ?? banquetHalls[0]?.id ?? "");
  const [eventName, setEventName] = useState(event?.eventName ?? "");
  const [clientName, setClientName] = useState(event?.clientName ?? "");
  const [clientPhone, setClientPhone] = useState(event?.clientPhone ?? "");
  const [eventDate, setEventDate] = useState(event?.eventDate ?? today);
  const [startTime, setStartTime] = useState(event?.startTime ?? "10:00");
  const [endTime, setEndTime] = useState(event?.endTime ?? "17:00");
  const [guestCount, setGuestCount] = useState(String(event?.guestCount ?? 80));
  const [packagePerPlateNpr, setPackagePerPlateNpr] = useState(
    String(event?.packagePerPlateNpr ?? 2400),
  );
  const [avAddonsNpr, setAvAddonsNpr] = useState(String(event?.avAddonsNpr ?? 18000));
  const [decorAddonsNpr, setDecorAddonsNpr] = useState(
    String(event?.decorAddonsNpr ?? 15000),
  );
  const [advancePaidNpr, setAdvancePaidNpr] = useState(
    String(event?.advancePaidNpr ?? 50000),
  );
  const [status, setStatus] = useState<BanquetEvent["status"]>(
    event?.status ?? "Confirmed",
  );
  const [notes, setNotes] = useState(event?.notes ?? "");
  const [error, setError] = useState("");

  const selectedHall = banquetHalls.find((h) => h.id === hallId) ?? banquetHalls[0];
  const hallConflict = banquetEvents.find(
    (e) =>
      e.id !== event?.id &&
      e.hallId === hallId &&
      e.eventDate === eventDate &&
      e.status !== "Cancelled",
  );

  const paxNum = Math.max(1, Number(guestCount) || 0);
  const plateNum = Math.max(0, Number(packagePerPlateNpr) || 0);
  const avNum = Math.max(0, Number(avAddonsNpr) || 0);
  const decorNum = Math.max(0, Number(decorAddonsNpr) || 0);
  const hallRate = selectedHall?.baseRateNpr ?? 0;
  const estimatedTotalNpr = hallRate + paxNum * plateNum + avNum + decorNum;

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!eventName.trim() || !clientName.trim()) {
      setError("Event name and client name are required.");
      return;
    }
    if (hallConflict && status !== "Cancelled") {
      setError(
        `${selectedHall?.name ?? "Selected hall"} is already booked on ${eventDate} by ${hallConflict.eventName}. Pick another hall or date.`,
      );
      return;
    }
    hotelActions.upsertBanquetEvent({
      id: event?.id,
      beoNumber: event?.beoNumber,
      hallId: selectedHall?.id ?? hallId,
      hallName: selectedHall?.name ?? "Main Hall",
      eventName: eventName.trim(),
      clientName: clientName.trim(),
      clientPhone: clientPhone.trim(),
      eventDate,
      startTime,
      endTime,
      guestCount: paxNum,
      packagePerPlateNpr: plateNum,
      avAddonsNpr: avNum,
      decorAddonsNpr: decorNum,
      advancePaidNpr: Math.max(0, Number(advancePaidNpr) || 0),
      status,
      notes: notes.trim(),
    });
    onClose();
  }

  return (
    <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-3.5 sm:grid-cols-12">
      {hallConflict && status !== "Cancelled" ? (
        <div className="rounded border border-[#E6E4DF] border-l-2 border-l-[#D97706] bg-white px-3 py-2 text-[14px] text-[#52525B] sm:col-span-12">
          Double-booking alert: {selectedHall?.name} already holds {hallConflict.beoNumber} (
          {hallConflict.eventName}) on {formatShortDate(eventDate, settings.calendarMode)}.
        </div>
      ) : null}
      {error ? (
        <div className="rounded border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-[14px] font-medium text-[#B91C1C] sm:col-span-12">
          {error}
        </div>
      ) : null}

      <FormField label="Event Hall" htmlFor={`${baseId}-hall`} className="sm:col-span-6">
        <select
          id={`${baseId}-hall`}
          value={hallId}
          onChange={(e) => setHallId(e.target.value)}
          className={controlBaseClass}
        >
          {banquetHalls.map((h) => (
            <option key={h.id} value={h.id}>
              {h.name} (Cap {h.capacity} ·{" "}
              {formatMoneyFromNpr(h.baseRateNpr, settings.currency, settings.nrbRates)})
            </option>
          ))}
        </select>
      </FormField>

      <FormField label="Event Date" htmlFor={`${baseId}-date`} className="sm:col-span-6">
        <input
          id={`${baseId}-date`}
          type="date"
          value={eventDate}
          onChange={(e) => setEventDate(e.target.value)}
          className={controlBaseClass}
          required
        />
      </FormField>

      <FormField label="Event / Function Title" htmlFor={`${baseId}-ev`} className="sm:col-span-6">
        <input
          id={`${baseId}-ev`}
          type="text"
          value={eventName}
          onChange={(e) => setEventName(e.target.value)}
          placeholder="INGO Annual Seminar / Wedding"
          className={controlBaseClass}
          required
        />
      </FormField>

      <FormField label="Client / Organization" htmlFor={`${baseId}-cl`} className="sm:col-span-6">
        <input
          id={`${baseId}-cl`}
          type="text"
          value={clientName}
          onChange={(e) => setClientName(e.target.value)}
          placeholder="Organization or Host Name"
          className={controlBaseClass}
          required
        />
      </FormField>

      <FormField label="Client Phone" htmlFor={`${baseId}-ph`} className="sm:col-span-4">
        <input
          id={`${baseId}-ph`}
          type="text"
          value={clientPhone}
          onChange={(e) => setClientPhone(e.target.value)}
          placeholder="+977-98..."
          className={controlBaseClass}
        />
      </FormField>

      <FormField label="Start Time" htmlFor={`${baseId}-st`} className="sm:col-span-4">
        <input
          id={`${baseId}-st`}
          type="time"
          value={startTime}
          onChange={(e) => setStartTime(e.target.value)}
          className={controlBaseClass}
        />
      </FormField>

      <FormField label="End Time" htmlFor={`${baseId}-et`} className="sm:col-span-4">
        <input
          id={`${baseId}-et`}
          type="time"
          value={endTime}
          onChange={(e) => setEndTime(e.target.value)}
          className={controlBaseClass}
        />
      </FormField>

      <FormField label="Expected Guests" htmlFor={`${baseId}-px`} className="sm:col-span-4">
        <input
          id={`${baseId}-px`}
          type="number"
          min={1}
          value={guestCount}
          onChange={(e) => setGuestCount(e.target.value)}
          className={controlBaseClass}
        />
      </FormField>

      <FormField label="Per-Plate Package (NPR)" htmlFor={`${baseId}-pl`} className="sm:col-span-4">
        <input
          id={`${baseId}-pl`}
          type="number"
          min={0}
          step="50"
          value={packagePerPlateNpr}
          onChange={(e) => setPackagePerPlateNpr(e.target.value)}
          className={controlBaseClass}
        />
      </FormField>

      <FormField label="Sound & Projector Setup (Rs.)" htmlFor={`${baseId}-av`} className="sm:col-span-4">
        <input
          id={`${baseId}-av`}
          type="number"
          min={0}
          step="500"
          value={avAddonsNpr}
          onChange={(e) => setAvAddonsNpr(e.target.value)}
          className={controlBaseClass}
        />
      </FormField>

      <FormField label="Stage & Decor Add-ons (NPR)" htmlFor={`${baseId}-dc`} className="sm:col-span-4">
        <input
          id={`${baseId}-dc`}
          type="number"
          min={0}
          step="500"
          value={decorAddonsNpr}
          onChange={(e) => setDecorAddonsNpr(e.target.value)}
          className={controlBaseClass}
        />
      </FormField>

      <FormField label="Advance Deposit Paid (NPR)" htmlFor={`${baseId}-ad`} className="sm:col-span-4">
        <input
          id={`${baseId}-ad`}
          type="number"
          min={0}
          step="500"
          value={advancePaidNpr}
          onChange={(e) => setAdvancePaidNpr(e.target.value)}
          className={controlBaseClass}
        />
      </FormField>

      <FormField label="BEO Status" htmlFor={`${baseId}-stat`} className="sm:col-span-4">
        <select
          id={`${baseId}-stat`}
          value={status}
          onChange={(e) => setStatus(e.target.value as BanquetEvent["status"])}
          className={controlBaseClass}
        >
          <option value="Tentative">Tentative</option>
          <option value="Confirmed">Confirmed</option>
          <option value="Completed">Completed</option>
          <option value="Cancelled">Cancelled</option>
        </select>
      </FormField>

      <FormField label="Event Setup & Menu Instructions" htmlFor={`${baseId}-nt`} className="sm:col-span-12">
        <textarea
          id={`${baseId}-nt`}
          rows={3}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="U-shape seating, 2 wireless mics, Hi-Tea at 15:30, Buffet menu..."
          className={`${controlBaseClass} min-h-[76px]`}
        />
      </FormField>

      <div className="flex flex-wrap items-center justify-between gap-2 rounded border border-[#E6E4DF] bg-white px-3 py-2 text-[14px] sm:col-span-12">
        <span className="text-[#52525B]">
          Estimated Event Value:{" "}
          <strong className="font-mono text-[#18181B]">
            {formatMoneyFromNpr(estimatedTotalNpr, settings.currency, settings.nrbRates)}
          </strong>
        </span>
        <span className="font-mono font-medium text-[#0F766E]">
          Balance:{" "}
          {formatMoneyFromNpr(
            Math.max(0, estimatedTotalNpr - (Number(advancePaidNpr) || 0)),
            settings.currency,
            settings.nrbRates,
          )}
        </span>
      </div>

      <div className="flex justify-end gap-2 border-t border-[#E6E4DF] pt-3 sm:col-span-12">
        <button type="button" onClick={onClose} className={secondaryButtonClass}>
          Cancel
        </button>
        <button type="submit" className={primaryButtonClass}>
          {event ? "Save Event Changes" : "Create Event Booking"}
        </button>
      </div>
    </form>
  );
}

function ticketBelongsToTable(
  ticket: KitchenTicket,
  tableIdOrFloorId: string,
  posTables: PosTable[],
): boolean {
  if (tableIdOrFloorId === "TBL-8") {
    if (ticket.tableId === "TBL-8" || ticket.tableId === "RS") return true;
    return (
      ticket.source === "In-Room QR" &&
      !posTables.some((pt) => pt.id !== "TBL-8" && pt.id === ticket.tableId) &&
      !ALL_FLOOR_TABLES.some((ft) => ft.id === ticket.tableId)
    );
  }
  const linkedIds = getLinkedTableIds(tableIdOrFloorId);
  return linkedIds.includes(ticket.tableId);
}

type AdminServiceState =
  | "needs-cleaning"
  | "waiting-food"
  | "food-ready"
  | "got-food"
  | "seated-no-order"
  | "available";

interface AdminTableInspection {
  spec: FloorTableSpec;
  canonicalPosId: string;
  posTable?: PosTable;
  openTickets: KitchenTicket[];
  acceptedReservation?: GuestFacilityBooking;
  needsCleaning: boolean;
  occupied: boolean;
  serviceState: AdminServiceState;
  serviceLabel: string;
  serviceSummary: string;
  serviceTone: StatusTone;
  floorItem: DiningTableItem;
  guestName?: string;
  roomNumber?: string;
  linkedBooking?: Booking;
  seatedCount: number;
  timeLabel?: string;
  note?: string;
  totalDueNpr: number;
}

function inspectFloorTable(
  spec: FloorTableSpec,
  params: {
    posTables: PosTable[];
    activeTickets: KitchenTicket[];
    facilityBookings: GuestFacilityBooking[];
    bookings: Booking[];
    today: string;
  },
): AdminTableInspection {
  const { posTables, activeTickets, facilityBookings, bookings, today } = params;
  const linkedIds = getLinkedTableIds(spec.id);
  const canonicalPosId = getCanonicalPosTableId(spec.id);
  const posTable = posTables.find((t) => linkedIds.includes(t.id));
  const openTickets = activeTickets.filter((ord) => linkedIds.includes(ord.tableId));

  const acceptedReservation = facilityBookings.find(
    (f) =>
      f.facilityType === "Restaurant Table" &&
      f.date === today &&
      (f.status === "Accepted" || f.status === "Confirmed") &&
      f.title.toUpperCase().includes(`TABLE ${spec.id}`),
  );

  const needsCleaning = posTable?.status === "Needs Cleaning" && openTickets.length === 0;
  const occupied =
    !needsCleaning &&
    (openTickets.length > 0 ||
      posTable?.status === "Occupied" ||
      Boolean(acceptedReservation));

  const readyTickets = openTickets.filter((t) => t.status === "Ready");
  const waitingTickets = openTickets.filter(
    (t) => t.status === "Pending" || t.status === "Preparing",
  );
  const servedTickets = openTickets.filter((t) => t.status === "Served");

  const guestNameFromTicket = openTickets.find((t) => t.guestName)?.guestName;
  const roomFromTicket = openTickets.find((t) => t.roomNumber)?.roomNumber;
  const rawRoomNumber =
    roomFromTicket ?? posTable?.roomNumber ?? acceptedReservation?.roomNumber;
  const rawGuestName =
    guestNameFromTicket ?? posTable?.guestName ?? acceptedReservation?.guestName;

  const linkedBooking = bookings.find(
    (b) =>
      b.bookingStatus !== "Cancelled" &&
      ((acceptedReservation?.bookingId && b.id === acceptedReservation.bookingId) ||
        (rawRoomNumber && b.roomNumber === rawRoomNumber && b.bookingStatus === "Checked-In") ||
        (rawGuestName && b.guestName.toLowerCase() === rawGuestName.toLowerCase())),
  );

  const guestName =
    rawGuestName ??
    linkedBooking?.guestName ??
    (occupied ? "Seated Dining Guest" : undefined);
  const roomNumber = rawRoomNumber ?? linkedBooking?.roomNumber;
  const seatedCount = occupied
    ? Math.min(
        spec.seats,
        Math.max(
          1,
          posTable?.seatedCount ??
            acceptedReservation?.guests ??
            (linkedBooking ? linkedBooking.adults + linkedBooking.children : 2),
        ),
      )
    : 0;

  let serviceState: AdminServiceState = "available";
  let serviceLabel = "Available";
  let serviceSummary = "Table is clean and ready to seat new guests.";
  let serviceTone: StatusTone = "green";
  let occupiedLabel: string | undefined;

  if (needsCleaning) {
    serviceState = "needs-cleaning";
    serviceLabel = "Needs Cleaning";
    serviceSummary =
      "Guests have finished. Clear dishes and clean the table before seating new guests.";
    serviceTone = "amber";
    occupiedLabel = "Needs Cleaning";
  } else if (readyTickets.length > 0) {
    serviceState = "food-ready";
    serviceLabel = "Food Ready";
    serviceSummary = `${readyTickets.length} order${readyTickets.length > 1 ? "s" : ""} ready at kitchen/bar pass — deliver to guest.`;
    serviceTone = "blue";
    occupiedLabel = `Ready · ${seatedCount} seated`;
  } else if (waitingTickets.length > 0) {
    serviceState = "waiting-food";
    serviceLabel = "Waiting for Food";
    serviceSummary = `Guest is waiting for ${waitingTickets.length} order${waitingTickets.length > 1 ? "s" : ""} (${waitingTickets[0].status}).`;
    serviceTone = "amber";
    occupiedLabel = `Waiting · ${seatedCount} seated`;
  } else if (servedTickets.length > 0) {
    serviceState = "got-food";
    serviceLabel = "Got Their Food";
    serviceSummary =
      "All ordered dishes have been served. Check if guests want extras, bill, or table clearing.";
    serviceTone = "green";
    occupiedLabel = `Served · ${seatedCount} seated`;
  } else if (occupied) {
    serviceState = "seated-no-order";
    serviceLabel = acceptedReservation ? "Reserved / Seated" : "Seated · No Order";
    serviceSummary = acceptedReservation
      ? `Confirmed table reservation for ${acceptedReservation.timeSlot} (${acceptedReservation.guests} guests). No food order punched yet.`
      : "Guests are seated at this table and have not ordered food yet.";
    serviceTone = "neutral";
    occupiedLabel = `${seatedCount} seated`;
  }

  const totalDueNpr = openTickets.reduce((sum, ord) => {
    const gross = ord.items.reduce((s, item) => s + item.qty * item.unitPriceNpr, 0);
    return sum + Math.max(0, gross - ord.discountAmtNpr);
  }, 0);

  return {
    spec,
    canonicalPosId,
    posTable,
    openTickets,
    acceptedReservation,
    needsCleaning,
    occupied,
    serviceState,
    serviceLabel,
    serviceSummary,
    serviceTone,
    floorItem: {
      ...spec,
      occupied: occupied || needsCleaning,
      needsCleaning,
      seatedCount,
      occupiedLabel,
    },
    guestName,
    roomNumber,
    linkedBooking,
    seatedCount,
    timeLabel:
      acceptedReservation?.timeSlot ??
      openTickets[0]?.createdAt.split(" ").slice(1).join(" "),
    note: acceptedReservation?.providerOrNote || linkedBooking?.specialRequests,
    totalDueNpr,
  };
}

export function PosView() {
  const {
    posTables,
    menuItems,
    kitchenTickets,
    bookings,
    banquetHalls,
    banquetEvents,
    settings,
    today,
  } = useHotelStore();
  const guestPortal = useGuestPortalStore();

  const [tab, setTab] = useState<PosTab>("pos");
  const [areaFilter, setAreaFilter] = useState<AreaKey>("Courtyard");
  const [selectedFloorTableId, setSelectedFloorTableId] = useState<string>("T03");
  const [isRoomQrMode, setIsRoomQrMode] = useState(false);
  const [ordersScope, setOrdersScope] = useState<"table" | "all">("all");
  const [showTransferControls, setShowTransferControls] = useState(false);
  const [showOrderOptions, setShowOrderOptions] = useState(false);

  const [seatGuestSource, setSeatGuestSource] = useState<string>("walkin");
  const [seatWalkInName, setSeatWalkInName] = useState("");
  const [seatPartySize, setSeatPartySize] = useState("2");

  const [happyHour, setHappyHour] = useState(false);
  const [menuCategory, setMenuCategory] = useState<string>("All");
  const [cart, setCart] = useState<KitchenTicketItem[]>([]);
  const [discountAmtNpr, setDiscountAmtNpr] = useState("0");
  const [splitCount, setSplitCount] = useState("2");
  const [qrRoomNumber, setQrRoomNumber] = useState("");
  const [posNotice, setPosNotice] = useState("");

  // Table Merge / Transfer
  const [sourceTableId, setSourceTableId] = useState(posTables[1]?.id ?? "TBL-2");
  const [targetTableId, setTargetTableId] = useState(posTables[0]?.id ?? "TBL-1");

  // Ticket action helpers (Post to Room / Settle / Anti-theft Void)
  const [postTicketId, setPostTicketId] = useState<string | null>(null);
  const [postRoomNumber, setPostRoomNumber] = useState("");
  const [settleTicketId, setSettleTicketId] = useState<string | null>(null);
  const [settleMethod, setSettleMethod] = useState<PaymentMethod>("Fonepay QR");
  const [voidTicketId, setVoidTicketId] = useState<string | null>(null);
  const [voidReason, setVoidReason] = useState(VOID_REASONS[0]);

  // KDS Filter
  const [kdsFilter, setKdsFilter] = useState<"Open" | "All" | "KOT" | "BOT" | "Voided">("Open");

  // Banquets State
  const [banquetDrawerOpen, setBanquetDrawerOpen] = useState(false);
  const [menuBuilderOpen, setMenuBuilderOpen] = useState(false);
  const [editingBanquet, setEditingBanquet] = useState<BanquetEvent | null>(null);
  const [beoPreviewEvent, setBeoPreviewEvent] = useState<BanquetEvent | null>(null);

  const canVoid = hasRolePermission(settings.activeRole, "voidKot");
  const canPos = hasRolePermission(settings.activeRole, "managePos");

  const inHouseBookings = useMemo(
    () => bookings.filter((b) => b.bookingStatus === "Checked-In"),
    [bookings],
  );

  const filteredMenu = useMemo(
    () =>
      menuItems.filter((m) =>
        menuCategory === "All" ? true : m.category === menuCategory,
      ),
    [menuItems, menuCategory],
  );

  const selectedFloorSpec =
    ALL_FLOOR_TABLES.find((t) => t.id === selectedFloorTableId) ?? AREA_TABLES[areaFilter][0];

  const activeTickets = useMemo(
    () =>
      kitchenTickets.filter(
        (t) => t.status !== "Settled" && t.status !== "Posted to Room" && t.status !== "Voided",
      ),
    [kitchenTickets],
  );

  const allInspectedTables = useMemo(
    () =>
      ALL_FLOOR_TABLES.map((spec) =>
        inspectFloorTable(spec, {
          posTables,
          activeTickets,
          facilityBookings: guestPortal.facilityBookings,
          bookings,
          today,
        }),
      ),
    [activeTickets, bookings, guestPortal.facilityBookings, posTables, today],
  );

  const areaInspectedTables = useMemo(
    () => allInspectedTables.filter((item) => item.spec.areaKey === areaFilter),
    [allInspectedTables, areaFilter],
  );

  const floorTablesForArea = useMemo(
    () => areaInspectedTables.map((item) => item.floorItem),
    [areaInspectedTables],
  );

  const selectedInspection = useMemo(
    () =>
      allInspectedTables.find((item) => item.spec.id === selectedFloorSpec.id) ??
      areaInspectedTables[0],
    [allInspectedTables, areaInspectedTables, selectedFloorSpec.id],
  );

  const activeTableIdForOrders = isRoomQrMode ? "TBL-8" : selectedFloorSpec.id;
  const activeTableDisplayLabel = isRoomQrMode
    ? "Room Service (QR)"
    : `Table ${selectedFloorSpec.id}`;

  const isRoomQrSelected = isRoomQrMode;
  const selectedQrBooking = inHouseBookings.find(
    (b) => b.roomNumber === (qrRoomNumber || inHouseBookings[0]?.roomNumber),
  );

  function handleSwitchArea(nextArea: AreaKey) {
    setIsRoomQrMode(false);
    setAreaFilter(nextArea);
    const areaItems = allInspectedTables.filter((i) => i.spec.areaKey === nextArea);
    const preferred =
      areaItems.find((i) => i.occupied || i.needsCleaning) ?? areaItems[0];
    if (preferred) {
      setSelectedFloorTableId(preferred.spec.id);
      setSeatPartySize(String(Math.min(2, preferred.spec.seats)));
    }
    setPostTicketId(null);
    setSettleTicketId(null);
    setVoidTicketId(null);
  }

  function handleSelectFloorTable(table: DiningTableItem) {
    setIsRoomQrMode(false);
    setSelectedFloorTableId(table.id);
    setSeatPartySize(String(Math.min(2, table.seats)));
    setPostTicketId(null);
    setSettleTicketId(null);
    setVoidTicketId(null);
  }

  function addToCart(item: MenuItem) {
    const effectivePrice = happyHour ? item.happyHourPriceNpr : item.priceNpr;
    setCart((prev) => {
      const idx = prev.findIndex((c) => c.menuItemId === item.id);
      if (idx >= 0) {
        return prev.map((c, i) => (i === idx ? { ...c, qty: c.qty + 1 } : c));
      }
      return [
        ...prev,
        {
          menuItemId: item.id,
          name: item.name,
          qty: 1,
          unitPriceNpr: effectivePrice,
          isImportedLiquor: item.isImportedLiquor,
        },
      ];
    });
  }

  function updateCartQty(menuItemId: string, delta: number) {
    setCart((prev) =>
      prev
        .map((c) => (c.menuItemId === menuItemId ? { ...c, qty: c.qty + delta } : c))
        .filter((c) => c.qty > 0),
    );
  }

  const cartGross = useMemo(
    () => cart.reduce((sum, item) => sum + item.qty * item.unitPriceNpr, 0),
    [cart],
  );
  const cartDiscount = Math.min(cartGross, Math.max(0, Number(discountAmtNpr) || 0));
  const cartNet = Math.max(0, cartGross - cartDiscount);
  const splitWays = Math.max(1, Number(splitCount) || 1);
  const splitPerGuest = Math.round(cartNet / splitWays);

  function fireOrder() {
    if (!canPos) {
      setPosNotice(`Role ${settings.activeRole} has read-only POS access.`);
      return;
    }
    if (cart.length === 0) return;

    const barItems = cart.filter((c) => {
      const menu = menuItems.find((m) => m.id === c.menuItemId);
      return menu?.category === "Bar/Liquor" || menu?.category === "Beverage";
    });
    const kitchenItems = cart.filter((c) => {
      const menu = menuItems.find((m) => m.id === c.menuItemId);
      return menu?.category !== "Bar/Liquor" && menu?.category !== "Beverage";
    });

    const resolvedSource = isRoomQrMode ? "In-Room QR" : "POS Waiter";
    const activeTableId = isRoomQrMode
      ? "TBL-8"
      : getCanonicalPosTableId(selectedFloorSpec.id);
    const activeTableLabel =
      isRoomQrMode && selectedQrBooking
        ? `Room ${selectedQrBooking.roomNumber} · ${selectedQrBooking.guestName}`
        : `Table ${selectedFloorSpec.id} · ${selectedFloorSpec.areaKey}`;
    const resolvedRoom = isRoomQrMode
      ? selectedQrBooking?.roomNumber
      : selectedInspection?.roomNumber;
    const resolvedGuest = isRoomQrMode
      ? selectedQrBooking?.guestName
      : selectedInspection?.guestName;

    if (kitchenItems.length > 0) {
      hotelActions.createPosTicket({
        kind: "KOT",
        tableId: activeTableId,
        tableLabel: activeTableLabel,
        source: resolvedSource,
        roomNumber: resolvedRoom,
        guestName: resolvedGuest,
        items: kitchenItems,
        discountAmtNpr: barItems.length === 0 ? cartDiscount : Math.round(cartDiscount / 2),
      });
    }
    if (barItems.length > 0) {
      hotelActions.createPosTicket({
        kind: "BOT",
        tableId: activeTableId,
        tableLabel: activeTableLabel,
        source: resolvedSource,
        roomNumber: resolvedRoom,
        guestName: resolvedGuest,
        items: barItems,
        discountAmtNpr:
          kitchenItems.length === 0 ? cartDiscount : cartDiscount - Math.round(cartDiscount / 2),
      });
    }

    setPosNotice(`Sent order for ${activeTableLabel} to kitchen/bar.`);
    setCart([]);
    setDiscountAmtNpr("0");
    setOrdersScope("table");
  }

  const pendingFacilityRequests = useMemo(
    () =>
      guestPortal.facilityBookings.filter(
        (f) => f.status === "Pending" || f.status === "Requested",
      ),
    [guestPortal.facilityBookings],
  );

  const kitchenOpenCount = useMemo(
    () =>
      kitchenTickets.filter(
        (t) => t.status === "Pending" || t.status === "Preparing" || t.status === "Ready",
      ).length,
    [kitchenTickets],
  );

  const selectedTableOrders = useMemo(
    () =>
      activeTickets.filter((t) =>
        ticketBelongsToTable(t, activeTableIdForOrders, posTables),
      ),
    [activeTableIdForOrders, activeTickets, posTables],
  );

  const displayedOrders = ordersScope === "all" ? activeTickets : selectedTableOrders;

  const kdsFilteredTickets = useMemo(
    () =>
      kitchenTickets.filter((t) => {
        if (kdsFilter === "Open") {
          return t.status === "Pending" || t.status === "Preparing" || t.status === "Ready";
        }
        if (kdsFilter === "Voided") return t.status === "Voided";
        if (kdsFilter === "KOT") return t.kind === "KOT" && t.status !== "Voided";
        if (kdsFilter === "BOT") return t.kind === "BOT" && t.status !== "Voided";
        return true;
      }),
    [kitchenTickets, kdsFilter],
  );

  const voidedCount = useMemo(
    () => kitchenTickets.filter((t) => t.status === "Voided").length,
    [kitchenTickets],
  );

  const banquetColumns = useMemo<DataTableColumn<BanquetEvent>[]>(
    () => [
      {
        key: "beo",
        header: "BEO / Date",
        sortValue: (e) => e.eventDate,
        render: (e) => (
          <div>
            <p className="font-mono text-[14px] font-semibold text-[#18181B]">
              {e.beoNumber}
            </p>
            <p className="text-[13px] text-[#6B6A65]">
              {formatShortDate(e.eventDate, settings.calendarMode)} · {e.startTime}–{e.endTime}
            </p>
          </div>
        ),
      },
      {
        key: "event",
        header: "Event & Hall",
        sortValue: (e) => e.eventName,
        render: (e) => (
          <div>
            <p className="text-[14px] font-semibold text-[#18181B]">{e.eventName}</p>
            <p className="text-[14px] text-[#6B6A65]">
              {e.hallName} · {e.clientName} ({e.guestCount} pax)
            </p>
          </div>
        ),
      },
      {
        key: "value",
        header: "Event Total & Advance",
        align: "right",
        sortValue: (e) =>
          (banquetHalls.find((h) => h.id === e.hallId)?.baseRateNpr ?? 0) +
          e.guestCount * e.packagePerPlateNpr +
          e.avAddonsNpr +
          e.decorAddonsNpr,
        render: (e) => {
          const hallRate =
            banquetHalls.find((h) => h.id === e.hallId)?.baseRateNpr ?? 0;
          const total =
            hallRate +
            e.guestCount * e.packagePerPlateNpr +
            e.avAddonsNpr +
            e.decorAddonsNpr;
          const bal = Math.max(0, total - e.advancePaidNpr);
          return (
            <div>
              <p className="font-mono text-[14px] font-semibold text-[#18181B]">
                {formatMoneyFromNpr(total, settings.currency, settings.nrbRates)}
              </p>
              <p className="font-mono text-[13px] text-[#6B6A65]">
                Adv:{" "}
                {formatMoneyFromNpr(
                  e.advancePaidNpr,
                  settings.currency,
                  settings.nrbRates,
                )}{" "}
                · Bal:{" "}
                {formatMoneyFromNpr(bal, settings.currency, settings.nrbRates)}
              </p>
            </div>
          );
        },
      },
      {
        key: "status",
        header: "Status",
        sortValue: (e) => e.status,
        render: (e) => (
          <StatusBadge
            label={e.status}
            tone={e.status === "Completed" ? "green" : undefined}
          />
        ),
      },
      {
        key: "actions",
        header: "Actions",
        align: "right",
        render: (e) => (
          <div className="flex flex-wrap justify-end gap-1.5">
            <button
              type="button"
              onClick={() => setBeoPreviewEvent(e)}
              className={compactPrimaryActionClass}
            >
              Print Event Sheet
            </button>
            <button
              type="button"
              onClick={() => {
                setEditingBanquet(e);
                setBanquetDrawerOpen(true);
              }}
              className={compactActionButtonClass}
            >
              Edit
            </button>
          </div>
        ),
      },
    ],
    [banquetHalls, settings.calendarMode, settings.currency, settings.nrbRates],
  );

  function renderNextStageAction(t: KitchenTicket) {
    if (t.status === "Pending") {
      return (
        <button
          type="button"
          onClick={() => hotelActions.advanceTicketStatus(t.id, "Preparing")}
          className={compactPrimaryActionClass}
        >
          Start Preparing
        </button>
      );
    }
    if (t.status === "Preparing") {
      return (
        <button
          type="button"
          onClick={() => hotelActions.advanceTicketStatus(t.id, "Ready")}
          className={compactPrimaryActionClass}
        >
          Mark Ready
        </button>
      );
    }
    if (t.status === "Ready") {
      return (
        <button
          type="button"
          onClick={() => hotelActions.advanceTicketStatus(t.id, "Served")}
          className={compactPrimaryActionClass}
        >
          Mark Served
        </button>
      );
    }
    return null;
  }

  return (
    <div className="grid grid-cols-1 gap-4">
      <MenuBuilderSheet open={menuBuilderOpen} onOpenChange={setMenuBuilderOpen} />
      <SearchParamTabSync validTabs={POS_TABS} onSync={setTab} />
      <div className="no-print grid grid-cols-1 gap-4">
        <PageHeader
          title="Dining"
          actions={
            tab === "banquets" ? (
              <button
                type="button"
                onClick={() => {
                  setEditingBanquet(null);
                  setBanquetDrawerOpen(true);
                }}
                className={primaryButtonClass}
              >
                <PlusIcon className="h-4 w-4" />
                Book Event Hall
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setMenuBuilderOpen(true)}
                className={primaryButtonClass}
              >
                <PlusIcon className="h-4 w-4" />
                Menu Builder
              </button>
            )
          }
        />

        <TabStrip
          tabs={[
            { key: "pos", label: "Tables & Orders", badge: activeTickets.length },
            { key: "kds", label: "Kitchen Queue", badge: kitchenOpenCount },
            {
              key: "banquets",
              label: "Reservations & Events",
              badge: pendingFacilityRequests.length + banquetEvents.length,
            },
          ]}
          activeKey={tab}
          onChange={setTab}
        />

        <NoticeBanner message={posNotice} onDismiss={() => setPosNotice("")} />

        {pendingFacilityRequests.length > 0 ? (
          <section className="rounded-md border border-[#E6E4DF] border-l-2 border-l-[#0F766E] bg-white p-4">
            <h2 className="border-b border-[#E6E4DF] pb-2.5 text-[16.5px] font-semibold text-[#18181B]">
              Pending Facility &amp; Experience Requests{" "}
              <span className="font-mono text-[#6B6A65]">
                ({pendingFacilityRequests.length})
              </span>
            </h2>
            <div className="divide-y divide-[#E6E4DF]">
              {pendingFacilityRequests.map((fac) => {
                const linkedRoom =
                  fac.roomNumber ||
                  bookings.find((b) => b.id === fac.bookingId)?.roomNumber ||
                  "Guest";
                return (
                  <div
                    key={fac.id}
                    className="flex flex-wrap items-center justify-between gap-3 py-2.5 last:pb-0"
                  >
                    <div className="min-w-0">
                      <p className="text-[14px] font-medium text-[#18181B]">
                        {fac.facilityType}: {fac.title}{" "}
                        <span className="font-mono text-[#6B6A65]">({fac.guests} pax)</span>
                      </p>
                      <p className="mt-0.5 text-[14px] text-[#52525B]">
                        {fac.guestName ? `${fac.guestName} · ` : ""}
                        <span className="font-mono tabular-nums">
                          Rm {linkedRoom} · {fac.date} {fac.timeSlot}
                        </span>
                        {fac.providerOrNote ? ` · ${fac.providerOrNote}` : ""}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => guestActions.resolveFacilityBooking(fac.id, "Accepted")}
                        className={compactPrimaryActionClass}
                      >
                        Accept
                      </button>
                      <button
                        type="button"
                        onClick={() => guestActions.resolveFacilityBooking(fac.id, "Rejected")}
                        className={compactDangerActionClass}
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        ) : null}

        {tab === "pos" ? (
          <div className="space-y-4">
            {/* Area Switcher Bar matching Guest Table Page + Room QR + Move/Merge */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-[#E6E4DF] bg-white p-3.5 sm:p-4">
              <div className="flex flex-wrap items-center gap-1.5">
                {AREA_OPTIONS.map((area) => {
                  const areaCount = allInspectedTables.filter(
                    (i) => i.spec.areaKey === area && (i.occupied || i.needsCleaning),
                  ).length;
                  const active = !isRoomQrMode && areaFilter === area;
                  return (
                    <button
                      key={area}
                      type="button"
                      onClick={() => handleSwitchArea(area)}
                      className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-[14px] font-medium transition-colors ${
                        active
                          ? "border-[#0F766E] bg-[#0F766E] text-white"
                          : "border-[#E6E4DF] bg-[#F8F7F4] text-[#18181B] hover:border-[#D5D2CA]"
                      }`}
                    >
                      <span>{area}</span>
                      {areaCount > 0 ? (
                        <span
                          className={`font-mono text-[12.5px] tabular-nums ${
                            active ? "text-white/90" : "text-[#6B6A65]"
                          }`}
                        >
                          ({areaCount})
                        </span>
                      ) : null}
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => {
                    setIsRoomQrMode(true);
                    setOrdersScope("table");
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-[14px] font-medium transition-colors ${
                    isRoomQrMode
                      ? "border-[#0F766E] bg-[#0F766E] text-white"
                      : "border-[#E6E4DF] bg-[#F8F7F4] text-[#18181B] hover:border-[#D5D2CA]"
                  }`}
                >
                  <span>Room Delivery (QR)</span>
                  <span
                    className={`font-mono text-[12.5px] tabular-nums ${
                      isRoomQrMode ? "text-white/90" : "text-[#6B6A65]"
                    }`}
                  >
                    ({activeTickets.filter((t) => ticketBelongsToTable(t, "TBL-8", posTables)).length})
                  </span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => setShowTransferControls((v) => !v)}
                className={compactActionButtonClass}
              >
                {showTransferControls ? "Hide Move / Merge" : "Move / Merge Table"}
              </button>
            </div>

            {showTransferControls ? (
              <div className="flex flex-col gap-2 rounded-md border border-[#E6E4DF] bg-white p-3.5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
                <span className="text-[14px] font-medium text-[#6B6A65]">
                  Move or Merge Open Orders
                </span>
                <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
                  <select
                    id="pos-source-table"
                    aria-label="Source table"
                    value={sourceTableId}
                    onChange={(e) => setSourceTableId(e.target.value)}
                    className={`${compactSelectClass} w-full min-w-0 sm:w-auto`}
                  >
                    {ALL_FLOOR_TABLES.map((t) => (
                      <option key={t.id} value={getCanonicalPosTableId(t.id)}>
                        From {t.id} ({t.areaKey})
                      </option>
                    ))}
                  </select>
                  <select
                    id="pos-target-table"
                    aria-label="Target table"
                    value={targetTableId}
                    onChange={(e) => setTargetTableId(e.target.value)}
                    className={`${compactSelectClass} w-full min-w-0 sm:w-auto`}
                  >
                    {ALL_FLOOR_TABLES.map((t) => (
                      <option key={t.id} value={getCanonicalPosTableId(t.id)}>
                        To {t.id} ({t.areaKey})
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => {
                      hotelActions.mergeOrTransferTable(
                        sourceTableId,
                        targetTableId,
                        "merge",
                      );
                      setPosNotice(`Merged ${sourceTableId} into ${targetTableId}.`);
                    }}
                    className={`${compactActionButtonClass} justify-center`}
                  >
                    Merge
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      hotelActions.mergeOrTransferTable(
                        sourceTableId,
                        targetTableId,
                        "transfer",
                      );
                      setPosNotice(`Moved open orders ${sourceTableId} → ${targetTableId}.`);
                    }}
                    className={`${compactActionButtonClass} justify-center`}
                  >
                    Move Orders
                  </button>
                </div>
              </div>
            ) : null}

            {/* Primary Floor Map + Selected Table Inspector (same split as Guest Table Page) */}
            <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[1.55fr_0.95fr]">
              {/* Left Floor Plan / Room QR View */}
              {isRoomQrMode ? (
                <section className="min-w-0 rounded-md border border-[#E6E4DF] bg-white p-4">
                  <div className="border-b border-[#E6E4DF] pb-3">
                    <h2 className="text-[16.5px] font-semibold text-[#18181B]">
                      Room Delivery &amp; In-Room QR Orders
                    </h2>
                    <p className="mt-0.5 text-[13.5px] text-[#6B6A65]">
                      Active food and beverage orders delivered directly to guest rooms.
                    </p>
                  </div>
                  <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {inHouseBookings.length === 0 ? (
                      <p className="col-span-full py-6 text-center text-[14px] text-[#6B6A65]">
                        No checked-in guest rooms available.
                      </p>
                    ) : (
                      inHouseBookings.map((b) => {
                        const roomOpenTickets = activeTickets.filter(
                          (t) => t.roomNumber === b.roomNumber && ticketBelongsToTable(t, "TBL-8", posTables),
                        );
                        const selected = (qrRoomNumber || inHouseBookings[0]?.roomNumber) === b.roomNumber;
                        return (
                          <button
                            key={b.id}
                            type="button"
                            onClick={() => setQrRoomNumber(b.roomNumber)}
                            className={`rounded-md border p-3 text-left transition-colors ${
                              selected
                                ? "border-[#0F766E] bg-[#F0FDFA]"
                                : "border-[#E6E4DF] bg-white hover:border-[#D5D2CA]"
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-mono text-[14px] font-semibold text-[#18181B]">
                                Room {b.roomNumber}
                              </span>
                              {roomOpenTickets.length > 0 ? (
                                <StatusBadge
                                  label={`${roomOpenTickets.length} ${roomOpenTickets[0].status}`}
                                  tone="amber"
                                />
                              ) : (
                                <span className="text-[12.5px] text-[#6B6A65]">No active order</span>
                              )}
                            </div>
                            <p className="mt-1 truncate text-[14px] font-medium text-[#18181B]">
                              {b.guestName}
                            </p>
                            <p className="text-[13px] text-[#6B6A65]">{b.roomType}</p>
                          </button>
                        );
                      })
                    )}
                  </div>
                </section>
              ) : (
                <section className="min-w-0 overflow-hidden rounded-md border border-[#E6E4DF] bg-white p-3.5 sm:p-4">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-3 px-0.5">
                    <div className="flex flex-wrap items-center gap-3 text-[12.5px] font-medium text-[#6B6A65]">
                      <span>
                        <span className="font-mono text-[#18181B]">
                          {areaInspectedTables.filter((i) => !i.occupied && !i.needsCleaning).length}
                        </span>{" "}
                        free
                      </span>
                      <span>
                        <span className="font-mono text-[#18181B]">
                          {areaInspectedTables.filter((i) => i.occupied).length}
                        </span>{" "}
                        occupied
                      </span>
                      <span>
                        <span className="font-mono text-[#18181B]">
                          {areaInspectedTables.filter((i) => i.needsCleaning).length}
                        </span>{" "}
                        cleaning
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[12.5px] font-medium text-[#6B6A65]">
                      <span className="inline-flex items-center gap-1.5">
                        <span className="h-2.5 w-2.5 rounded-full border border-[#D5D2CA] bg-white" />
                        Available
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="h-2.5 w-2.5 rounded-full bg-[#0F766E]" />
                        Selected
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="h-2.5 w-2.5 rounded-full border border-[#B91C1C] bg-[#DC2626]" />
                        Occupied
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="h-2.5 w-2.5 rounded-full border border-[#D97706] bg-[#FEF3C7]" />
                        Needs Cleaning
                      </span>
                    </div>
                  </div>

                  <RestaurantFloorPlan
                    tables={floorTablesForArea}
                    selectedTableId={selectedFloorSpec.id}
                    areaFilter={areaFilter}
                    allowSelectOccupied
                    onSelectTable={handleSelectFloorTable}
                  />
                </section>
              )}

              {/* Right Selected Table Guest & Service Details Card */}
              <div className="min-w-0 space-y-4">
                {isRoomQrMode ? (
                  <section className="overflow-hidden rounded-md border border-[#E6E4DF] bg-white p-4 sm:p-5">
                    <div className="flex items-start justify-between gap-2 border-b border-[#E6E4DF] pb-3">
                      <div>
                        <h3 className="text-[17px] font-semibold text-[#18181B]">
                          Room Service ·{" "}
                          {selectedQrBooking ? `Room ${selectedQrBooking.roomNumber}` : "All Rooms"}
                        </h3>
                        <p className="mt-0.5 text-[13.5px] text-[#6B6A65]">
                          {selectedQrBooking
                            ? `${selectedQrBooking.guestName} · ${selectedQrBooking.roomType}`
                            : "Select an in-house room on the left to create or review room orders."}
                        </p>
                      </div>
                      <StatusBadge label="In-Room QR" tone="blue" />
                    </div>
                    {selectedQrBooking?.phone ? (
                      <div className="mt-3 flex flex-wrap items-center gap-3 text-[13.5px]">
                        <a
                          href={`tel:${selectedQrBooking.phone.replace(/[^\d+]/g, "")}`}
                          className="inline-flex items-center gap-1.5 font-mono font-medium text-[#0F766E] hover:underline"
                        >
                          <PhoneIcon className="h-3.5 w-3.5" />
                          <span>{selectedQrBooking.phone}</span>
                        </a>
                        {selectedQrBooking.specialRequests ? (
                          <span className="text-[#6B6A65]">
                            Note: {selectedQrBooking.specialRequests}
                          </span>
                        ) : null}
                      </div>
                    ) : null}
                  </section>
                ) : selectedInspection ? (
                  <section className="overflow-hidden rounded-md border border-[#E6E4DF] bg-white">
                    <div className="space-y-4 p-4 sm:p-5">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <h3 className="text-[19px] font-semibold tracking-tight text-[#18181B]">
                            Table {selectedInspection.spec.id}
                          </h3>
                          <p className="mt-0.5 text-[13.5px] text-[#6B6A65]">
                            {selectedInspection.spec.spotLabel} ·{" "}
                            <span className="font-mono tabular-nums">
                              {selectedInspection.spec.seats} seats
                            </span>
                          </p>
                        </div>
                        <StatusBadge
                          label={selectedInspection.serviceLabel}
                          tone={selectedInspection.serviceTone}
                        />
                      </div>

                      {/* Guest Details for Occupied Tables */}
                      {selectedInspection.occupied ? (
                        <div className="space-y-2.5 rounded-md border border-[#E6E4DF] bg-[#F8F7F4] p-3.5">
                          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E6E4DF] pb-2">
                            <div>
                              <p className="text-[12px] font-medium uppercase tracking-wider text-[#6B6A65]">
                                Seated Guest Details
                              </p>
                              <p className="mt-0.5 text-[15.5px] font-semibold text-[#18181B]">
                                {selectedInspection.guestName}
                              </p>
                            </div>
                            {selectedInspection.roomNumber ? (
                              <span className="rounded border border-[#E6E4DF] bg-white px-2.5 py-1 font-mono text-[13px] font-semibold tabular-nums text-[#0F766E]">
                                Room {selectedInspection.roomNumber}
                              </span>
                            ) : (
                              <span className="rounded border border-[#E6E4DF] bg-white px-2.5 py-1 text-[12.5px] font-medium text-[#6B6A65]">
                                Walk-in Guest
                              </span>
                            )}
                          </div>

                          <div className="grid grid-cols-2 gap-x-3 gap-y-2 text-[13.5px]">
                            <div>
                              <p className="text-[12px] text-[#6B6A65]">Party Size</p>
                              <p className="font-mono font-medium tabular-nums text-[#18181B]">
                                {selectedInspection.seatedCount} of {selectedInspection.spec.seats} seats
                              </p>
                            </div>
                            <div>
                              <p className="text-[12px] text-[#6B6A65]">Time</p>
                              <p className="font-mono font-medium tabular-nums text-[#18181B]">
                                {selectedInspection.timeLabel || "Current service"}
                              </p>
                            </div>
                            {selectedInspection.linkedBooking ? (
                              <div>
                                <p className="text-[12px] text-[#6B6A65]">Room / Plan</p>
                                <p className="font-medium text-[#18181B]">
                                  {selectedInspection.linkedBooking.roomType} ·{" "}
                                  {selectedInspection.linkedBooking.mealPlan}
                                </p>
                              </div>
                            ) : null}
                            {selectedInspection.linkedBooking?.phone ? (
                              <div>
                                <p className="text-[12px] text-[#6B6A65]">Phone</p>
                                <a
                                  href={`tel:${selectedInspection.linkedBooking.phone.replace(/[^\d+]/g, "")}`}
                                  className="inline-flex items-center gap-1 font-mono font-medium tabular-nums text-[#0F766E] hover:underline"
                                >
                                  <PhoneIcon className="h-3.5 w-3.5 shrink-0" />
                                  <span>{selectedInspection.linkedBooking.phone}</span>
                                </a>
                              </div>
                            ) : null}
                          </div>

                          {selectedInspection.note ? (
                            <p className="border-t border-[#E6E4DF] pt-2 text-[13px] text-[#52525B]">
                              <span className="font-medium text-[#18181B]">Note:</span>{" "}
                              {selectedInspection.note}
                            </p>
                          ) : null}

                          {selectedInspection.openTickets.length > 0 ? (
                            <div className="border-t border-[#E6E4DF] pt-2">
                              <div className="flex items-center justify-between text-[12.5px]">
                                <span className="font-medium text-[#6B6A65]">
                                  Ordered Food &amp; Drinks
                                </span>
                                <span className="font-mono font-semibold tabular-nums text-[#18181B]">
                                  {formatMoneyFromNpr(
                                    selectedInspection.totalDueNpr,
                                    settings.currency,
                                    settings.nrbRates,
                                  )}
                                </span>
                              </div>
                              <ul className="mt-1 space-y-1 text-[13px] text-[#18181B]">
                                {selectedInspection.openTickets.map((t) => (
                                  <li
                                    key={t.id}
                                    className="flex items-baseline justify-between gap-2"
                                  >
                                    <span className="min-w-0 truncate">
                                      {t.items.map((i) => `${i.qty}x ${i.name}`).join(", ")}
                                    </span>
                                    <StatusBadge label={t.status} />
                                  </li>
                                ))}
                              </ul>
                            </div>
                          ) : null}
                        </div>
                      ) : null}

                      {/* Table Status Controls */}
                      {selectedInspection.needsCleaning ? (
                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => {
                              hotelActions.setPosTableStatus(
                                selectedInspection.canonicalPosId,
                                "Free",
                                {
                                  label: `Table ${selectedInspection.spec.id}`,
                                  seats: selectedInspection.spec.seats,
                                },
                              );
                              setPosNotice(
                                `Table ${selectedInspection.spec.id} cleaned and marked available.`,
                              );
                            }}
                            className={`${primaryButtonClass} flex-1 justify-center`}
                          >
                            Mark Table Cleaned (Make Available)
                          </button>
                        </div>
                      ) : selectedInspection.occupied ? (
                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          {selectedInspection.openTickets.some(
                            (t) =>
                              t.status === "Pending" ||
                              t.status === "Preparing" ||
                              t.status === "Ready",
                          ) ? (
                            <button
                              type="button"
                              onClick={() => {
                                const ticketToAdvance =
                                  selectedInspection.openTickets.find(
                                    (t) => t.status === "Ready",
                                  ) ??
                                  selectedInspection.openTickets.find(
                                    (t) =>
                                      t.status === "Pending" || t.status === "Preparing",
                                  );
                                if (!ticketToAdvance) return;
                                const nextStage =
                                  ticketToAdvance.status === "Pending"
                                    ? "Preparing"
                                    : ticketToAdvance.status === "Preparing"
                                      ? "Ready"
                                      : "Served";
                                hotelActions.advanceTicketStatus(
                                  ticketToAdvance.id,
                                  nextStage,
                                );
                                setPosNotice(
                                  `${ticketToAdvance.ticketNumber} updated to ${nextStage}.`,
                                );
                              }}
                              className={compactPrimaryActionClass}
                            >
                              {selectedInspection.openTickets.some((t) => t.status === "Ready")
                                ? "Mark Food Served"
                                : selectedInspection.openTickets.some(
                                      (t) => t.status === "Preparing",
                                    )
                                  ? "Mark Food Ready"
                                  : "Start Preparing"}
                            </button>
                          ) : null}

                          <button
                            type="button"
                            onClick={() => {
                              hotelActions.setPosTableStatus(
                                selectedInspection.canonicalPosId,
                                "Needs Cleaning",
                                {
                                  label: `Table ${selectedInspection.spec.id}`,
                                  seats: selectedInspection.spec.seats,
                                },
                              );
                              setPosNotice(
                                `Table ${selectedInspection.spec.id} flagged as Needs Cleaning.`,
                              );
                            }}
                            className={compactActionButtonClass}
                          >
                            Table Needs Cleaning
                          </button>

                          {selectedInspection.openTickets.length === 0 ? (
                            <button
                              type="button"
                              onClick={() => {
                                hotelActions.setPosTableStatus(
                                  selectedInspection.canonicalPosId,
                                  "Free",
                                  {
                                    label: `Table ${selectedInspection.spec.id}`,
                                    seats: selectedInspection.spec.seats,
                                  },
                                );
                                setPosNotice(
                                  `Freed Table ${selectedInspection.spec.id}.`,
                                );
                              }}
                              className={compactActionButtonClass}
                            >
                              Free Table
                            </button>
                          ) : null}
                        </div>
                      ) : (
                        <div className="space-y-2.5 border-t border-[#E6E4DF] pt-3">
                          <p className="text-[13.5px] font-medium text-[#18181B]">
                            Seat Guest at Table {selectedInspection.spec.id}
                          </p>
                          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                            <select
                              aria-label="Select in-house guest or walk-in"
                              value={seatGuestSource}
                              onChange={(e) => setSeatGuestSource(e.target.value)}
                              className={selectBaseClass}
                            >
                              <option value="walkin">Walk-in / Outside Guest</option>
                              {inHouseBookings.map((b) => (
                                <option key={b.id} value={b.id}>
                                  Rm {b.roomNumber} · {b.guestName}
                                </option>
                              ))}
                            </select>
                            <select
                              aria-label="Party size"
                              value={seatPartySize}
                              onChange={(e) => setSeatPartySize(e.target.value)}
                              className={selectBaseClass}
                            >
                              {Array.from(
                                { length: selectedInspection.spec.seats },
                                (_, idx) => idx + 1,
                              ).map((n) => (
                                <option key={n} value={String(n)}>
                                  {n} {n === 1 ? "guest" : "guests"}
                                </option>
                              ))}
                            </select>
                          </div>
                          {seatGuestSource === "walkin" ? (
                            <input
                              type="text"
                              value={seatWalkInName}
                              onChange={(e) => setSeatWalkInName(e.target.value)}
                              placeholder="Guest name (optional)..."
                              aria-label="Walk-in guest name"
                              className={controlBaseClass}
                            />
                          ) : null}
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                const bookingMatch = inHouseBookings.find(
                                  (b) => b.id === seatGuestSource,
                                );
                                const nameToSeat = bookingMatch
                                  ? bookingMatch.guestName
                                  : seatWalkInName.trim() || "Walk-in Guest";
                                const count = Math.min(
                                  selectedInspection.spec.seats,
                                  Math.max(1, Number(seatPartySize) || 2),
                                );
                                hotelActions.setPosTableStatus(
                                  selectedInspection.canonicalPosId,
                                  "Occupied",
                                  {
                                    label: `Table ${selectedInspection.spec.id}`,
                                    seats: selectedInspection.spec.seats,
                                    guestName: nameToSeat,
                                    roomNumber: bookingMatch?.roomNumber,
                                    seatedCount: count,
                                  },
                                );
                                setSeatWalkInName("");
                                setPosNotice(
                                  `Seated ${nameToSeat} (${count} guests) at Table ${selectedInspection.spec.id}.`,
                                );
                              }}
                              className={primaryButtonClass}
                            >
                              Seat Table
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                hotelActions.setPosTableStatus(
                                  selectedInspection.canonicalPosId,
                                  "Needs Cleaning",
                                  {
                                    label: `Table ${selectedInspection.spec.id}`,
                                    seats: selectedInspection.spec.seats,
                                  },
                                );
                                setPosNotice(
                                  `Table ${selectedInspection.spec.id} marked Needs Cleaning.`,
                                );
                              }}
                              className={secondaryButtonClass}
                            >
                              Mark Needs Cleaning
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </section>
                ) : null}
              </div>
            </div>

            {/* Bottom Row: Menu Items (Left 7 Cols) + Orders & New Order Builder (Right 5 Cols) */}
            <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-12">
              {/* Step 2: Add Items for the Selected Table */}
              <div className="rounded-md border border-[#E6E4DF] bg-white p-4 xl:col-span-7">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-[16.5px] font-semibold text-[#18181B]">
                      Add Food &amp; Drinks
                    </h2>
                    <div className="flex flex-wrap gap-0.5 rounded border border-[#E6E4DF] bg-[#F8F7F4] p-0.5">
                      {["All", "Food", "Bar/Liquor", "Beverage", "Spa/Activity"].map((cat) => (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setMenuCategory(cat)}
                          className={`rounded px-3 py-1 text-[13.5px] font-medium transition-colors ${
                            menuCategory === cat
                              ? "bg-white text-[#18181B]"
                              : "text-[#6B6A65] hover:text-[#18181B]"
                          }`}
                        >
                          {cat}
                        </button>
                      ))}
                    </div>
                  </div>
                  <label
                    htmlFor="pos-happy-hour"
                    className="flex cursor-pointer items-center gap-1.5 rounded border border-[#E6E4DF] bg-white px-2.5 py-1 text-[14px] font-medium text-[#18181B]"
                  >
                    <input
                      id="pos-happy-hour"
                      type="checkbox"
                      checked={happyHour}
                      onChange={(e) => setHappyHour(e.target.checked)}
                      className="h-3.5 w-3.5 accent-[#0F766E]"
                    />
                    Happy Hour
                  </label>
                </div>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {filteredMenu.map((item) => {
                    const price = happyHour ? item.happyHourPriceNpr : item.priceNpr;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => addToCart(item)}
                        className="flex items-center justify-between gap-3 rounded-md border border-[#E6E4DF] bg-white px-3.5 py-2.5 text-left transition-colors hover:border-[#0F766E] hover:bg-white"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-[14px] font-medium text-[#18181B]">
                            {item.name}
                          </p>
                          <p className="text-[13px] text-[#6B6A65]">{item.category}</p>
                        </div>
                        <span className="shrink-0 font-mono text-[14.5px] font-semibold tabular-nums text-[#0F766E]">
                          + {formatMoneyFromNpr(price, settings.currency, settings.nrbRates)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Right 5 Cols: Orders for Selected Table + New Order Builder */}
              <div className="grid min-w-0 grid-cols-1 gap-4 xl:col-span-5">
                {/* Orders from Selected Table (or All Open) */}
                <div className="min-w-0 rounded-md border border-[#E6E4DF] bg-white p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E6E4DF] pb-2.5">
                    <h2 className="text-[16.5px] font-semibold text-[#18181B]">
                      Orders to Serve &amp; Pay
                    </h2>
                    <div className="inline-flex rounded border border-[#E6E4DF] bg-[#F8F7F4] p-0.5 text-[13.5px]">
                      <button
                        type="button"
                        onClick={() => setOrdersScope("table")}
                        className={`rounded px-2.5 py-1 font-medium transition-colors ${
                          ordersScope === "table"
                            ? "bg-white text-[#18181B]"
                            : "text-[#6B6A65] hover:text-[#18181B]"
                        }`}
                      >
                        {activeTableDisplayLabel} ({selectedTableOrders.length})
                      </button>
                      <button
                        type="button"
                        onClick={() => setOrdersScope("all")}
                        className={`rounded px-2.5 py-1 font-medium transition-colors ${
                          ordersScope === "all"
                            ? "bg-white text-[#18181B]"
                            : "text-[#6B6A65] hover:text-[#18181B]"
                        }`}
                      >
                        All Open ({activeTickets.length})
                      </button>
                    </div>
                  </div>

                  <div className="divide-y divide-[#E6E4DF]">
                    {displayedOrders.length === 0 ? (
                      <div className="py-4 text-[14.5px] text-[#6B6A65]">
                        <p>
                          No open orders for {activeTableDisplayLabel}. Tap menu items to send an order.
                        </p>
                        {ordersScope === "table" && activeTickets.length > 0 ? (
                          <button
                            type="button"
                            onClick={() => setOrdersScope("all")}
                            className="mt-2 font-medium text-[#0F766E] hover:underline"
                          >
                            View all {activeTickets.length} open table/room orders →
                          </button>
                        ) : null}
                      </div>
                    ) : (
                      displayedOrders.map((t) => {
                        const gross = t.items.reduce(
                          (s, i) => s + i.qty * i.unitPriceNpr,
                          0,
                        );
                        const net = Math.max(0, gross - t.discountAmtNpr);
                        const loc = formatTicketLocation(t);
                        return (
                          <div key={t.id} className="py-3 first:pt-2.5 last:pb-0">
                            <div className="flex flex-wrap items-start justify-between gap-2">
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="text-[14.5px] font-semibold text-[#18181B]">
                                    {loc.primary}
                                  </span>
                                  {loc.roomLabel ? (
                                    <span className="rounded border border-[#E6E4DF] bg-[#F8F7F4] px-1.5 py-0.5 font-mono text-[12px] font-medium text-[#52525B]">
                                      {loc.roomLabel}
                                    </span>
                                  ) : null}
                                  <StatusBadge label={t.status} />
                                </div>
                                <p className="mt-0.5 text-[13px] text-[#6B6A65]">
                                  <span className="font-mono">{t.ticketNumber}</span>
                                  {loc.guestLabel ? ` · ${loc.guestLabel}` : ""}
                                </p>
                                <p className="mt-1 text-[14.5px] text-[#52525B]">
                                  {t.items.map((i) => `${i.qty}x ${i.name}`).join(", ")}
                                </p>
                              </div>
                              <span className="shrink-0 font-mono text-[14px] font-semibold tabular-nums text-[#18181B]">
                                {formatMoneyFromNpr(
                                  net,
                                  settings.currency,
                                  settings.nrbRates,
                                )}
                              </span>
                            </div>

                            <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                              {renderNextStageAction(t)}
                              <button
                                type="button"
                                onClick={() =>
                                  setSettleTicketId((prev) => (prev === t.id ? null : t.id))
                                }
                                className={compactActionButtonClass}
                              >
                                Pay Bill
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setPostTicketId((prev) => (prev === t.id ? null : t.id));
                                  setPostRoomNumber(
                                    t.roomNumber || inHouseBookings[0]?.roomNumber || "",
                                  );
                                }}
                                className={compactActionButtonClass}
                              >
                                Charge Room
                              </button>
                              {canVoid ? (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setVoidTicketId((prev) => (prev === t.id ? null : t.id))
                                  }
                                  className={compactDangerActionClass}
                                >
                                  Cancel
                                </button>
                              ) : null}
                            </div>

                            {postTicketId === t.id ? (
                              <div className="mt-2 flex flex-wrap items-center gap-1.5 rounded border border-[#E6E4DF] bg-white p-2">
                                <select
                                  value={postRoomNumber}
                                  onChange={(e) => setPostRoomNumber(e.target.value)}
                                  className="flex-1 rounded border border-[#D5D2CA] bg-white px-2 py-1 text-[14px]"
                                >
                                  {inHouseBookings.map((b) => (
                                    <option key={b.id} value={b.roomNumber}>
                                      Rm {b.roomNumber} — {b.guestName}
                                    </option>
                                  ))}
                                </select>
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (!postRoomNumber) return;
                                    hotelActions.postTicketToRoom(t.id, postRoomNumber);
                                    setPostTicketId(null);
                                    setPosNotice(
                                      `Charged ${t.ticketNumber} to Room ${postRoomNumber}.`,
                                    );
                                  }}
                                  className={compactPrimaryActionClass}
                                >
                                  Confirm
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setPostTicketId(null)}
                                  className={compactActionButtonClass}
                                >
                                  Close
                                </button>
                              </div>
                            ) : null}

                            {settleTicketId === t.id ? (
                              <div className="mt-2 flex flex-wrap items-center gap-1.5 rounded border border-[#E6E4DF] bg-white p-2">
                                <select
                                  value={settleMethod}
                                  onChange={(e) =>
                                    setSettleMethod(e.target.value as PaymentMethod)
                                  }
                                  className="flex-1 rounded border border-[#D5D2CA] bg-white px-2 py-1 text-[14px]"
                                >
                                  {SETTLE_METHODS.map((m) => (
                                    <option key={m} value={m}>
                                      {m}
                                    </option>
                                  ))}
                                </select>
                                <button
                                  type="button"
                                  onClick={() => {
                                    hotelActions.settlePosTicket(t.id, settleMethod);
                                    setSettleTicketId(null);
                                    setPosNotice(
                                      `Paid ${t.ticketNumber} via ${settleMethod}.`,
                                    );
                                  }}
                                  className={compactPrimaryActionClass}
                                >
                                  Collect
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setSettleTicketId(null)}
                                  className={compactActionButtonClass}
                                >
                                  Close
                                </button>
                              </div>
                            ) : null}

                            {voidTicketId === t.id ? (
                              <div className="mt-2 flex flex-wrap items-center gap-1.5 rounded border border-[#FECACA] bg-[#FEF2F2] p-2">
                                <select
                                  value={voidReason}
                                  onChange={(e) => setVoidReason(e.target.value)}
                                  className="flex-1 rounded border border-[#FECACA] bg-white px-2 py-1 text-[14px]"
                                >
                                  {VOID_REASONS.map((r) => (
                                    <option key={r} value={r}>
                                      {r}
                                    </option>
                                  ))}
                                </select>
                                <button
                                  type="button"
                                  onClick={() => {
                                    hotelActions.voidPosTicket(t.id, voidReason);
                                    setVoidTicketId(null);
                                    setPosNotice(
                                      `Cancelled ${t.ticketNumber} (${voidReason}).`,
                                    );
                                  }}
                                  className={compactDangerActionClass}
                                >
                                  Confirm Cancel
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setVoidTicketId(null)}
                                  className={compactActionButtonClass}
                                >
                                  Close
                                </button>
                              </div>
                            ) : null}
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>

                {/* New Order Builder */}
                {cart.length > 0 ? (
                <div className="min-w-0 rounded-md border border-[#E6E4DF] bg-white p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E6E4DF] pb-2.5">
                    <h2 className="text-[16.5px] font-semibold text-[#18181B]">
                      New Order ·{" "}
                      <span className="text-[#0F766E]">{activeTableDisplayLabel}</span>
                    </h2>
                    {cart.length > 0 ? (
                      <button
                        type="button"
                        onClick={() => setCart([])}
                        className="text-[13.5px] font-medium text-[#6B6A65] hover:text-[#18181B]"
                      >
                        Clear
                      </button>
                    ) : null}
                  </div>

                  {isRoomQrSelected ? (
                    <div className="mt-2.5">
                      <label
                        htmlFor="pos-qr-room"
                        className="block text-[13.5px] font-medium text-[#6B6A65]"
                      >
                        Guest Room
                      </label>
                      <select
                        id="pos-qr-room"
                        value={qrRoomNumber || inHouseBookings[0]?.roomNumber || ""}
                        onChange={(e) => setQrRoomNumber(e.target.value)}
                        className={`${selectBaseClass} mt-1`}
                      >
                        {inHouseBookings.map((b) => (
                          <option key={b.id} value={b.roomNumber}>
                            Room {b.roomNumber} · {b.guestName}
                          </option>
                        ))}
                      </select>
                    </div>
                  ) : null}

                  <div className="mt-3 space-y-2">
                    {cart.length === 0 ? (
                      <p className="rounded border border-dashed border-[#D5D2CA] bg-white px-3 py-4 text-center text-[14.5px] text-[#6B6A65]">
                        Tap menu items on the left to add them to {activeTableDisplayLabel}.
                      </p>
                    ) : (
                      cart.map((item) => (
                        <div
                          key={item.menuItemId}
                          className="flex items-center justify-between gap-2 rounded border border-[#E6E4DF] bg-white px-3 py-2"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-[14px] font-medium text-[#18181B]">
                              {item.name}
                            </p>
                            <p className="font-mono text-[13px] tabular-nums text-[#6B6A65]">
                              {formatMoneyFromNpr(
                                item.qty * item.unitPriceNpr,
                                settings.currency,
                                settings.nrbRates,
                              )}
                            </p>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => updateCartQty(item.menuItemId, -1)}
                              className="h-7 w-7 rounded border border-[#D5D2CA] bg-white font-mono text-[14px] font-medium hover:bg-[#F8F7F4]"
                            >
                              -
                            </button>
                            <span className="w-5 text-center font-mono text-[14px] font-medium tabular-nums">
                              {item.qty}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateCartQty(item.menuItemId, 1)}
                              className="h-7 w-7 rounded border border-[#D5D2CA] bg-white font-mono text-[14px] font-medium hover:bg-[#F8F7F4]"
                            >
                              +
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>

                  <div className="mt-3 flex items-center justify-between border-t border-[#E6E4DF] pt-3 text-[14px] tabular-nums">
                    <button
                      type="button"
                      onClick={() => setShowOrderOptions((v) => !v)}
                      className="text-[13.5px] font-medium text-[#6B6A65] hover:text-[#18181B]"
                    >
                      {showOrderOptions ? "Hide Discount / Split" : "+ Discount / Split Bill"}
                    </button>
                    <span className="font-medium text-[#18181B]">
                      Total:{" "}
                      <span className="font-mono font-semibold text-[#18181B]">
                        {formatMoneyFromNpr(cartNet, settings.currency, settings.nrbRates)}
                      </span>
                    </span>
                  </div>

                  {showOrderOptions ? (
                    <div className="mt-2.5 grid grid-cols-1 gap-2 rounded border border-[#E6E4DF] bg-white p-2.5 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="pos-discount-npr"
                          className="text-[13px] font-medium text-[#52525B]"
                        >
                          Discount (NPR)
                        </label>
                        <input
                          id="pos-discount-npr"
                          type="number"
                          min={0}
                          value={discountAmtNpr}
                          onChange={(e) => setDiscountAmtNpr(e.target.value)}
                          className={`${controlBaseClass} mt-1 font-mono`}
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="pos-split-count"
                          className="text-[13px] font-medium text-[#52525B]"
                        >
                          Split ({formatMoneyFromNpr(splitPerGuest, settings.currency, settings.nrbRates)}/guest)
                        </label>
                        <input
                          id="pos-split-count"
                          type="number"
                          min={1}
                          value={splitCount}
                          onChange={(e) => setSplitCount(e.target.value)}
                          className={`${controlBaseClass} mt-1 font-mono`}
                        />
                      </div>
                    </div>
                  ) : null}

                  <button
                    type="button"
                    disabled={cart.length === 0 || !canPos}
                    onClick={fireOrder}
                    className={`${primaryButtonClass} mt-3 w-full justify-center`}
                  >
                    Send Order ({cart.reduce((s, i) => s + i.qty, 0)} items)
                  </button>
                </div>
                ) : null}
              </div>
            </div>
          </div>
        ) : null}

        {tab === "kds" ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-0.5 rounded border border-[#E6E4DF] bg-[#F8F7F4] p-0.5">
                {(["Open", "KOT", "BOT", "All", "Voided"] as const).map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setKdsFilter(k)}
                    className={`rounded px-3 py-1.5 text-[14px] font-medium transition-colors ${
                      kdsFilter === k
                        ? "bg-white text-[#18181B]"
                        : "text-[#6B6A65] hover:text-[#18181B]"
                    }`}
                  >
                    {k === "Open"
                      ? `Need Action (${kitchenOpenCount})`
                      : k === "Voided"
                        ? `Cancelled (${voidedCount})`
                        : k === "KOT"
                          ? "Kitchen (KOT)"
                          : k === "BOT"
                            ? "Bar (BOT)"
                            : "All Tickets"}
                  </button>
                ))}
              </div>
            </div>

            {kdsFilteredTickets.length === 0 ? (
              <div className="rounded-md border border-[#E6E4DF] bg-white p-6 text-center text-[14px] text-[#6B6A65]">
                No orders match this queue filter.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
                {kdsFilteredTickets.map((t: KitchenTicket) => {
                  const net = Math.max(
                    0,
                    t.items.reduce((s, i) => s + i.qty * i.unitPriceNpr, 0) -
                      t.discountAmtNpr,
                  );
                  const loc = formatTicketLocation(t);
                  return (
                    <div
                      key={t.id}
                      className={`flex flex-col justify-between rounded-md border border-[#E6E4DF] bg-white p-4 ${
                        t.status === "Voided" ? "border-l-2 border-l-[#DC2626]" : ""
                      }`}
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="text-[14.5px] font-semibold text-[#18181B]">
                                {loc.primary}
                              </p>
                              {loc.roomLabel ? (
                                <span className="rounded border border-[#E6E4DF] bg-[#F8F7F4] px-1.5 py-0.5 font-mono text-[12px] font-medium text-[#52525B]">
                                  {loc.roomLabel}
                                </span>
                              ) : null}
                            </div>
                            <p className="mt-0.5 text-[13.5px] text-[#6B6A65]">
                              <span className="font-mono">{t.ticketNumber}</span>
                              {loc.guestLabel ? ` · ${loc.guestLabel}` : ""} · {t.createdAt}
                            </p>
                          </div>
                          <StatusBadge label={t.status} />
                        </div>
                        <ul className="mt-2.5 space-y-1 border-t border-[#E6E4DF] pt-2 text-[14px] text-[#18181B]">
                          {t.items.map((item, idx) => (
                            <li key={`${item.menuItemId}-${idx}`} className="flex justify-between">
                              <span>
                                <span className="font-mono font-medium">{item.qty}x</span> {item.name}
                              </span>
                            </li>
                          ))}
                        </ul>
                        {t.voidReason ? (
                          <p className="mt-2 rounded bg-[#FEF2F2] px-2 py-1 text-[13.5px] font-medium text-[#B91C1C]">
                            Cancelled: {t.voidReason}
                          </p>
                        ) : null}
                      </div>

                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#E6E4DF] pt-2.5">
                        <span className="font-mono text-[14.5px] font-medium tabular-nums text-[#52525B]">
                          {formatMoneyFromNpr(net, settings.currency, settings.nrbRates)}
                        </span>
                        <div className="flex gap-1.5">{renderNextStageAction(t)}</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ) : null}

        {tab === "banquets" ? (
          <div className="grid grid-cols-1 gap-4">
            {guestPortal.facilityBookings.length > 0 ? (
              <section className="rounded-md border border-[#E6E4DF] bg-white p-4">
                <h2 className="border-b border-[#E6E4DF] pb-2.5 text-[16.5px] font-semibold text-[#18181B]">
                  Guest Facility &amp; Experience Bookings{" "}
                  <span className="font-mono text-[#6B6A65]">
                    ({guestPortal.facilityBookings.length})
                  </span>
                </h2>
                <div className="divide-y divide-[#E6E4DF]">
                  {guestPortal.facilityBookings.map((fac) => {
                    const linkedRoom =
                      fac.roomNumber ||
                      bookings.find((b) => b.id === fac.bookingId)?.roomNumber ||
                      "Guest";
                    return (
                      <div
                        key={fac.id}
                        className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-[14.5px] last:pb-0"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-medium text-[#18181B]">
                            {fac.facilityType}: {fac.title}
                          </p>
                          <p className="font-mono text-[13px] tabular-nums text-[#6B6A65]">
                            Rm {linkedRoom} · {fac.date} {fac.timeSlot} ({fac.guests} pax)
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-1.5">
                          {fac.status === "Pending" || fac.status === "Requested" ? (
                            <>
                              <button
                                type="button"
                                onClick={() => guestActions.resolveFacilityBooking(fac.id, "Accepted")}
                                className={compactPrimaryActionClass}
                              >
                                Accept
                              </button>
                              <button
                                type="button"
                                onClick={() => guestActions.resolveFacilityBooking(fac.id, "Rejected")}
                                className={compactDangerActionClass}
                              >
                                Reject
                              </button>
                            </>
                          ) : fac.status === "Accepted" || fac.status === "Confirmed" ? (
                            <>
                              <StatusBadge label="Accepted" tone="green" />
                              <button
                                type="button"
                                onClick={() =>
                                  guestActions.updateFacilityBookingStatus(fac.id, "Completed")
                                }
                                className={compactActionButtonClass}
                              >
                                Complete
                              </button>
                            </>
                          ) : (
                            <StatusBadge
                              label={fac.status}
                              tone={fac.status === "Rejected" ? "red" : "green"}
                            />
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            ) : null}

            {/* Hall Capacity Strip */}
            <div className="grid grid-cols-1 divide-y divide-[#E6E4DF] rounded-md border border-[#E6E4DF] bg-white md:grid-cols-3 md:divide-x md:divide-y-0">
              {banquetHalls.map((h) => {
                const booked = banquetEvents.filter(
                  (e) => e.hallId === h.id && e.status !== "Cancelled",
                );
                return (
                  <div key={h.id} className="p-4">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-[15.5px] font-medium text-[#18181B]">
                        {h.name}
                      </h3>
                      <span className="font-mono text-[14px] tabular-nums text-[#6B6A65]">
                        {h.capacity} guests
                      </span>
                    </div>
                    <p className="mt-1 text-[14px] text-[#6B6A65]">
                      Hall Rental:{" "}
                      <span className="font-mono font-medium tabular-nums text-[#18181B]">
                        {formatMoneyFromNpr(
                          h.baseRateNpr,
                          settings.currency,
                          settings.nrbRates,
                        )}
                      </span>
                    </p>
                    <p className="mt-1 text-[14px] text-[#52525B]">
                      {booked.length === 0
                        ? "Available all upcoming dates"
                        : `Next BEO: ${booked[0].eventName} (${formatShortDate(booked[0].eventDate, settings.calendarMode)})`}
                    </p>
                  </div>
                );
              })}
            </div>

            <DataTable
              data={banquetEvents}
              columns={banquetColumns}
              getRowKey={(e) => e.id}
              defaultSortKey="beo"
              defaultSortDir="asc"
              emptyTitle="No banquet events scheduled yet."
            />
          </div>
        ) : null}

        <SlideOver
          open={banquetDrawerOpen}
          onClose={() => setBanquetDrawerOpen(false)}
          title={
            editingBanquet
              ? `Edit Event ${editingBanquet.beoNumber}`
              : "Add Banquet or Meeting Event"
          }
          size="lg"
        >
          <BanquetForm
            key={editingBanquet?.id ?? "new-beo"}
            event={editingBanquet}
            onClose={() => setBanquetDrawerOpen(false)}
          />
        </SlideOver>
      </div>

      {/* Printable BEO Function Prospectus Sheet */}
      {beoPreviewEvent ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#18181B]/40 p-4"
          onClick={() => setBeoPreviewEvent(null)}
        >
          <div
            className="print-sheet max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-md border border-[#E6E4DF] bg-white p-4 sm:p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="no-print mb-4 flex items-center justify-between border-b border-[#E6E4DF] pb-2.5">
              <span className="text-[14px] font-medium text-[#18181B]">
                Event Summary Sheet
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className={primaryButtonClass}
                >
                  <PrinterIcon className="h-4 w-4" />
                  Print Sheet
                </button>
                <button
                  type="button"
                  onClick={() => setBeoPreviewEvent(null)}
                  className={secondaryButtonClass}
                >
                  Close
                </button>
              </div>
            </div>

            <div className="space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E6E4DF] pb-3">
                <div>
                  <h2 className="text-[16.5px] font-semibold text-[#18181B]">
                    {settings.hotelName}
                  </h2>
                  <p className="text-[14px] text-[#6B6A65]">{settings.address}</p>
                </div>
                <div className="sm:text-right">
                  <p className="font-mono text-[15.5px] font-semibold text-[#0F766E]">
                    {beoPreviewEvent.beoNumber}
                  </p>
                  <p className="font-mono text-[14px] text-[#6B6A65]">
                    {formatShortDate(beoPreviewEvent.eventDate, settings.calendarMode)} ·{" "}
                    {beoPreviewEvent.startTime}–{beoPreviewEvent.endTime}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 text-[14px] sm:grid-cols-2">
                <div>
                  <p className="text-[13px] font-medium uppercase tracking-wider text-[#6B6A65]">
                    Event &amp; Client
                  </p>
                  <p className="font-medium text-[#18181B]">
                    {beoPreviewEvent.eventName}
                  </p>
                  <p className="text-[#52525B]">
                    {beoPreviewEvent.clientName} (
                    <span className="font-mono">{beoPreviewEvent.clientPhone}</span>)
                  </p>
                </div>
                <div>
                  <p className="text-[13px] font-medium uppercase tracking-wider text-[#6B6A65]">
                    Hall &amp; Pax
                  </p>
                  <p className="font-medium text-[#18181B]">
                    {beoPreviewEvent.hallName}
                  </p>
                  <p className="font-mono text-[#52525B]">
                    {beoPreviewEvent.guestCount} Booked Guests
                  </p>
                </div>
              </div>

              <div className="rounded border border-[#E6E4DF] bg-white p-3 text-[14px]">
                <p className="text-[13px] font-medium uppercase tracking-wider text-[#6B6A65]">
                  Food, Setup &amp; Notes
                </p>
                <p className="mt-1 text-[#18181B]">{beoPreviewEvent.notes}</p>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

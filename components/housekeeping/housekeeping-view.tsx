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
  primaryButtonClass,
  SearchInput,
  SearchParamTabSync,
  secondaryButtonClass,
  selectBaseClass,
  TabStrip,
} from "@/components/ui/form-field";
import { PageHeader } from "@/components/ui/page-header";
import { SlideOver } from "@/components/ui/slide-over";
import { StatusBadge } from "@/components/ui/status-badge";
import { guestActions, useGuestPortalStore } from "@/lib/guest-store";
import { hotelActions, useHotelStore } from "@/lib/hotel-store";
import { formatMoneyFromNpr, sortRoomsByNumber } from "@/lib/hotel-utils";
import type {
  HousekeepingCondition,
  HousekeepingPriority,
  HousekeepingTask,
  MaintenanceTicket,
  StoreName,
  StoreTransaction,
} from "@/lib/types";

const HK_TABS = ["turnover", "lostfound", "engineering", "stores"] as const;
type HkTab = (typeof HK_TABS)[number];

function HousekeepingForm({
  task,
  onClose,
}: {
  task: HousekeepingTask | null;
  onClose: () => void;
}) {
  const { rooms, staff } = useHotelStore();
  const baseId = useId();
  const sortedRooms = useMemo(() => sortRoomsByNumber(rooms), [rooms]);
  const staffCandidates = useMemo(
    () => staff.filter((s) => s.active),
    [staff],
  );

  const [roomNumber, setRoomNumber] = useState(
    task?.roomNumber ?? sortedRooms[0]?.roomNumber ?? "",
  );
  const [condition, setCondition] = useState<HousekeepingCondition>(
    task?.condition ?? "Dirty",
  );
  const [assignedStaff, setAssignedStaff] = useState(
    task?.assignedStaff ?? staffCandidates[0]?.name ?? "Sabina Rai",
  );
  const [shift, setShift] = useState<HousekeepingTask["shift"]>(task?.shift ?? "Morning");
  const [priority, setPriority] = useState<HousekeepingPriority>(task?.priority ?? "Normal");
  const [linenStatus, setLinenStatus] = useState<HousekeepingTask["linenStatus"]>(
    task?.linenStatus ?? "In Laundry",
  );
  const [notes, setNotes] = useState(task?.notes ?? "");

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    hotelActions.upsertHousekeepingTask({
      id: task?.id,
      roomNumber,
      condition,
      assignedStaff,
      shift,
      priority,
      linenStatus,
      checklist: task?.checklist ?? {
        bedMade: condition === "Clean" || condition === "Inspected",
        bathSanitized: condition === "Clean" || condition === "Inspected",
        minibarChecked: true,
        amenitiesRestocked: condition === "Clean" || condition === "Inspected",
      },
      minibarPosted: task?.minibarPosted ?? false,
      notes,
    });
    onClose();
  }

  return (
    <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-3.5 sm:grid-cols-12">
      <FormField label="Room" htmlFor={`${baseId}-rm`} className="sm:col-span-6">
        <select
          id={`${baseId}-rm`}
          value={roomNumber}
          onChange={(e) => setRoomNumber(e.target.value)}
          className={controlBaseClass}
        >
          {sortedRooms.map((r) => (
            <option key={r.id} value={r.roomNumber}>
              Room {r.roomNumber} ({r.status})
            </option>
          ))}
        </select>
      </FormField>

      <FormField label="Condition" htmlFor={`${baseId}-cond`} className="sm:col-span-6">
        <select
          id={`${baseId}-cond`}
          value={condition}
          onChange={(e) => setCondition(e.target.value as HousekeepingCondition)}
          className={controlBaseClass}
        >
          <option value="Dirty">Dirty</option>
          <option value="In-Progress">In-Progress</option>
          <option value="Clean">Clean</option>
          <option value="Inspected">Inspected</option>
          <option value="Out of Order">Out of Order</option>
        </select>
      </FormField>

      <FormField label="Assigned Staff" htmlFor={`${baseId}-staff`} className="sm:col-span-6">
        <select
          id={`${baseId}-staff`}
          value={assignedStaff}
          onChange={(e) => setAssignedStaff(e.target.value)}
          className={controlBaseClass}
        >
          {staffCandidates.map((s) => (
            <option key={s.id} value={s.name}>
              {s.name} ({s.role})
            </option>
          ))}
        </select>
      </FormField>

      <FormField label="Shift" htmlFor={`${baseId}-shift`} className="sm:col-span-3">
        <select
          id={`${baseId}-shift`}
          value={shift}
          onChange={(e) => setShift(e.target.value as HousekeepingTask["shift"])}
          className={controlBaseClass}
        >
          <option value="Morning">Morning</option>
          <option value="Evening">Evening</option>
          <option value="Night">Night</option>
        </select>
      </FormField>

      <FormField label="Priority" htmlFor={`${baseId}-prio`} className="sm:col-span-3">
        <select
          id={`${baseId}-prio`}
          value={priority}
          onChange={(e) => setPriority(e.target.value as HousekeepingPriority)}
          className={controlBaseClass}
        >
          <option value="Normal">Normal</option>
          <option value="Urgent">Urgent</option>
        </select>
      </FormField>

      <FormField label="Linen / Laundry Status" htmlFor={`${baseId}-linen`} className="sm:col-span-12">
        <select
          id={`${baseId}-linen`}
          value={linenStatus}
          onChange={(e) => setLinenStatus(e.target.value as HousekeepingTask["linenStatus"])}
          className={controlBaseClass}
        >
          <option value="Fresh">Fresh</option>
          <option value="In Laundry">In Laundry</option>
          <option value="Replaced">Replaced</option>
        </select>
      </FormField>

      <FormField label="Notes" htmlFor={`${baseId}-notes`} className="sm:col-span-12">
        <textarea
          id={`${baseId}-notes`}
          rows={3}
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
          Save Task
        </button>
      </div>
    </form>
  );
}

export function HousekeepingView() {
  const {
    housekeeping,
    rooms,
    lostFound,
    maintenanceTickets,
    storeItems,
    storeTransactions,
    today,
    settings,
  } = useHotelStore();
  const guestPortal = useGuestPortalStore();

  const [tab, setTab] = useState<HkTab>("turnover");
  const [query, setQuery] = useState("");
  const [conditionFilter, setConditionFilter] = useState("All");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<HousekeepingTask | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<HousekeepingTask | null>(null);

  // Lost & Found form
  const [lfRoom, setLfRoom] = useState(rooms[0]?.roomNumber ?? "101");
  const [lfItem, setLfItem] = useState("");
  const [lfNotes, setLfNotes] = useState("");

  // Engineering ticket form
  const [mtRoom, setMtRoom] = useState("");
  const [mtEquip, setMtEquip] = useState<MaintenanceTicket["equipment"]>("AC");
  const [mtIssue, setMtIssue] = useState("");
  const [mtCost, setMtCost] = useState("2500");
  const [mtBlocks, setMtBlocks] = useState(false);

  // Store transaction form
  const [stStore, setStStore] = useState<StoreName>("Main Store");
  const [stType, setStType] = useState<StoreTransaction["type"]>("GRN");
  const [stItemId, setStItemId] = useState(storeItems[0]?.id ?? "STR-1");
  const [stQty, setStQty] = useState("10");
  const [stRate, setStRate] = useState("150");
  const [stReason, setStReason] = useState("");

  const roomMap = useMemo(() => new Map(rooms.map((r) => [r.roomNumber, r])), [rooms]);

  const filteredTasks = useMemo(() => {
    const q = query.trim().toLowerCase();
    return housekeeping.filter((t) => {
      if (conditionFilter !== "All" && t.condition !== conditionFilter) return false;
      if (!q) return true;
      return (
        t.roomNumber.toLowerCase().includes(q) ||
        t.assignedStaff.toLowerCase().includes(q) ||
        t.notes.toLowerCase().includes(q)
      );
    });
  }, [conditionFilter, housekeeping, query]);

  const hkColumns: DataTableColumn<HousekeepingTask>[] = useMemo(
    () => [
      {
        key: "room",
        header: "Room & Shift",
        sortValue: (t) => t.roomNumber,
        render: (t) => (
          <div className="whitespace-nowrap">
            <div className="flex items-center gap-1.5">
              <p className="font-mono text-[14px] font-medium tabular-nums text-[#18181B]">
                Room {t.roomNumber}
              </p>
              {guestPortal.dndByRoom[t.roomNumber] ? (
                <StatusBadge label="DND" tone="red" />
              ) : null}
            </div>
            <p className="text-[14px] text-[#6B6A65]">
              {t.shift} · {t.linenStatus}
            </p>
          </div>
        ),
      },
      {
        key: "condition",
        header: "Condition",
        sortValue: (t) => t.condition,
        render: (t) => (
          <div className="flex flex-col items-start gap-1 whitespace-nowrap">
            <StatusBadge label={t.condition} />
            <span className="text-[13px] text-[#6B6A65]">
              Room: {roomMap.get(t.roomNumber)?.status ?? "Vacant Clean"}
            </span>
          </div>
        ),
      },
      {
        key: "checklist",
        header: "Inspection Checklist",
        render: (t) => (
          <div className="flex flex-wrap gap-1.5 text-[13px]">
            {(
              [
                { k: "bedMade", l: "Bed" },
                { k: "bathSanitized", l: "Bath" },
                { k: "minibarChecked", l: "Minibar" },
                { k: "amenitiesRestocked", l: "Amenities" },
              ] as const
            ).map((c) => (
              <button
                key={c.k}
                type="button"
                onClick={() =>
                  hotelActions.updateHousekeepingChecklist(t.id, {
                    ...t.checklist,
                    [c.k]: !t.checklist[c.k],
                  })
                }
                className={`inline-flex items-center gap-1.5 rounded border px-2.5 py-1 font-medium transition-colors ${
                  t.checklist[c.k]
                    ? "border-[#D5D2CA] bg-[#F8F7F4] text-[#18181B]"
                    : "border-[#E6E4DF] bg-white text-[#6B6A65] hover:border-[#D5D2CA]"
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    t.checklist[c.k] ? "bg-[#0F766E]" : "bg-[#D5D2CA]"
                  }`}
                  aria-hidden="true"
                />
                <span>{c.l}</span>
              </button>
            ))}
          </div>
        ),
      },
      {
        key: "staff",
        header: "Assigned & Priority",
        sortValue: (t) => t.assignedStaff,
        render: (t) => (
          <div>
            <p className="font-medium text-[#18181B]">{t.assignedStaff}</p>
            <div className="mt-0.5 flex items-center gap-2">
              <StatusBadge label={t.priority} />
              <span className="font-mono text-[13px] tabular-nums text-[#6B6A65]">
                {t.lastUpdated}
              </span>
            </div>
          </div>
        ),
      },
      {
        key: "actions",
        header: "Actions",
        align: "right",
        render: (t) => (
          <div className="flex items-center justify-end gap-1.5 whitespace-nowrap">
            {t.condition === "Dirty" ? (
              <button
                type="button"
                onClick={() => hotelActions.setHousekeepingCondition(t.id, "In-Progress")}
                className={compactActionButtonClass}
              >
                Start
              </button>
            ) : null}
            {t.condition !== "Inspected" ? (
              <button
                type="button"
                onClick={() => hotelActions.setHousekeepingCondition(t.id, "Inspected")}
                className={compactPrimaryActionClass}
              >
                Mark Ready
              </button>
            ) : null}
            {!t.minibarPosted && roomMap.get(t.roomNumber)?.status === "Occupied" ? (
              <button
                type="button"
                onClick={() =>
                  hotelActions.postMinibarToRoom(t.id, 1450, "Minibar Audit Consumption")
                }
                className={compactActionButtonClass}
              >
                Charge Minibar
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => {
                setEditingTask(t);
                setDrawerOpen(true);
              }}
              className={compactActionButtonClass}
            >
              Edit
            </button>
            <button
              type="button"
              onClick={() => setDeleteTarget(t)}
              aria-label={`Delete task for Room ${t.roomNumber}`}
              className={compactDangerActionClass}
            >
              <TrashIcon className="h-4 w-4 text-slate-400" />
            </button>
          </div>
        ),
      },
    ],
    [guestPortal.dndByRoom, roomMap],
  );

  function handleAddLostFound(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!lfItem.trim()) return;
    hotelActions.upsertLostFound({
      roomNumber: lfRoom,
      itemName: lfItem.trim(),
      foundBy: "Sabina Rai",
      foundDate: today,
      status: "Stored",
      notes: lfNotes.trim(),
    });
    setLfItem("");
    setLfNotes("");
  }

  function handleAddMaintenance(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!mtIssue.trim()) return;
    hotelActions.upsertMaintenanceTicket({
      roomNumber: mtRoom || undefined,
      equipment: mtEquip,
      issue: mtIssue.trim(),
      assignedStaff: "Dipendra Maharjan",
      priority: mtBlocks ? "Urgent" : "Normal",
      status: "Open",
      repairCostNpr: Number(mtCost) || 0,
      blocksRoom: mtBlocks,
    });
    setMtIssue("");
  }

  function handleAddStoreTx(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!stReason.trim()) return;
    hotelActions.recordStoreTransaction({
      type: stType,
      store: stStore,
      itemId: stItemId,
      qty: Number(stQty) || 1,
      unitRateNpr: Number(stRate) || 0,
      reason: stReason,
    });
    setStReason("");
  }

  return (
    <div className="grid grid-cols-1 gap-4">
      <SearchParamTabSync validTabs={HK_TABS} onSync={setTab} />
      <PageHeader
        title="Housekeeping, Repairs & Supplies"
        actions={
          tab === "turnover" ? (
            <button
              type="button"
              onClick={() => {
                setEditingTask(null);
                setDrawerOpen(true);
              }}
              className={primaryButtonClass}
            >
              <PlusIcon className="h-4 w-4" />
              Add Cleaning Task
            </button>
          ) : null
        }
      />

      <TabStrip
        tabs={[
          { key: "turnover", label: "Room Cleaning", badge: housekeeping.length },
          { key: "lostfound", label: "Lost & Found", badge: lostFound.length },
          { key: "engineering", label: "Repairs & Maintenance", badge: maintenanceTickets.length },
          { key: "stores", label: "Supplies & Stock", badge: storeItems.length },
        ]}
        activeKey={tab}
        onChange={setTab}
      />

      {tab === "turnover" ? (
        <>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-12">
            <SearchInput
              id="housekeeping-search"
              value={query}
              onChange={setQuery}
              placeholder="Search room #, staff, or notes..."
              ariaLabel="Search housekeeping tasks"
              className="sm:col-span-8"
            />
            <div className="sm:col-span-4">
              <select
                id="housekeeping-condition-filter"
                aria-label="Filter by condition"
                value={conditionFilter}
                onChange={(e) => setConditionFilter(e.target.value)}
                className={selectBaseClass}
              >
                <option value="All">All Conditions</option>
                <option value="Dirty">Dirty</option>
                <option value="In-Progress">In-Progress</option>
                <option value="Clean">Clean</option>
                <option value="Inspected">Inspected</option>
                <option value="Out of Order">Out of Order</option>
              </select>
            </div>
          </div>
          <DataTable
            data={filteredTasks}
            columns={hkColumns}
            getRowKey={(t) => t.id}
            defaultSortKey="priority"
            defaultSortDir="desc"
          />

          <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
            <section className="min-w-0 rounded-md border border-[#E6E4DF] bg-white p-4 xl:col-span-7">
              <h2 className="border-b border-[#E6E4DF] pb-2.5 text-[16.5px] font-semibold text-[#18181B]">
                Room Supplies &amp; Evening Setup{" "}
                <span className="font-mono text-[#6B6A65]">
                  ({guestPortal.amenityRequests.length})
                </span>
              </h2>
              <div className="divide-y divide-[#E6E4DF]">
                {guestPortal.amenityRequests.length === 0 ? (
                  <p className="py-4 text-[14.5px] text-[#6B6A65]">No room supply requests yet.</p>
                ) : (
                  guestPortal.amenityRequests.map((req) => (
                    <div
                      key={req.id}
                      className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-[14.5px] last:pb-0"
                    >
                      <div className="min-w-0">
                        <p className="font-medium text-[#18181B]">
                          <span className="font-mono">Rm {req.roomNumber}</span> · {req.itemsSummary}
                        </p>
                        <p className="text-[13px] text-[#6B6A65]">
                          <span className="font-mono">{req.preferredSlot}</span>
                          {req.turnDown ? " · + Evening setup" : ""} · {req.status}
                        </p>
                      </div>
                      <div className="flex gap-1.5">
                        {req.status === "Received" ? (
                          <button
                            type="button"
                            onClick={() => guestActions.updateAmenityStatus(req.id, "Assigned")}
                            className={compactActionButtonClass}
                          >
                            Assign
                          </button>
                        ) : null}
                        {req.status !== "Completed" ? (
                          <button
                            type="button"
                            onClick={() => guestActions.updateAmenityStatus(req.id, "Completed")}
                            className={compactPrimaryActionClass}
                          >
                            Done
                          </button>
                        ) : (
                          <StatusBadge label="Completed" tone="green" />
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </section>

            <section className="min-w-0 rounded-md border border-[#E6E4DF] bg-white p-4 xl:col-span-5">
              <h2 className="border-b border-[#E6E4DF] pb-2.5 text-[16.5px] font-semibold text-[#18181B]">
                Valet Laundry Pickups{" "}
                <span className="font-mono text-[#6B6A65]">
                  ({guestPortal.laundryRequests.length})
                </span>
              </h2>
              <div className="divide-y divide-[#E6E4DF]">
                {guestPortal.laundryRequests.length === 0 ? (
                  <p className="py-4 text-[14.5px] text-[#6B6A65]">No laundry pickups queued.</p>
                ) : (
                  guestPortal.laundryRequests.map((lnd) => (
                    <div
                      key={lnd.id}
                      className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-[14.5px] last:pb-0"
                    >
                      <div className="min-w-0">
                        <p className="font-medium text-[#18181B]">
                          <span className="font-mono">Rm {lnd.roomNumber}</span> · {lnd.speed} (
                          <span className="font-mono">{lnd.pickupTime}</span>)
                        </p>
                        <p className="font-mono text-[13px] tabular-nums text-[#6B6A65]">
                          Rs. {lnd.totalNpr} · {lnd.status}
                        </p>
                      </div>
                      <div className="flex gap-1.5">
                        {lnd.status === "Pickup Scheduled" ? (
                          <button
                            type="button"
                            onClick={() => guestActions.updateLaundryStatus(lnd.id, "Washing")}
                            className={compactActionButtonClass}
                          >
                            Washing
                          </button>
                        ) : null}
                        {lnd.status !== "Returned" ? (
                          <button
                            type="button"
                            onClick={() => guestActions.updateLaundryStatus(lnd.id, "Returned")}
                            className={compactPrimaryActionClass}
                          >
                            Returned
                          </button>
                        ) : (
                          <StatusBadge label="Returned" tone="green" />
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </section>
          </div>
        </>
      ) : null}

      {tab === "lostfound" ? (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
          <div className="min-w-0 space-y-4 xl:col-span-8">
            {guestPortal.lostFoundClaims.length > 0 ? (
              <section className="rounded-md border border-[#E6E4DF] border-l-2 border-l-[#D97706] bg-white p-4">
                <h2 className="border-b border-[#E6E4DF] pb-2.5 text-[16.5px] font-semibold text-[#18181B]">
                  Guest Missing Item Claims{" "}
                  <span className="font-mono text-[#6B6A65]">
                    ({guestPortal.lostFoundClaims.length})
                  </span>
                </h2>
                <div className="divide-y divide-[#E6E4DF]">
                  {guestPortal.lostFoundClaims.map((claim) => (
                    <div
                      key={claim.id}
                      className="flex flex-wrap items-center justify-between gap-3 py-2.5 last:pb-0"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[14px] font-medium text-[#18181B]">
                            {claim.itemDescription}
                          </span>
                          <StatusBadge
                            label={claim.status}
                            tone={
                              claim.status === "Returned" || claim.status === "Shipped"
                                ? "green"
                                : claim.status === "Found & Stored"
                                  ? "blue"
                                  : "amber"
                            }
                          />
                        </div>
                        <p className="mt-0.5 text-[14px] text-[#52525B]">
                          Last seen: {claim.lastSeenLocation} · {claim.deliveryPreference}
                          {claim.courierAddress ? ` (${claim.courierAddress})` : ""}
                          {claim.photoName ? ` · Photo: ${claim.photoName}` : ""}
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {claim.status === "Logged" ? (
                          <button
                            type="button"
                            onClick={() =>
                              guestActions.updateLostFoundClaimStatus(claim.id, "Found & Stored")
                            }
                            className={compactActionButtonClass}
                          >
                            Mark Found
                          </button>
                        ) : null}
                        {claim.status !== "Shipped" &&
                        claim.deliveryPreference === "Courier Shipping" ? (
                          <button
                            type="button"
                            onClick={() =>
                              guestActions.updateLostFoundClaimStatus(claim.id, "Shipped")
                            }
                            className={compactPrimaryActionClass}
                          >
                            Mark Shipped
                          </button>
                        ) : null}
                        {claim.status !== "Returned" ? (
                          <button
                            type="button"
                            onClick={() =>
                              guestActions.updateLostFoundClaimStatus(claim.id, "Returned")
                            }
                            className={compactPrimaryActionClass}
                          >
                            Returned
                          </button>
                        ) : null}
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            ) : null}

            <section className="rounded-md border border-[#E6E4DF] bg-white p-4">
              <h2 className="border-b border-[#E6E4DF] pb-2.5 text-[16.5px] font-semibold text-[#18181B]">
                Lost &amp; Found Register
              </h2>
              <div className="divide-y divide-[#E6E4DF]">
                {lostFound.map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-wrap items-center justify-between gap-3 py-2.5 last:pb-0"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[14.5px] font-medium text-[#18181B]">
                          Rm {item.roomNumber}
                        </span>
                        <span className="text-[14px] font-medium text-[#18181B]">{item.itemName}</span>
                        <StatusBadge label={item.status} />
                      </div>
                      <p className="text-[14px] text-[#6B6A65]">
                        Found by {item.foundBy} on{" "}
                        <span className="font-mono tabular-nums">{item.foundDate}</span> · {item.notes}
                      </p>
                    </div>
                    <div className="flex gap-1.5">
                      {item.status === "Stored" ? (
                        <button
                          type="button"
                          onClick={() => {
                            hotelActions.upsertLostFound({ ...item, status: "Claimed" });
                            guestActions.syncLostFoundClaimStatus(item.itemName, "Claimed");
                          }}
                          className={compactPrimaryActionClass}
                        >
                          Mark Claimed
                        </button>
                      ) : null}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>

          <section className="min-w-0 rounded-md border border-[#E6E4DF] bg-white p-4 xl:col-span-4">
            <h2 className="border-b border-[#E6E4DF] pb-2.5 text-[16.5px] font-semibold text-[#18181B]">
              Add Lost Item
            </h2>
            <form onSubmit={handleAddLostFound} className="mt-3 grid grid-cols-1 gap-3">
              <FormField label="Room #">
                <select
                  value={lfRoom}
                  onChange={(e) => setLfRoom(e.target.value)}
                  className={controlBaseClass}
                >
                  {sortRoomsByNumber(rooms).map((r) => (
                    <option key={r.id} value={r.roomNumber}>
                      Room {r.roomNumber}
                    </option>
                  ))}
                </select>
              </FormField>
              <FormField label="Item Description" required>
                <input
                  type="text"
                  required
                  value={lfItem}
                  onChange={(e) => setLfItem(e.target.value)}
                  placeholder="Passport pouch / Charger / Watch"
                  className={controlBaseClass}
                />
              </FormField>
              <FormField label="Storage Location Notes">
                <input
                  type="text"
                  value={lfNotes}
                  onChange={(e) => setLfNotes(e.target.value)}
                  placeholder="Front desk locker #"
                  className={controlBaseClass}
                />
              </FormField>
              <button type="submit" className={primaryButtonClass}>
                Record Item
              </button>
            </form>
          </section>
        </div>
      ) : null}

      {tab === "engineering" ? (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
          <section className="min-w-0 rounded-md border border-[#E6E4DF] bg-white p-4 xl:col-span-8">
            <h2 className="border-b border-[#E6E4DF] pb-2.5 text-[16.5px] font-semibold text-[#18181B]">
              Open &amp; Completed Repair Requests
            </h2>
            <div className="divide-y divide-[#E6E4DF]">
              {maintenanceTickets.map((mt) => (
                <div
                  key={mt.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-2.5 last:pb-0"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[14px] font-medium text-[#6B6A65]">
                        {mt.id}
                      </span>
                      <span className="text-[14px] font-medium text-[#18181B]">
                        {mt.equipment}
                        {mt.roomNumber ? (
                          <span className="font-mono"> · Rm {mt.roomNumber}</span>
                        ) : null}
                      </span>
                      <StatusBadge label={mt.status} />
                      {mt.blocksRoom ? <StatusBadge label="Out of Order" /> : null}
                    </div>
                    <p className="mt-0.5 text-[14.5px] text-[#52525B]">{mt.issue}</p>
                    <p className="font-mono text-[13.5px] text-[#6B6A65]">
                      Cost: {formatMoneyFromNpr(mt.repairCostNpr, settings.currency, settings.nrbRates)} ·{" "}
                      {mt.assignedStaff}
                    </p>
                  </div>
                  {mt.status !== "Resolved" ? (
                    <button
                      type="button"
                      onClick={() =>
                        hotelActions.upsertMaintenanceTicket({
                          ...mt,
                          status: "Resolved",
                        })
                      }
                      className={compactPrimaryActionClass}
                    >
                      Mark Resolved
                    </button>
                  ) : null}
                </div>
              ))}
            </div>
          </section>

          <section className="min-w-0 rounded-md border border-[#E6E4DF] bg-white p-4 xl:col-span-4">
            <h2 className="border-b border-[#E6E4DF] pb-2.5 text-[16.5px] font-semibold text-[#18181B]">
              Report Repair
            </h2>
            <form onSubmit={handleAddMaintenance} className="mt-3 grid grid-cols-1 gap-3">
              <FormField label="Linked Room (optional)">
                <select
                  value={mtRoom}
                  onChange={(e) => setMtRoom(e.target.value)}
                  className={controlBaseClass}
                >
                  <option value="">Common Area / Utility</option>
                  {sortRoomsByNumber(rooms).map((r) => (
                    <option key={r.id} value={r.roomNumber}>
                      Room {r.roomNumber}
                    </option>
                  ))}
                </select>
              </FormField>
              <FormField label="Equipment">
                <select
                  value={mtEquip}
                  onChange={(e) =>
                    setMtEquip(e.target.value as MaintenanceTicket["equipment"])
                  }
                  className={controlBaseClass}
                >
                  <option value="AC">AC</option>
                  <option value="Geyser">Geyser</option>
                  <option value="Generator">Generator</option>
                  <option value="Elevator">Elevator</option>
                  <option value="Pool Pump">Pool Pump</option>
                  <option value="Plumbing/Other">Plumbing / Other</option>
                </select>
              </FormField>
              <FormField label="Issue Description" required>
                <input
                  type="text"
                  required
                  value={mtIssue}
                  onChange={(e) => setMtIssue(e.target.value)}
                  className={controlBaseClass}
                />
              </FormField>
              <FormField label="Estimated Repair Cost (NPR)">
                <input
                  type="number"
                  min={0}
                  value={mtCost}
                  onChange={(e) => setMtCost(e.target.value)}
                  className={`${controlBaseClass} font-mono`}
                />
              </FormField>
              <label className="flex items-center gap-2 text-[14px] font-medium text-[#B91C1C]">
                <input
                  type="checkbox"
                  checked={mtBlocks}
                  onChange={(e) => setMtBlocks(e.target.checked)}
                  className="h-4 w-4 accent-[#DC2626]"
                />
                Block room from booking sites
              </label>
              <button type="submit" className={primaryButtonClass}>
                Submit Repair Ticket
              </button>
            </form>
          </section>
        </div>
      ) : null}

      {tab === "stores" ? (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
          <section className="min-w-0 space-y-4 xl:col-span-8">
            <div className="overflow-hidden rounded-md border border-[#E6E4DF] bg-white">
              <div className="border-b border-[#E6E4DF] px-4 py-3">
                <h2 className="text-[16.5px] font-semibold text-[#18181B]">
                  Supplies &amp; Stock Check
                </h2>
              </div>
              <div className="w-full overflow-x-auto">
                <table className="w-full min-w-[600px] border-collapse text-left text-[14px] tabular-nums">
                  <thead>
                    <tr className="border-b border-[#E6E4DF] bg-white text-[13px] font-medium uppercase tracking-wider text-[#6B6A65]">
                      <th className="px-3.5 py-2.5">Item &amp; Store</th>
                      <th className="px-3.5 py-2.5 text-right">Actual</th>
                      <th className="px-3.5 py-2.5 text-right">Expected</th>
                      <th className="px-3.5 py-2.5 text-right">Variance</th>
                      <th className="px-3.5 py-2.5 text-right">Last Price</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E6E4DF]">
                    {storeItems.map((si) => {
                      const variance = Number((si.currentStock - si.theoreticalStock).toFixed(2));
                      const rateSpike = si.lastUnitRateNpr > si.previousUnitRateNpr * 1.1;
                      return (
                        <tr key={si.id} className="hover:bg-white">
                          <td className="px-3.5 py-2.5">
                            <p className="font-medium text-[#18181B]">{si.name}</p>
                            <p className="text-[13.5px] text-[#6B6A65]">
                              {si.store} · {si.vendorName}
                            </p>
                          </td>
                          <td className="px-3.5 py-2.5 text-right font-mono font-medium">
                            {si.currentStock} {si.unit}
                          </td>
                          <td className="px-3.5 py-2.5 text-right font-mono text-[#6B6A65]">
                            {si.theoreticalStock} {si.unit}
                          </td>
                          <td
                            className={`px-3.5 py-2.5 text-right font-mono font-medium ${
                              variance < 0 ? "text-[#DC2626]" : "text-[#0F766E]"
                            }`}
                          >
                            {variance} {si.unit}
                          </td>
                          <td className="px-3.5 py-2.5 text-right font-mono">
                            Rs. {si.lastUnitRateNpr}
                            {rateSpike ? (
                              <span className="ml-2 inline-flex items-center gap-1 font-sans text-[13px] font-medium text-[#DC2626]">
                                <span className="h-1.5 w-1.5 rounded-full bg-[#DC2626]" />
                                Spike
                              </span>
                            ) : null}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="rounded-md border border-[#E6E4DF] bg-white p-4">
              <h3 className="border-b border-[#E6E4DF] pb-2 text-[15.5px] font-medium text-[#18181B]">
                Recent Stock Changes
              </h3>
              <div className="divide-y divide-[#E6E4DF]">
                {storeTransactions.slice(0, 6).map((tx) => (
                  <div key={tx.id} className="flex flex-wrap justify-between gap-2 py-2.5 text-[14.5px] last:pb-0">
                    <div>
                      <span className="font-mono font-medium text-[#18181B]">{tx.type}</span> ·{" "}
                      <span className="font-medium">{tx.itemName}</span> (
                      <span className="font-mono">{tx.qty}</span>) ·{" "}
                      <span className="text-[#6B6A65]">{tx.reason}</span>
                      {tx.rateAlert ? (
                        <span className="ml-2 inline-flex items-center gap-1 text-[13px] font-medium text-[#B45309]">
                          <span className="h-1.5 w-1.5 rounded-full bg-[#D97706]" />
                          Price Increase
                        </span>
                      ) : null}
                    </div>
                    <span className="font-mono text-[#6B6A65]">{tx.date}</span>
                  </div>
                ))}
              </div>
            </div>
          </section>

          <section className="min-w-0 rounded-md border border-[#E6E4DF] bg-white p-4 xl:col-span-4">
            <h2 className="border-b border-[#E6E4DF] pb-2.5 text-[16.5px] font-semibold text-[#18181B]">
              Update Supply Stock
            </h2>
            <form onSubmit={handleAddStoreTx} className="mt-3 grid grid-cols-1 gap-3">
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <FormField label="Entry Type">
                  <select
                    value={stType}
                    onChange={(e) => setStType(e.target.value as StoreTransaction["type"])}
                    className={controlBaseClass}
                  >
                    <option value="GRN">Stock Received (GRN)</option>
                    <option value="PO">Purchase Order (PO)</option>
                    <option value="Issue">Given to Staff</option>
                    <option value="Return">Returned to Store</option>
                    <option value="Wastage">Damaged / Wasted</option>
                  </select>
                </FormField>
                <FormField label="Storage Department">
                  <select
                    value={stStore}
                    onChange={(e) => setStStore(e.target.value as StoreName)}
                    className={controlBaseClass}
                  >
                    <option value="Main Store">Main Store</option>
                    <option value="Kitchen">Kitchen</option>
                    <option value="Bar">Bar</option>
                    <option value="Housekeeping">Housekeeping</option>
                    <option value="Engineering">Engineering</option>
                  </select>
                </FormField>
              </div>
              <FormField label="Inventory Item">
                <select
                  value={stItemId}
                  onChange={(e) => setStItemId(e.target.value)}
                  className={controlBaseClass}
                >
                  {storeItems.map((si) => (
                    <option key={si.id} value={si.id}>
                      {si.name} ({si.store} · {si.currentStock} {si.unit})
                    </option>
                  ))}
                </select>
              </FormField>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <FormField label="Quantity">
                  <input
                    type="number"
                    min={0.1}
                    step="0.1"
                    value={stQty}
                    onChange={(e) => setStQty(e.target.value)}
                    className={`${controlBaseClass} font-mono`}
                  />
                </FormField>
                <FormField label="Unit Rate (NPR)">
                  <input
                    type="number"
                    min={0}
                    value={stRate}
                    onChange={(e) => setStRate(e.target.value)}
                    className={`${controlBaseClass} font-mono`}
                  />
                </FormField>
              </div>
              <FormField label="Reason / Bill Ref" required>
                <input
                  type="text"
                  required
                  value={stReason}
                  onChange={(e) => setStReason(e.target.value)}
                  placeholder="Bill # or spoilage reason"
                  className={controlBaseClass}
                />
              </FormField>
              <button type="submit" className={primaryButtonClass}>
                Save Stock Entry
              </button>
            </form>
          </section>
        </div>
      ) : null}

      <SlideOver
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title={editingTask ? `Room ${editingTask.roomNumber} Cleaning` : "Add Cleaning Task"}
        size="md"
      >
        {drawerOpen ? (
          <HousekeepingForm
            key={editingTask?.id ?? "new-hk"}
            task={editingTask}
            onClose={() => setDrawerOpen(false)}
          />
        ) : null}
      </SlideOver>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Remove Queue Item"
        message={deleteTarget ? `Remove Room ${deleteTarget.roomNumber} task?` : ""}
        confirmLabel="Remove"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) hotelActions.deleteHousekeepingTask(deleteTarget.id);
          setDeleteTarget(null);
        }}
      />
    </div>
  );
}

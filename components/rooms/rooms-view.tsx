"use client";

import { useMemo, useState } from "react";
import { PlusIcon, TrashIcon } from "@/components/icons";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import {
  compactActionButtonClass,
  compactDangerActionClass,
  compactSelectClass,
  primaryButtonClass,
  SearchInput,
  selectBaseClass,
} from "@/components/ui/form-field";
import { PageHeader } from "@/components/ui/page-header";
import { useGuestPortalStore } from "@/lib/guest-store";
import { hotelActions, useHotelStore } from "@/lib/hotel-store";
import { sortRoomsByNumber } from "@/lib/hotel-utils";
import type { Room, RoomCategory, RoomStatus } from "@/lib/types";
import { RoomDrawer } from "./room-drawer";

const ROOM_CATEGORY_IMAGES: Record<RoomCategory, readonly string[]> = {
  Garden: [
    "https://images.unsplash.com/photo-1618773928121-c32242e63f39?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1611892440504-42a792e24d32?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1595576508898-0ad5c879a061?auto=format&fit=crop&w=1200&q=80",
  ],
  "Farm View": [
    "https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1611892440504-42a792e24d32?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1571896349842-33c89424de2d?auto=format&fit=crop&w=1200&q=80",
  ],
  Family: [
    "https://images.unsplash.com/photo-1578683010236-d716f9a3f461?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1566665797739-1674de7a421a?auto=format&fit=crop&w=1200&q=80",
  ],
};

function getRoomImage(room: Room, index: number): string {
  const pool = ROOM_CATEGORY_IMAGES[room.category] ?? ROOM_CATEGORY_IMAGES.Garden;
  const numericSeed = Number.parseInt(room.roomNumber.replace(/\D/g, ""), 10);
  const idx = Number.isFinite(numericSeed) ? numericSeed % pool.length : index % pool.length;
  return pool[idx] ?? pool[0];
}

function getRoomStatusDot(status: RoomStatus): { label: string; dotClass: string; textClass: string } {
  switch (status) {
    case "Occupied":
      return { label: "Occupied", dotClass: "bg-[#2563EB]", textClass: "text-[#18181B]" };
    case "Vacant Dirty":
      return { label: "Dirty", dotClass: "bg-[#D97706]", textClass: "text-[#92400E]" };
    case "Out of Order":
      return { label: "Out of Order", dotClass: "bg-[#DC2626]", textClass: "text-[#B91C1C]" };
    case "Inspected":
    case "Vacant Clean":
      return { label: "Available", dotClass: "bg-[#0F766E]", textClass: "text-[#18181B]" };
  }
}

export function RoomsView() {
  const { rooms, bookings } = useHotelStore();
  const guestPortal = useGuestPortalStore();

  const [query, setQuery] = useState("");
  const [floorFilter, setFloorFilter] = useState("All");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingRoom, setEditingRoom] = useState<Room | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Room | null>(null);

  const floorOptions = useMemo(
    () => Array.from(new Set(rooms.map((r) => r.floor))).sort((a, b) => a - b),
    [rooms],
  );

  const occupantByRoom = useMemo(() => {
    const map = new Map<string, string>();
    for (const b of bookings) {
      if (b.bookingStatus === "Checked-In" && !map.has(b.roomNumber)) {
        map.set(b.roomNumber, b.guestName);
      }
    }
    return map;
  }, [bookings]);

  const sortedRooms = useMemo(() => sortRoomsByNumber(rooms), [rooms]);

  const filteredRooms = useMemo(() => {
    const q = query.trim().toLowerCase();
    return sortedRooms.filter((r) => {
      if (floorFilter !== "All" && String(r.floor) !== floorFilter) return false;
      if (categoryFilter !== "All" && r.category !== categoryFilter) return false;
      if (statusFilter !== "All" && r.status !== statusFilter) return false;
      if (!q) return true;
      const occupant = occupantByRoom.get(r.roomNumber) ?? "";
      return (
        r.roomNumber.toLowerCase().includes(q) ||
        r.bedType.toLowerCase().includes(q) ||
        r.category.toLowerCase().includes(q) ||
        occupant.toLowerCase().includes(q) ||
        r.amenities.some((a) => a.toLowerCase().includes(q))
      );
    });
  }, [categoryFilter, floorFilter, occupantByRoom, query, sortedRooms, statusFilter]);

  return (
    <div className="grid grid-cols-1 gap-5">
      <PageHeader
        title="Rooms"
        description={`${filteredRooms.length} of ${rooms.length} rooms shown`}
        actions={
          <button
            type="button"
            onClick={() => {
              setEditingRoom(null);
              setDrawerOpen(true);
            }}
            className={primaryButtonClass}
          >
            <PlusIcon className="h-4 w-4" />
            Add Room
          </button>
        }
      />

      {/* Search & Filters */}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-12">
        <SearchInput
          id="rooms-search"
          value={query}
          onChange={setQuery}
          placeholder="Search room #, guest, bed type, or amenity..."
          ariaLabel="Search rooms"
          className="sm:col-span-2 lg:col-span-5"
        />
        <div className="lg:col-span-2">
          <select
            id="rooms-floor-filter"
            aria-label="Filter by floor"
            value={floorFilter}
            onChange={(e) => setFloorFilter(e.target.value)}
            className={selectBaseClass}
          >
            <option value="All">All Floors</option>
            {floorOptions.map((f) => (
              <option key={f} value={String(f)}>
                Floor {f}
              </option>
            ))}
          </select>
        </div>
        <div className="lg:col-span-2">
          <select
            id="rooms-category-filter"
            aria-label="Filter by category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className={selectBaseClass}
          >
            <option value="All">All Categories</option>
            <option value="Garden">Garden Rooms</option>
            <option value="Farm View">Farm View Suites</option>
            <option value="Family">Family Stays</option>
          </select>
        </div>
        <div className="lg:col-span-3">
          <select
            id="rooms-status-filter"
            aria-label="Filter by live status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className={selectBaseClass}
          >
            <option value="All">All Statuses</option>
            <option value="Vacant Clean">Available (Vacant Clean)</option>
            <option value="Inspected">Available (Inspected)</option>
            <option value="Occupied">Occupied</option>
            <option value="Vacant Dirty">Dirty</option>
            <option value="Out of Order">Out of Order</option>
          </select>
        </div>
      </div>

      {/* Room Cards Grid */}
      {filteredRooms.length > 0 ? (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filteredRooms.map((r, index) => {
            const statusDot = getRoomStatusDot(r.status);
            const occupiedBy =
              r.status === "Occupied" ? occupantByRoom.get(r.roomNumber) : undefined;
            const isDirty = r.status === "Vacant Dirty";
            const isDnd = Boolean(guestPortal.dndByRoom[r.roomNumber]);

            return (
              <article
                key={r.id}
                className="flex flex-col overflow-hidden rounded-md border border-[#E6E4DF] bg-white"
              >
                <div className="aspect-[16/10] w-full overflow-hidden bg-[#F8F7F4]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={getRoomImage(r, index)}
                    alt={`Room ${r.roomNumber} · ${r.category}`}
                    className="h-full w-full object-cover"
                  />
                </div>

                <div className="flex flex-1 flex-col justify-between p-4">
                  <div>
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <h2 className="text-[16.5px] font-semibold leading-snug text-[#18181B]">
                        <span className="font-mono tabular-nums">Room {r.roomNumber}</span> · {r.category}
                      </h2>
                      <div className="flex shrink-0 items-center gap-2.5">
                        {isDnd ? (
                          <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#B91C1C]">
                            <span className="h-1.5 w-1.5 rounded-full bg-[#DC2626]" aria-hidden="true" />
                            DND
                          </span>
                        ) : null}
                        <span className={`inline-flex items-center gap-1.5 text-[13.5px] font-medium ${statusDot.textClass}`}>
                          <span className={`h-1.5 w-1.5 rounded-full ${statusDot.dotClass}`} aria-hidden="true" />
                          {statusDot.label}
                        </span>
                      </div>
                    </div>

                    <p className="mt-1 text-[14px] text-[#6B6A65]">
                      Floor {r.floor} · {r.bedType} · Up to {r.maxGuests} guests
                    </p>

                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {r.amenities.slice(0, 5).map((amenity) => (
                        <span
                          key={amenity}
                          className="rounded border border-[#E6E4DF] bg-[#F8F7F4] px-2 py-0.5 text-[13px] font-medium text-[#18181B]"
                        >
                          {amenity}
                        </span>
                      ))}
                      {r.amenities.length > 5 ? (
                        <span className="rounded border border-[#E6E4DF] bg-white px-2 py-0.5 font-mono text-[13px] text-[#6B6A65]">
                          +{r.amenities.length - 5}
                        </span>
                      ) : null}
                    </div>

                    {r.status === "Occupied" ? (
                      <div className="mt-3 border-l-2 border-l-[#2563EB] py-0.5 pl-2.5 text-[14px] text-[#18181B]">
                        <span className="text-[#6B6A65]">Occupied by </span>
                        <strong className="font-semibold text-[#18181B]">
                          {occupiedBy ?? "In-house guest"}
                        </strong>
                      </div>
                    ) : isDirty ? (
                      <div className="mt-3 border-l-2 border-l-[#D97706] py-0.5 pl-2.5 text-[14px] font-medium text-[#92400E]">
                        Dirty — Needs housekeeping
                      </div>
                    ) : null}
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#E6E4DF] pt-3">
                    <select
                      id={`room-status-${r.roomNumber}`}
                      aria-label={`Change status for room ${r.roomNumber}`}
                      value={r.status}
                      onChange={(e) =>
                        hotelActions.setRoomStatus(r.roomNumber, e.target.value as RoomStatus)
                      }
                      className={`${compactSelectClass} min-w-0 flex-1`}
                    >
                      <option value="Vacant Clean">Available (Clean)</option>
                      <option value="Inspected">Available (Inspected)</option>
                      <option value="Occupied">Occupied</option>
                      <option value="Vacant Dirty">Dirty</option>
                      <option value="Out of Order">Out of Order</option>
                    </select>

                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingRoom(r);
                          setDrawerOpen(true);
                        }}
                        className={compactActionButtonClass}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(r)}
                        aria-label={`Delete Room ${r.roomNumber}`}
                        className={compactDangerActionClass}
                      >
                        <TrashIcon className="h-4 w-4 text-[#6B6A65]" />
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="rounded-md border border-[#E6E4DF] bg-white p-8 text-center">
          <p className="text-[16.5px] font-semibold text-[#18181B]">
            No rooms match your filter
          </p>
          <p className="mt-1 text-[14.5px] text-[#6B6A65]">
            Reset search or filter options to view all rooms.
          </p>
        </div>
      )}

      <RoomDrawer
        open={drawerOpen}
        room={editingRoom}
        onClose={() => setDrawerOpen(false)}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Room"
        message={
          deleteTarget
            ? `Remove Room ${deleteTarget.roomNumber} (${deleteTarget.category}) from inventory?`
            : ""
        }
        confirmLabel="Delete Room"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) hotelActions.deleteRoom(deleteTarget.id);
          setDeleteTarget(null);
        }}
      />
    </div>
  );
}

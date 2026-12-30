"use client";

import { useMemo, useState } from "react";
import { StaffShell } from "@/components/staff/staff-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { controlBaseClass, NoticeBanner, SearchInput, TabStrip } from "@/components/ui/form-field";
import { Sheet } from "@/components/ui/sheet";
import { hotelActions, useHotelStore } from "@/lib/hotel-store";
import { sortRoomsByNumber } from "@/lib/hotel-utils";
import type { HousekeepingTask, Room } from "@/lib/types";

type CleanerTab = "dirty" | "all";

export default function RoomCleanersDashboardPage() {
  const { rooms, housekeeping, auditLogs } = useHotelStore();
  const [tab, setTab] = useState<CleanerTab>("dirty");
  const [query, setQuery] = useState("");
  const [notesByRoom, setNotesByRoom] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState("");

  const [logRoom, setLogRoom] = useState<Room | null>(null);

  const taskByRoom = useMemo(() => {
    const map = new Map<string, HousekeepingTask>();
    for (const task of housekeeping) {
      map.set(task.roomNumber, task);
    }
    return map;
  }, [housekeeping]);

  const sortedRooms = useMemo(() => sortRoomsByNumber(rooms), [rooms]);

  function roomNeedsCleaning(room: Room): boolean {
    const task = taskByRoom.get(room.roomNumber);
    if (task) {
      return task.condition === "Dirty" || task.condition === "In-Progress";
    }
    return room.status === "Vacant Dirty";
  }

  function toggleCleaning(room: Room, needsCleaning: boolean) {
    const existingTask = taskByRoom.get(room.roomNumber);
    const customNote = (notesByRoom[room.id] ?? "").trim();
    const nextNotes =
      customNote ||
      (needsCleaning ? "Flagged for cleaning" : "Cleaned & inspected");

    hotelActions.upsertHousekeepingTask({
      id: existingTask?.id,
      roomNumber: room.roomNumber,
      condition: needsCleaning ? "Dirty" : "Clean",
      assignedStaff: existingTask?.assignedStaff ?? "Sabina Rai",
      shift: existingTask?.shift ?? "Morning",
      priority: existingTask?.priority ?? "Normal",
      linenStatus: needsCleaning ? existingTask?.linenStatus ?? "In Laundry" : "Fresh",
      checklist: existingTask?.checklist ?? {
        bedMade: !needsCleaning,
        bathSanitized: !needsCleaning,
        minibarChecked: !needsCleaning,
        amenitiesRestocked: !needsCleaning,
      },
      minibarPosted: existingTask?.minibarPosted ?? false,
      notes: nextNotes,
    });

    setNotice(
      needsCleaning
        ? `Room ${room.roomNumber} flagged for cleaning.`
        : `Room ${room.roomNumber} marked as cleaned.`,
    );
  }

  const dirtyRooms = useMemo(
    () => sortedRooms.filter((r) => roomNeedsCleaning(r)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [sortedRooms, taskByRoom],
  );
  const cleanRooms = useMemo(
    () => sortedRooms.filter((r) => !roomNeedsCleaning(r)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [sortedRooms, taskByRoom],
  );
  const occupiedCount = useMemo(
    () => sortedRooms.filter((r) => r.status === "Occupied").length,
    [sortedRooms],
  );

  const filteredRooms = useMemo(() => {
    const base = tab === "dirty" ? dirtyRooms : sortedRooms;
    const q = query.trim().toLowerCase();
    if (!q) return base;
    return base.filter(
      (r) =>
        r.roomNumber.toLowerCase().includes(q) ||
        r.category.toLowerCase().includes(q) ||
        r.bedType.toLowerCase().includes(q),
    );
  }, [dirtyRooms, query, sortedRooms, tab]);

  const roomLogs = useMemo(() => {
    if (!logRoom) return [];
    const task = taskByRoom.get(logRoom.roomNumber);
    const matchingAudit = auditLogs
      .filter(
        (a) =>
          a.module === "Housekeeping" &&
          a.detail.includes(`Room ${logRoom.roomNumber}`),
      )
      .slice(0, 10)
      .map((a) => ({
        id: a.id,
        actor: a.userName,
        time: a.timestamp,
        notes: a.detail,
      }));

    if (matchingAudit.length > 0) return matchingAudit;
    if (task) {
      return [
        {
          id: task.id,
          actor: task.assignedStaff,
          time: task.lastUpdated,
          notes: `${task.condition} · ${task.notes}`,
        },
      ];
    }
    return [];
  }, [auditLogs, logRoom, taskByRoom]);

  return (
    <StaffShell
      role="room_cleaners"
      title="Room Cleaning Panel"
      subtitle="Check rooms marked for housekeeping, record notes, and inspect cleaning logs."
      onRefresh={() => setNotice("Housekeeping status refreshed.")}
    >
      {notice ? <NoticeBanner message={notice} onDismiss={() => setNotice("")} /> : null}

      {/* Compact Horizontal KPI Strip */}
      <section className="grid grid-cols-2 divide-x divide-y divide-[#E6E4DF] overflow-hidden rounded-md border border-[#E6E4DF] bg-white sm:grid-cols-4 sm:divide-y-0">
        {[
          { label: "Needs Cleaning", value: dirtyRooms.length },
          { label: "Clean & Ready", value: cleanRooms.length },
          { label: "Occupied", value: occupiedCount },
          { label: "Total Rooms", value: sortedRooms.length },
        ].map((metric) => (
          <div key={metric.label} className="px-4 py-3">
            <p className="text-[12.5px] font-medium text-[#6B6A65]">{metric.label}</p>
            <p className="mt-1 font-mono text-[22px] font-semibold tabular-nums text-[#18181B]">
              {metric.value}
            </p>
          </div>
        ))}
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <TabStrip
          tabs={[
            { key: "dirty", label: "Needs Cleaning", badge: dirtyRooms.length },
            { key: "all", label: "All Rooms", badge: sortedRooms.length },
          ]}
          activeKey={tab}
          onChange={setTab}
        />

        <SearchInput
          id="cleaner-room-search"
          value={query}
          onChange={setQuery}
          placeholder="Search room #, bed type, or category..."
          ariaLabel="Search rooms"
          className="w-full sm:w-64"
        />
      </div>

      {filteredRooms.length === 0 ? (
        <div className="rounded-md border border-[#E6E4DF] bg-white p-8 text-center text-[13.5px] text-[#6B6A65]">
          {tab === "dirty"
            ? "All rooms are clean right now."
            : "No rooms match your filter."}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
          {filteredRooms.map((room) => {
            const task = taskByRoom.get(room.roomNumber);
            const needsCleaning = roomNeedsCleaning(room);
            return (
              <article
                key={room.id}
                className="flex flex-col justify-between gap-3 rounded-md border border-[#E6E4DF] bg-white p-4"
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="text-[15.5px] font-semibold text-[#18181B]">
                        <span className="font-mono">Room {room.roomNumber}</span> ·{" "}
                        {room.category} Room
                      </p>
                      <p className="text-[12.5px] text-[#6B6A65]">
                        Floor {room.floor} · {room.bedType} · Max {room.maxGuests} guests
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant={needsCleaning ? "warning" : "teal"}>
                        {needsCleaning ? "Needs Cleaning" : "Clean"}
                      </Badge>
                      <Badge variant="muted">{room.status}</Badge>
                    </div>
                  </div>

                  {task?.notes || task?.lastUpdated ? (
                    <p className="rounded border border-[#E6E4DF] bg-[#F8F7F4] px-2.5 py-1.5 text-[12px] text-[#6B6A65]">
                      {task.notes ? `${task.notes} ` : ""}
                      {task.lastUpdated ? `· Updated ${task.lastUpdated}` : ""}
                    </p>
                  ) : null}
                </div>

                <div className="space-y-2 border-t border-[#E6E4DF] pt-3">
                  <input
                    type="text"
                    value={notesByRoom[room.id] ?? ""}
                    onChange={(e) =>
                      setNotesByRoom((prev) => ({ ...prev, [room.id]: e.target.value }))
                    }
                    placeholder="Cleaning note (e.g. Fresh linen, minibar checked)..."
                    aria-label={`Cleaning note for Room ${room.roomNumber}`}
                    className={controlBaseClass}
                  />
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() => setLogRoom(room)}
                    >
                      Cleaning Logs
                    </Button>
                    {needsCleaning ? (
                      <Button
                        type="button"
                        variant="primary"
                        onClick={() => toggleCleaning(room, false)}
                      >
                        Mark Cleaned
                      </Button>
                    ) : (
                      <Button
                        type="button"
                        variant="secondary"
                        onClick={() => toggleCleaning(room, true)}
                      >
                        Flag Needs Cleaning
                      </Button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <Sheet
        open={Boolean(logRoom)}
        onOpenChange={(open) => {
          if (!open) setLogRoom(null);
        }}
        title={logRoom ? `Room ${logRoom.roomNumber} · Cleaning History` : "Cleaning History"}
        description={logRoom ? `${logRoom.category} · ${logRoom.bedType}` : undefined}
      >
        {roomLogs.length === 0 ? (
          <p className="text-[13px] text-[#6B6A65]">No cleaning history recorded yet.</p>
        ) : (
          <ul className="divide-y divide-[#E6E4DF] rounded-md border border-[#E6E4DF]">
            {roomLogs.map((entry) => (
              <li key={entry.id} className="space-y-1 px-3.5 py-3 text-[13px]">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium text-[#18181B]">{entry.actor}</span>
                  <span className="font-mono text-[11.5px] text-[#6B6A65]">{entry.time}</span>
                </div>
                {entry.notes ? (
                  <p className="text-[12.5px] text-[#52525B]">{entry.notes}</p>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </Sheet>
    </StaffShell>
  );
}

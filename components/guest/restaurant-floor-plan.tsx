"use client";

export type AreaKey =
  | "Courtyard"
  | "Garden"
  | "Balcony"
  | "Indoor Restaurant";

export type ChairType =
  | "wooden"
  | "wicker"
  | "bench"
  | "lounge"
  | "stool"
  | "velvet"
  | "booth";

export type TableShape = "round" | "square" | "rect" | "high-top";

export interface DiningTableItem {
  id: string;
  areaKey: AreaKey;
  zoneLabel: string;
  zone: "upper" | "lower";
  spotLabel: string;
  chairLabel: string;
  shape: TableShape;
  chairType: ChairType;
  seats: 2 | 4 | 6;
  occupied: boolean;
  needsCleaning?: boolean;
  seatedCount: number;
  occupiedLabel?: string;
}

export function RestaurantFloorPlan({
  tables,
  selectedTableId,
  areaFilter,
  allowSelectOccupied = false,
  onSelectTable,
}: {
  tables: DiningTableItem[];
  selectedTableId: string;
  areaFilter: AreaKey;
  allowSelectOccupied?: boolean;
  onSelectTable: (table: DiningTableItem) => void;
}) {
  return (
    <div
      data-area={areaFilter}
      className="rounded-md border border-[#E6E4DF] bg-[#F8F7F4] p-3 sm:p-4"
    >
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {tables.map((table) => {
          const isCleaning = Boolean(table.needsCleaning);
          const isOccupied = table.occupied && !isCleaning;
          const isSelected = selectedTableId === table.id;
          const isBlocked = (isOccupied || isCleaning) && !allowSelectOccupied;

          let toneClass =
            "border-[#D5D2CA] bg-white text-[#18181B] hover:border-[#0F766E] hover:bg-[#F0FDFA]/60";
          let subLabel = `${table.seats} seats`;
          let subLabelClass = "text-[#6B6A65]";

          if (isCleaning) {
            toneClass = isSelected
              ? "border-[#D97706] bg-[#FEF3C7] text-[#92400E] ring-2 ring-[#18181B] ring-offset-2"
              : "border-[#D97706] bg-[#FEF3C7] text-[#92400E] hover:border-[#B45309]";
            subLabel = table.occupiedLabel ?? "Needs Cleaning";
            subLabelClass = "text-[#92400E]";
          } else if (isOccupied) {
            toneClass = isSelected && allowSelectOccupied
              ? "border-[#991B1B] bg-[#DC2626] text-white ring-2 ring-[#18181B] ring-offset-2"
              : "border-[#B91C1C] bg-[#DC2626] text-white";
            subLabel = table.occupiedLabel ?? "Occupied";
            subLabelClass = "text-white/90";
          } else if (isSelected) {
            toneClass = "border-[#0F766E] bg-[#0F766E] text-white";
            subLabel = `Selected · ${table.seats} seats`;
            subLabelClass = "text-white/90";
          }

          return (
            <button
              key={table.id}
              type="button"
              disabled={isBlocked}
              onClick={() => onSelectTable(table)}
              aria-label={`Table ${table.id}, ${
                isCleaning
                  ? "Needs cleaning"
                  : isOccupied
                    ? "Occupied"
                    : isSelected
                      ? "Selected"
                      : "Available"
              }, ${table.seats} seats`}
              className={`flex min-h-[84px] flex-col items-center justify-center gap-1 rounded-md border px-3 py-3.5 text-center transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] ${toneClass} ${
                isBlocked ? "cursor-not-allowed" : "cursor-pointer"
              }`}
            >
              <span className="font-mono text-[20px] font-bold tracking-tight tabular-nums sm:text-[22px]">
                {table.id}
              </span>
              <span className={`text-[12px] font-medium ${subLabelClass}`}>
                {subLabel}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

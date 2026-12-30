import type { AreaKey, ChairType, TableShape } from "@/components/guest/restaurant-floor-plan";

export interface FloorTableSpec {
  id: string;
  areaKey: AreaKey;
  zoneLabel: string;
  zone: "upper" | "lower";
  spotLabel: string;
  chairLabel: string;
  shape: TableShape;
  chairType: ChairType;
  seats: 2 | 4 | 6;
}

export const AREA_OPTIONS: AreaKey[] = [
  "Courtyard",
  "Garden",
  "Balcony",
  "Indoor Restaurant",
];

export const AREA_PREVIEW_IMAGE: Record<AreaKey, { src: string; alt: string }> = {
  Courtyard: {
    src: "/images/courtyard-window-dining.jpg",
    alt: "Heritage courtyard wooden table seating at Green Haven",
  },
  Garden: {
    src: "/images/dining-garden-view.jpg",
    alt: "Garden patio woven rattan table seating at Green Haven",
  },
  Balcony: {
    src: "/images/dining-balcony-view.jpg",
    alt: "Upper terrace balcony lounge seating at Green Haven",
  },
  "Indoor Restaurant": {
    src: "/images/dining-indoor-view.jpg",
    alt: "Indoor restaurant velvet booth and dining seating at Green Haven",
  },
};

export const AREA_SEATING_SUMMARY: Record<AreaKey, string> = {
  Courtyard: "Heritage Courtyard · Carved wooden chairs under brick arches",
  Garden: "Garden Patio · Woven rattan armchairs & timber pergola benches",
  Balcony: "Upper Terrace Balcony · Teak sling chairs & high-top bar stools",
  "Indoor Restaurant": "Indoor Restaurant · Velvet booth banquettes & upholstered chairs",
};

export const DINING_TIME_SLOTS = [
  { value: "12:00", label: "12:00 PM" },
  { value: "13:30", label: "1:30 PM" },
  { value: "18:00", label: "6:00 PM" },
  { value: "19:00", label: "7:00 PM" },
  { value: "19:30", label: "7:30 PM" },
  { value: "20:30", label: "8:30 PM" },
];

export function formatSlotLabel(slot24: string): string {
  const matched = DINING_TIME_SLOTS.find((s) => s.value === slot24);
  if (matched) return matched.label;
  const [hhStr, mmStr = "00"] = slot24.split(":");
  const hh = Number(hhStr);
  if (!Number.isFinite(hh)) return slot24;
  const suffix = hh >= 12 ? "PM" : "AM";
  const hr12 = hh % 12 === 0 ? 12 : hh % 12;
  return `${hr12}:${mmStr} ${suffix}`;
}

export const AREA_TABLES: Record<AreaKey, FloorTableSpec[]> = {
  Courtyard: [
    { id: "T01", areaKey: "Courtyard", zoneLabel: "Brick Window Arches", zone: "upper", spotLabel: "Courtyard · Brick Patio", chairLabel: "Carved wooden chairs", shape: "round", chairType: "wooden", seats: 4 },
    { id: "T02", areaKey: "Courtyard", zoneLabel: "Brick Window Arches", zone: "upper", spotLabel: "Courtyard · Center", chairLabel: "Carved wooden chairs", shape: "square", chairType: "wooden", seats: 4 },
    { id: "T04", areaKey: "Courtyard", zoneLabel: "Brick Window Arches", zone: "upper", spotLabel: "Courtyard · Window Seat", chairLabel: "Carved wooden chairs", shape: "square", chairType: "wooden", seats: 2 },
    { id: "T03", areaKey: "Courtyard", zoneLabel: "Patio Planter Wing", zone: "lower", spotLabel: "Courtyard · East Arch", chairLabel: "Carved wooden chairs", shape: "round", chairType: "wooden", seats: 4 },
    { id: "C05", areaKey: "Courtyard", zoneLabel: "Patio Planter Wing", zone: "lower", spotLabel: "Courtyard · Lantern Corner", chairLabel: "Carved wooden chairs", shape: "round", chairType: "wooden", seats: 2 },
    { id: "T08", areaKey: "Courtyard", zoneLabel: "Patio Planter Wing", zone: "lower", spotLabel: "Courtyard · Timber Arch", chairLabel: "Carved wooden chairs", shape: "square", chairType: "wooden", seats: 4 },
  ],
  Garden: [
    { id: "G01", areaKey: "Garden", zoneLabel: "Herb Lawn & Lotus Pool", zone: "upper", spotLabel: "Garden · Herb Bed", chairLabel: "Woven rattan armchairs", shape: "round", chairType: "wicker", seats: 4 },
    { id: "G02", areaKey: "Garden", zoneLabel: "Herb Lawn & Lotus Pool", zone: "upper", spotLabel: "Garden · Lotus Bowl", chairLabel: "Woven rattan armchairs", shape: "round", chairType: "wicker", seats: 2 },
    { id: "G03", areaKey: "Garden", zoneLabel: "Herb Lawn & Lotus Pool", zone: "upper", spotLabel: "Garden · Timber Pergola", chairLabel: "Timber benches & wicker ends", shape: "rect", chairType: "bench", seats: 6 },
    { id: "G04", areaKey: "Garden", zoneLabel: "Bougainvillea Flagstone", zone: "lower", spotLabel: "Garden · Bougainvillea Corner", chairLabel: "Woven rattan armchairs", shape: "round", chairType: "wicker", seats: 2 },
    { id: "G05", areaKey: "Garden", zoneLabel: "Bougainvillea Flagstone", zone: "lower", spotLabel: "Garden · Flagstone Patio", chairLabel: "Woven rattan armchairs", shape: "square", chairType: "wicker", seats: 4 },
    { id: "G06", areaKey: "Garden", zoneLabel: "Bougainvillea Flagstone", zone: "lower", spotLabel: "Garden · Blossom Walk", chairLabel: "Woven rattan armchairs", shape: "round", chairType: "wicker", seats: 4 },
  ],
  Balcony: [
    { id: "B01", areaKey: "Balcony", zoneLabel: "Terrace Overlook Rail", zone: "upper", spotLabel: "Balcony · Railing Bar", chairLabel: "High-top leather bar stools", shape: "high-top", chairType: "stool", seats: 2 },
    { id: "B02", areaKey: "Balcony", zoneLabel: "Terrace Overlook Rail", zone: "upper", spotLabel: "Balcony · Rooftop View", chairLabel: "Teak sling lounge chairs", shape: "square", chairType: "lounge", seats: 2 },
    { id: "B03", areaKey: "Balcony", zoneLabel: "Terrace Overlook Rail", zone: "upper", spotLabel: "Balcony · Sunset High-Top", chairLabel: "High-top leather bar stools", shape: "high-top", chairType: "stool", seats: 2 },
    { id: "B04", areaKey: "Balcony", zoneLabel: "Sunset Lounge Deck", zone: "lower", spotLabel: "Balcony · West Lounge Deck", chairLabel: "Teak sling lounge chairs", shape: "square", chairType: "lounge", seats: 4 },
    { id: "B05", areaKey: "Balcony", zoneLabel: "Sunset Lounge Deck", zone: "lower", spotLabel: "Balcony · Lantern High-Top", chairLabel: "High-top leather bar stools", shape: "high-top", chairType: "stool", seats: 4 },
    { id: "B06", areaKey: "Balcony", zoneLabel: "Sunset Lounge Deck", zone: "lower", spotLabel: "Balcony · East Terrace", chairLabel: "Teak sling lounge chairs", shape: "square", chairType: "lounge", seats: 4 },
  ],
  "Indoor Restaurant": [
    { id: "R01", areaKey: "Indoor Restaurant", zoneLabel: "Brick Alcove Booths", zone: "upper", spotLabel: "Indoor · West Velvet Booth", chairLabel: "Tufted velvet booth sofas", shape: "rect", chairType: "booth", seats: 4 },
    { id: "R02", areaKey: "Indoor Restaurant", zoneLabel: "Brick Alcove Booths", zone: "upper", spotLabel: "Indoor · Chandelier Round", chairLabel: "Upholstered velvet armchairs", shape: "round", chairType: "velvet", seats: 6 },
    { id: "R03", areaKey: "Indoor Restaurant", zoneLabel: "Brick Alcove Booths", zone: "upper", spotLabel: "Indoor · East Velvet Booth", chairLabel: "Tufted velvet booth sofas", shape: "rect", chairType: "booth", seats: 4 },
    { id: "R04", areaKey: "Indoor Restaurant", zoneLabel: "Chandelier Parquet Hall", zone: "lower", spotLabel: "Indoor · Walnut Gallery", chairLabel: "Upholstered velvet armchairs", shape: "rect", chairType: "velvet", seats: 4 },
    { id: "R05", areaKey: "Indoor Restaurant", zoneLabel: "Chandelier Parquet Hall", zone: "lower", spotLabel: "Indoor · Cozy Corner Booth", chairLabel: "Tufted velvet booth sofas", shape: "rect", chairType: "booth", seats: 2 },
    { id: "R06", areaKey: "Indoor Restaurant", zoneLabel: "Chandelier Parquet Hall", zone: "lower", spotLabel: "Indoor · Private Round", chairLabel: "Upholstered velvet armchairs", shape: "round", chairType: "velvet", seats: 4 },
  ],
};

export const ALL_FLOOR_TABLES: FloorTableSpec[] = [
  ...AREA_TABLES.Courtyard,
  ...AREA_TABLES.Garden,
  ...AREA_TABLES.Balcony,
  ...AREA_TABLES["Indoor Restaurant"],
];

/**
 * Links architectural floor table codes (`T03`, `G04`, etc.) to legacy seeded POS table IDs (`TBL-1`..`TBL-7`)
 * so both existing POS tickets and new floor-plan selections operate on the same table state.
 */
export const FLOOR_TO_POS_ALIAS: Record<string, string> = {
  T03: "TBL-1",
  T01: "TBL-2",
  T02: "TBL-3",
  G04: "TBL-4",
  G01: "TBL-5",
  B02: "TBL-6",
  B04: "TBL-7",
};

export const POS_TO_FLOOR_ALIAS: Record<string, string> = Object.fromEntries(
  Object.entries(FLOOR_TO_POS_ALIAS).map(([floorId, posId]) => [posId, floorId]),
);

export function getLinkedTableIds(floorTableId: string): string[] {
  const alias = FLOOR_TO_POS_ALIAS[floorTableId];
  return alias ? [floorTableId, alias] : [floorTableId];
}

export function getCanonicalPosTableId(floorTableId: string): string {
  return FLOOR_TO_POS_ALIAS[floorTableId] ?? floorTableId;
}

export function findFloorTableSpec(idOrPosId: string): FloorTableSpec | undefined {
  const resolvedId = POS_TO_FLOOR_ALIAS[idOrPosId] ?? idOrPosId;
  return ALL_FLOOR_TABLES.find((t) => t.id === resolvedId);
}

export interface FormattedTicketLocation {
  primary: string;
  roomLabel?: string;
  guestLabel?: string;
}

export function formatTicketLocation(ticket: {
  tableId: string;
  tableLabel: string;
  source?: string;
  roomNumber?: string;
  guestName?: string;
}): FormattedTicketLocation {
  const floorSpec = findFloorTableSpec(ticket.tableId);
  if (
    ticket.tableId === "TBL-8" ||
    ticket.tableId === "RS" ||
    (ticket.source === "In-Room QR" && !floorSpec)
  ) {
    return {
      primary: ticket.roomNumber ? `Room ${ticket.roomNumber}` : ticket.tableLabel,
      guestLabel: ticket.guestName,
    };
  }

  if (floorSpec) {
    return {
      primary: `Table ${floorSpec.id} · ${floorSpec.areaKey}`,
      roomLabel: ticket.roomNumber ? `Room ${ticket.roomNumber}` : undefined,
      guestLabel: ticket.guestName,
    };
  }

  return {
    primary: ticket.tableLabel,
    roomLabel: ticket.roomNumber ? `Room ${ticket.roomNumber}` : undefined,
    guestLabel: ticket.guestName,
  };
}

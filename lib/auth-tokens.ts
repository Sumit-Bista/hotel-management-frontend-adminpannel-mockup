export const STAFF_DESIGNATIONS = [
  "admin",
  "room_cleaners",
  "waiter",
  "cook",
] as const;

export type StaffDesignation = (typeof STAFF_DESIGNATIONS)[number];

export interface StaffUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone: string;
  designation: StaffDesignation;
  status: string;
}

export interface RoomSession {
  id: string;
  name: string;
  roomNo: string;
  category: string;
  type: string;
  capacity: number;
  status: "available" | "occupied" | "maintenance";
  needsCleaning: boolean;
}

const STAFF_TOKEN_KEY = "gh_staff_jwt";
const STAFF_REFRESH_KEY = "gh_staff_refresh";
const STAFF_USER_KEY = "gh_staff_user";
const ROOM_TOKEN_KEY = "gh_room_jwt";
const ROOM_REFRESH_KEY = "gh_room_refresh";
const ROOM_DATA_KEY = "gh_room_data";
export const STAFF_TOKEN_COOKIE = "gh_staff_token";
export const STAFF_ROLE_COOKIE = "gh_staff_role";

export const STAFF_DESIGNATION_LABELS: Record<StaffDesignation, string> = {
  admin: "Admin",
  waiter: "Waiter",
  cook: "Cook / Kitchen",
  room_cleaners: "Room Cleaners",
};

export function getStaffDashboardRoute(designation?: string | null): string {
  switch (designation) {
    case "waiter":
      return "/staff/waiter";
    case "cook":
      return "/staff/cook";
    case "room_cleaners":
      return "/staff/room-cleaners";
    case "admin":
    default:
      return "/admin";
  }
}

export function validateStaffLoginInput(input: {
  designation: string;
  email: string;
  password: string;
}):
  | { ok: true; data: { designation: StaffDesignation; email: string; password: string } }
  | { ok: false; error: string } {
  if (!STAFF_DESIGNATIONS.includes(input.designation as StaffDesignation)) {
    return { ok: false, error: "Invalid staff designation." };
  }
  const email = input.email.trim();
  if (!email) {
    return { ok: false, error: "Email is required." };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { ok: false, error: "Enter a valid email address." };
  }
  if (!input.password) {
    return { ok: false, error: "Password is required." };
  }
  return {
    ok: true,
    data: {
      designation: input.designation as StaffDesignation,
      email,
      password: input.password,
    },
  };
}

export function validateRoomLoginInput(input: {
  roomNo: string;
  password: string;
}):
  | { ok: true; data: { roomNo: string; password: string } }
  | { ok: false; error: string } {
  const roomNo = input.roomNo.trim();
  if (!roomNo) {
    return { ok: false, error: "Room number is required." };
  }
  if (!/^\d+$/.test(roomNo)) {
    return { ok: false, error: "Room number must be numeric." };
  }
  if (!input.password) {
    return { ok: false, error: "Password is required." };
  }
  return {
    ok: true,
    data: {
      roomNo,
      password: input.password,
    },
  };
}

function encodeBase64Url(value: string): string {
  if (typeof window === "undefined") return "";
  const bytes = new TextEncoder().encode(value);
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function formatNamePart(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z]/g, " ").trim();
  if (!cleaned) return "Staff";
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1).toLowerCase();
}

export function loginMockStaff(designation: StaffDesignation, email: string): StaffUser {
  const localPart = email.split("@")[0] ?? "";
  const segments = localPart.split(/[._-]+/).filter(Boolean);
  const firstName = segments[0] ? formatNamePart(segments[0]) : STAFF_DESIGNATION_LABELS[designation];
  const lastName = segments[1] ? formatNamePart(segments[1]) : "Member";

  const user: StaffUser = {
    id: `MOCK-${designation.toUpperCase()}`,
    email,
    firstName,
    lastName,
    phone: "+977-9800000000",
    designation,
    status: "active",
  };

  const header = encodeBase64Url(JSON.stringify({ alg: "none", typ: "JWT" }));
  const payload = encodeBase64Url(
    JSON.stringify({ sub: user.id, email: user.email, designation, role: designation }),
  );
  const mockToken = `${header}.${payload}.mock`;

  saveStaffAuth(mockToken, `${mockToken}.refresh`, user);
  return user;
}

export function saveStaffAuth(token: string, refreshToken: string, user: StaffUser): void {
  if (typeof window === "undefined") return;
  const serialized = JSON.stringify(user);
  localStorage.setItem(STAFF_TOKEN_KEY, token);
  localStorage.setItem(STAFF_REFRESH_KEY, refreshToken);
  localStorage.setItem(STAFF_USER_KEY, serialized);
  cachedStaffUserRaw = serialized;
  cachedStaffUser = user;
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${STAFF_TOKEN_COOKIE}=${encodeURIComponent(token)}; Path=/; Max-Age=604800; SameSite=Lax${secure}`;
  document.cookie = `${STAFF_ROLE_COOKIE}=${encodeURIComponent(user.designation)}; Path=/; Max-Age=604800; SameSite=Lax${secure}`;
  emitStaffAuthChange();
}

export function getStaffToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(STAFF_TOKEN_KEY);
}

export function getStaffRefreshToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(STAFF_REFRESH_KEY);
}

let cachedStaffUserRaw: string | null = null;
let cachedStaffUser: StaffUser | null = null;
const staffAuthListeners = new Set<() => void>();

function emitStaffAuthChange(): void {
  for (const listener of staffAuthListeners) {
    listener();
  }
}

export function subscribeStaffAuth(listener: () => void): () => void {
  staffAuthListeners.add(listener);
  return () => {
    staffAuthListeners.delete(listener);
  };
}

export function getServerStaffUserSnapshot(): StaffUser | null {
  return null;
}

export function getStaffUser(): StaffUser | null {
  if (typeof window === "undefined") return null;
  const raw = localStorage.getItem(STAFF_USER_KEY);
  if (!raw) {
    cachedStaffUserRaw = null;
    cachedStaffUser = null;
    return null;
  }
  if (raw === cachedStaffUserRaw) {
    return cachedStaffUser;
  }
  try {
    const parsed = JSON.parse(raw) as StaffUser;
    cachedStaffUserRaw = raw;
    cachedStaffUser = parsed;
    return parsed;
  } catch {
    cachedStaffUserRaw = null;
    cachedStaffUser = null;
    return null;
  }
}

export function clearStaffAuth(): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem(STAFF_TOKEN_KEY);
  localStorage.removeItem(STAFF_REFRESH_KEY);
  localStorage.removeItem(STAFF_USER_KEY);
  cachedStaffUserRaw = null;
  cachedStaffUser = null;
  document.cookie = `${STAFF_TOKEN_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax`;
  document.cookie = `${STAFF_ROLE_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax`;
  emitStaffAuthChange();
}

export function saveRoomAuth(token: string, refreshToken: string, room: RoomSession): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(ROOM_TOKEN_KEY, token);
  localStorage.setItem(ROOM_REFRESH_KEY, refreshToken);
  localStorage.setItem(ROOM_DATA_KEY, JSON.stringify(room));
}

export function getRoomToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(ROOM_TOKEN_KEY);
}

export function getRoomRefreshToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(ROOM_REFRESH_KEY);
}

export function getRoomSession(): RoomSession | null {
  if (typeof window === "undefined") return null;
  const raw = localStorage.getItem(ROOM_DATA_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as RoomSession;
  } catch {
    return null;
  }
}

export function clearRoomAuth(): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem(ROOM_TOKEN_KEY);
  localStorage.removeItem(ROOM_REFRESH_KEY);
  localStorage.removeItem(ROOM_DATA_KEY);
}

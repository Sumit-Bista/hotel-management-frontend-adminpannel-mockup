export interface NavItem {
  href: string;
  label: string;
  shortLabel: string;
  section: "Operations" | "Dining & Care" | "Finance & Reports" | "Team & System";
  iconKey:
    | "desk"
    | "tape"
    | "calendar"
    | "bed"
    | "users"
    | "pos"
    | "events"
    | "bike"
    | "clean"
    | "receipt"
    | "compliance"
    | "hr"
    | "settings";
}

export const NAV_ITEMS: NavItem[] = [
  { href: "/admin", label: "Dashboard", shortLabel: "Dashboard", section: "Operations", iconKey: "desk" },
  { href: "/admin/calendar", label: "Calendar", shortLabel: "Calendar", section: "Operations", iconKey: "tape" },
  { href: "/admin/bookings", label: "Bookings", shortLabel: "Bookings", section: "Operations", iconKey: "calendar" },
  { href: "/admin/rooms", label: "Rooms", shortLabel: "Rooms", section: "Operations", iconKey: "bed" },
  { href: "/admin/guests", label: "Guests", shortLabel: "Guests", section: "Operations", iconKey: "users" },
  { href: "/admin/pos", label: "Dining", shortLabel: "Dining", section: "Dining & Care", iconKey: "pos" },
  { href: "/admin/menu", label: "Menu Builder", shortLabel: "Menu", section: "Dining & Care", iconKey: "pos" },
  { href: "/admin/events", label: "Events", shortLabel: "Events", section: "Dining & Care", iconKey: "events" },
  { href: "/admin/rentals", label: "Rentals & Rides", shortLabel: "Rentals", section: "Dining & Care", iconKey: "bike" },
  { href: "/admin/housekeeping", label: "Housekeeping", shortLabel: "Housekeeping", section: "Dining & Care", iconKey: "clean" },
  { href: "/admin/billing", label: "Billing", shortLabel: "Billing", section: "Finance & Reports", iconKey: "receipt" },
  { href: "/admin/hr", label: "Staff", shortLabel: "Staff", section: "Team & System", iconKey: "hr" },
  { href: "/admin/settings", label: "Settings", shortLabel: "Settings", section: "Team & System", iconKey: "settings" },
];

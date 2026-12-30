"use client";

import { Suspense, useEffect, useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { GUEST_LOCALES, getGuestCopy } from "@/lib/guest-i18n";
import { guestActions, useGuestPortalStore } from "@/lib/guest-store";
import { clearRoomAuth } from "@/lib/auth-tokens";
import type { GuestLocale } from "@/lib/guest-types";
import { useHotelStore } from "@/lib/hotel-store";
import { GuestAccessLogin } from "./guest-access-login";
import {
  BikeRideIcon,
  CalendarIcon,
  CloseIcon,
  DeskIcon,
  GlobeIcon,
  KeyIcon,
  MapPinIcon,
  MenuIcon,
  MessageChatIcon,
  PhoneIcon,
  ReceiptIcon,
  SparkleCleanIcon,
  UtensilsIcon,
} from "./guest-icons";
import { SlideOver } from "@/components/ui/slide-over";
import {
  compactActionButtonClass,
  controlBaseClass,
  primaryButtonClass,
} from "@/components/ui/form-field";

function QrUrlLoginHandler() {
  const params = useSearchParams();
  const { bookings } = useHotelStore();
  const token = params.get("token") ?? params.get("booking") ?? "";
  const room = params.get("room") ?? "";

  useEffect(() => {
    if (!token && !room) return;
    guestActions.loginByQrOrLookup(bookings, {
      bookingToken: token || undefined,
      roomNumber: room || undefined,
    });
  }, [bookings, room, token]);

  return null;
}

export function GuestShell({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname() || "/guest";
  const { bookings, settings } = useHotelStore();
  const { locale, activeBookingId, chatMessages } = useGuestPortalStore();
  const copy = getGuestCopy(locale);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [helpChatOpen, setHelpChatOpen] = useState(false);
  const [helpChatText, setHelpChatText] = useState("");

  const activeBooking = activeBookingId
    ? bookings.find((b) => b.id === activeBookingId && b.bookingStatus === "Checked-In") ?? null
    : null;

  const navItems = [
    { href: "/guest", label: "My Stay", Icon: DeskIcon },
    { href: "/guest/facilities", label: "Tables, Spa & Gym", Icon: CalendarIcon },
    { href: "/guest/dining", label: "Dining", Icon: UtensilsIcon },
    { href: "/guest/events", label: "Events", Icon: CalendarIcon },
    { href: "/guest/external-events", label: "External Events", Icon: MapPinIcon },
    { href: "/guest/rent", label: "Rent", Icon: KeyIcon },
    { href: "/guest/ride-guide", label: "Book Ride / Guide", Icon: BikeRideIcon },
    { href: "/guest/markets", label: "Rides / Markets", Icon: BikeRideIcon },
    { href: "/guest/services", label: "Services", Icon: SparkleCleanIcon },
    { href: "/guest/billing", label: "Bill", Icon: ReceiptIcon },
    { href: "/guest/concierge", label: "Chat & Help", Icon: MessageChatIcon },
  ];

  const primaryBottomTabs = [navItems[0], navItems[1], navItems[2], navItems[3]];

  function handleQuickHelpSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!helpChatText.trim()) return;
    guestActions.sendChatMessage(
      helpChatText,
      activeBooking?.guestName ?? "Guest Inquiry",
      activeBooking?.roomNumber,
    );
    setHelpChatText("");
  }

  useEffect(() => {
    if (!drawerOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setDrawerOpen(false);
    }
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [drawerOpen]);

  function isActive(href: string) {
    if (href === "/guest") {
      return (
        pathname === "/guest" ||
        pathname === "/guest/stay" ||
        pathname.startsWith("/guest/profile") ||
        pathname.startsWith("/guest/smart-room")
      );
    }
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#F8F7F4] text-[#18181B]">
      <Suspense fallback={null}>
        <QrUrlLoginHandler />
      </Suspense>

      {!activeBooking ? (
        <GuestAccessLogin />
      ) : (
        <>
          {/* Compendium Top Navigation Header */}
          <header className="no-print sticky top-0 z-20 border-b border-[#E6E4DF] bg-white">
            <div className="mx-auto flex h-15 w-full max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
              <div className="min-w-0 flex-1">
                <Link href="/guest" className="inline-flex max-w-full flex-col sm:flex-row sm:items-baseline sm:gap-2.5">
                  <span className="truncate text-[15px] font-semibold tracking-tight text-[#18181B]">
                    {settings.hotelName}
                  </span>
                  <span className="truncate font-mono text-[12.5px] text-[#6B6A65]">
                    Rm {activeBooking.roomNumber} · {activeBooking.guestName} · {activeBooking.mealPlan}
                  </span>
                </Link>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={() => setHelpChatOpen(true)}
                  aria-label="Open help chat"
                  className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-md border border-[#0F766E] bg-[#0F766E] px-3 text-[13.5px] font-medium text-white transition-colors hover:bg-[#0D645D] sm:px-3.5"
                >
                  <MessageChatIcon className="h-4 w-4" />
                  <span>Help Chat</span>
                </button>

                <div className="hidden h-9 items-center gap-1.5 rounded-md border border-[#E6E4DF] bg-white px-2.5 sm:inline-flex">
                  <GlobeIcon className="h-4 w-4 shrink-0 text-[#6B6A65]" />
                  <select
                    id="guest-header-locale"
                    aria-label={copy.languageLabel}
                    value={locale}
                    onChange={(e) => guestActions.setLocale(e.target.value as GuestLocale)}
                    className="select-chevron bg-transparent py-1 pl-0.5 pr-6 text-[13.5px] font-medium text-[#18181B] focus:outline-none"
                  >
                    {GUEST_LOCALES.map((l) => (
                      <option key={l.code} value={l.code}>
                        {l.nativeLabel}
                      </option>
                    ))}
                  </select>
                </div>

                <a
                  href={`tel:${settings.phone}`}
                  aria-label={copy.callReception}
                  className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[#E6E4DF] bg-white px-3 text-[13.5px] font-medium text-[#18181B] transition-colors hover:bg-[#F8F7F4]"
                >
                  <PhoneIcon className="h-4 w-4 text-[#6B6A65]" />
                  <span className="hidden md:inline">{copy.callReception}</span>
                </a>
              </div>
            </div>

            {/* Desktop Compendium Horizontal Section Tabs */}
            <nav
              aria-label="Guest navigation"
              className="hidden border-t border-[#E6E4DF] bg-white lg:block"
            >
              <div className="mx-auto flex w-full max-w-7xl items-center gap-1 overflow-x-auto px-4 sm:px-6 lg:px-8">
                {navItems.map(({ href, label, Icon }) => {
                  const active = isActive(href);
                  return (
                    <Link
                      key={href}
                      href={href}
                      aria-current={active ? "page" : undefined}
                      className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap border-b-2 px-2.5 py-3 text-[13px] transition-colors ${
                        active
                          ? "border-[#0F766E] font-semibold text-[#0F766E]"
                          : "border-transparent font-medium text-[#6B6A65] hover:text-[#18181B]"
                      }`}
                    >
                      <Icon className={`h-4 w-4 shrink-0 ${active ? "text-[#0F766E]" : "text-[#6B6A65]"}`} />
                      <span>{label}</span>
                    </Link>
                  );
                })}
              </div>
            </nav>
          </header>

          {/* Main Content */}
          <div className="flex-1 min-w-0 pb-20 lg:pb-10 print:pb-0">
            <main
              key={activeBooking?.id ?? "guest-public"}
              className="mx-auto w-full min-w-0 max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-7 print:max-w-none print:p-0"
            >
              {children}
            </main>
          </div>

          {/* Subtle Desktop Footer */}
          <footer className="no-print hidden border-t border-[#E6E4DF] bg-white lg:block">
            <div className="mx-auto flex w-full max-w-7xl items-center justify-between gap-4 px-4 py-4 text-[13px] text-[#6B6A65] sm:px-6 lg:px-8">
              <span>
                {settings.hotelName} ·{" "}
                <span className="font-mono tabular-nums">
                  {copy.roomLabel} {activeBooking.roomNumber}
                </span>
              </span>
              <div className="flex items-center gap-4">
                <Link href="/admin" className="font-medium text-[#6B6A65] hover:text-[#0F766E]">
                  Staff Admin View →
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    clearRoomAuth();
                    guestActions.setActiveBookingId(null);
                    router.push("/");
                  }}
                  className="font-medium text-[#18181B] hover:text-[#0F766E]"
                >
                  {copy.signOut}
                </button>
              </div>
            </div>
          </footer>

          {/* Mobile Bottom Navigation */}
          <nav
            aria-label="Mobile guest navigation"
            className="no-print fixed inset-x-0 bottom-0 z-30 border-t border-[#E6E4DF] bg-white pb-[env(safe-area-inset-bottom)] lg:hidden"
          >
            <div className="grid min-h-[54px] grid-cols-5">
              {primaryBottomTabs.map(({ href, label, Icon }) => {
                const active = isActive(href);
                const shortLabel = label === "Tables, Spa & Gym" ? "Book" : label;
                return (
                  <Link
                    key={href}
                    href={href}
                    className={`relative flex min-w-0 flex-col items-center justify-center gap-0.5 px-1 py-2 text-[11px] sm:text-[12px] ${
                      active
                        ? "font-semibold text-[#0F766E] before:absolute before:inset-x-4 before:top-0 before:h-0.5 before:rounded-full before:bg-[#0F766E]"
                        : "font-medium text-[#6B6A65]"
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="w-full truncate text-center">{shortLabel}</span>
                  </Link>
                );
              })}
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                className="flex min-w-0 flex-col items-center justify-center gap-0.5 px-1 py-2 text-[11px] font-medium text-[#6B6A65] sm:text-[12px]"
              >
                <MenuIcon className="h-4 w-4 shrink-0" />
                <span className="w-full truncate text-center">{copy.navMore}</span>
              </button>
            </div>
          </nav>

          {/* Mobile Drawer */}
          {drawerOpen ? (
            <div
              className="no-print fixed inset-0 z-50 flex justify-end lg:hidden"
              role="dialog"
              aria-modal="true"
              aria-label="Guest menu"
            >
              <div
                className="fixed inset-0 bg-[#18181B]/40"
                onClick={() => setDrawerOpen(false)}
                aria-hidden="true"
              />
              <div className="relative z-10 flex h-full w-72 max-w-[85vw] flex-col border-l border-[#E6E4DF] bg-white">
                <div className="flex items-center justify-between gap-2 border-b border-[#E6E4DF] px-4 py-3">
                  <p className="truncate text-[14px] font-semibold text-[#18181B]">
                    {settings.hotelName}
                  </p>
                  <button
                    type="button"
                    onClick={() => setDrawerOpen(false)}
                    aria-label="Close menu"
                    className="rounded-md border border-[#E6E4DF] bg-white p-1.5 text-[#6B6A65] hover:text-[#18181B]"
                  >
                    <CloseIcon className="h-4 w-4" />
                  </button>
                </div>
                <div className="flex-1 space-y-0.5 overflow-y-auto p-3">
                  {navItems.map(({ href, label, Icon }) => {
                    const active = isActive(href);
                    return (
                      <Link
                        key={href}
                        href={href}
                        onClick={() => setDrawerOpen(false)}
                        className={`flex items-center gap-2.5 rounded-xl border-l-2 px-3 py-2.5 text-[13.5px] ${
                          active
                            ? "border-[#0F766E] bg-[#F0FDFA] font-semibold text-[#0F766E]"
                            : "border-transparent font-medium text-[#6B6A65] hover:bg-[#F8F7F4] hover:text-[#18181B]"
                        }`}
                      >
                        <Icon className={`h-4 w-4 ${active ? "text-[#0F766E]" : "text-[#6B6A65]"}`} />
                        <span>{label}</span>
                      </Link>
                    );
                  })}
                </div>
                <div className="space-y-2.5 border-t border-[#E6E4DF] p-4">
                  <div className="flex items-center justify-between gap-2 rounded-md border border-[#E6E4DF] bg-[#F8F7F4] px-3 py-2">
                    <span className="flex items-center gap-1.5 text-[12.5px] font-medium text-[#6B6A65]">
                      <GlobeIcon className="h-4 w-4 shrink-0 text-[#6B6A65]" />
                      <span>{copy.languageLabel}</span>
                    </span>
                    <select
                      id="guest-drawer-locale"
                      aria-label={copy.languageLabel}
                      value={locale}
                      onChange={(e) => guestActions.setLocale(e.target.value as GuestLocale)}
                      className="bg-transparent text-[13px] font-semibold text-[#18181B] focus:outline-none"
                    >
                      {GUEST_LOCALES.map((l) => (
                        <option key={l.code} value={l.code}>
                          {l.nativeLabel}
                        </option>
                      ))}
                    </select>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setDrawerOpen(false);
                      clearRoomAuth();
                      guestActions.setActiveBookingId(null);
                      router.push("/");
                    }}
                    className={`${compactActionButtonClass} w-full justify-center py-2`}
                  >
                    {copy.signOut}
                  </button>
                  <Link
                    href="/admin"
                    onClick={() => setDrawerOpen(false)}
                    className="block text-center text-[12.5px] font-medium text-[#6B6A65] hover:text-[#0F766E]"
                  >
                    Staff Admin View →
                  </Link>
                </div>
              </div>
            </div>
          ) : null}

          {/* Quick Front Desk Chat SlideOver */}
          <SlideOver
            open={helpChatOpen}
            onClose={() => setHelpChatOpen(false)}
            title="Reception Help & Chat"
          >
            <div className="flex flex-col gap-4">
              <div className="flex flex-wrap gap-1.5">
                {["Need airport taxi info", "Breakfast hours?", "Room help requested"].map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() =>
                      guestActions.sendChatMessage(
                        chip,
                        activeBooking?.guestName ?? "Guest Inquiry",
                        activeBooking?.roomNumber,
                      )
                    }
                    className={compactActionButtonClass}
                  >
                    {chip}
                  </button>
                ))}
              </div>

              <div className="max-h-96 space-y-2.5 overflow-y-auto rounded-md border border-[#E6E4DF] bg-[#F8F7F4] p-3.5">
                {chatMessages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${
                      msg.sender === "guest" ? "items-end" : "items-start"
                    }`}
                  >
                    <div
                      className={`max-w-[85%] rounded-md border px-3 py-2 text-[13px] ${
                        msg.sender === "guest"
                          ? "border-[#0F766E]/30 bg-[#F0FDFA] text-[#18181B]"
                          : "border-[#E6E4DF] bg-white text-[#18181B]"
                      }`}
                    >
                      <p className="font-mono text-[11px] font-medium text-[#6B6A65]">
                        {msg.senderName} · {msg.time}
                      </p>
                      <p className="mt-0.5">{msg.text}</p>
                    </div>
                  </div>
                ))}
              </div>

              <form onSubmit={handleQuickHelpSubmit} className="flex min-w-0 gap-2">
                <input
                  type="text"
                  value={helpChatText}
                  onChange={(e) => setHelpChatText(e.target.value)}
                  placeholder="Ask anything for your stay..."
                  aria-label="Ask anything for your stay"
                  className={`${controlBaseClass} min-w-0 flex-1`}
                />
                <button type="submit" className={`${primaryButtonClass} shrink-0`}>
                  Send
                </button>
              </form>
            </div>
          </SlideOver>
        </>
      )}
    </div>
  );
}

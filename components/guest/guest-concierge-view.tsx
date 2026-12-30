"use client";

import { Suspense, useEffect, useMemo, useState, type FormEvent } from "react";
import { useSearchParams } from "next/navigation";
import { MapPinIcon } from "./guest-icons";
import { useActiveGuestContext } from "./use-active-guest";
import {
  compactActionButtonClass,
  controlBaseClass,
  primaryButtonClass,
  TabStrip,
} from "@/components/ui/form-field";
import { PageHeader } from "@/components/ui/page-header";
import { guestActions } from "@/lib/guest-store";
import { GuestGuidesRidesCard } from "./guest-guides-rides-card";

function ConciergeTabSync({ onTab }: { onTab: (t: "chat" | "map" | "travel") => void }) {
  const params = useSearchParams();
  const qTab = params.get("tab");
  useEffect(() => {
    if (qTab === "chat" || qTab === "map" || qTab === "travel") {
      onTab(qTab);
    }
  }, [onTab, qTab]);
  return null;
}

const FAQ_CHIPS = [
  "What are breakfast hours?",
  "What is the Wi-Fi password?",
  "What is check-out time?",
  "Airport taxi rate?",
];

const CAMPUS_ZONES = [
  { id: "lobby", name: "Reception & Guest Services", floor: "Main Building", ext: "Front Desk", info: "Our team can help with check-in, local travel, and resort arrangements." },
  { id: "dining", name: "Farm to Table Dining & Green Bar", floor: "Resort", ext: "Reception", info: "Dining 07:00–22:00 · Green Bar 11:00–23:00." },
  { id: "pool", name: "Garden Pool & Cabana", floor: "Garden", ext: "Reception", info: "Poolside cabana requests and towel service are available through guest services." },
  { id: "farm", name: "Green Haven Farmyard", floor: "Farmyard", ext: "Reception", info: "Ask about farm tours, egg collection, animal visits, and the organic garden." },
  { id: "events", name: "Garden Events & Meeting Spaces", floor: "Resort Grounds", ext: "Reception", info: "Our team can help arrange weddings, conferences, and private celebrations." },
  { id: "suites", name: "Guest Rooms", floor: "Resort", ext: "Reception", info: "Contact the front desk for help reaching your room or arranging room service." },
];

const LOCAL_GUIDE = [
  { category: "Local visits", name: "Sarlahi village visits", dist: "Ask guest services", note: "The resort team can help arrange a local walk or cycling visit." },
  { category: "Farmyard", name: "Green Haven Farmyard", dist: "At the resort", note: "Ask about guided tours, garden walks, and animal interaction." },
  { category: "Dining", name: "Farm to Table Dining", dist: "At the resort", note: "Seasonal dishes prepared with produce from the resort farm." },
  { category: "Wellness", name: "Yoga & Wellness", dist: "By arrangement", note: "Ask guest services about available sessions." },
];

export function GuestConciergeView() {
  const { hotel, portal, copy, booking } = useActiveGuestContext();

  const [tab, setTab] = useState<"chat" | "map" | "travel">("chat");
  const [chatText, setChatText] = useState("");
  const [activeZoneId, setActiveZoneId] = useState(CAMPUS_ZONES[0].id);

  const activeZone = CAMPUS_ZONES.find((z) => z.id === activeZoneId) ?? CAMPUS_ZONES[0];
  const myTravel = useMemo(() => {
    if (!booking) return portal.travelInquiries;
    return portal.travelInquiries.filter((t) => t.bookingId === booking.id);
  }, [booking, portal.travelInquiries]);
  const whatsappNumber = hotel.settings.phone.replace(/\D/g, "") || "97714428190";
  const activeGuestName = booking?.guestName ?? "Guest Inquiry";
  const activeRoomNumber = booking?.roomNumber;

  function handleSendChat(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!chatText.trim()) return;
    guestActions.sendChatMessage(chatText, activeGuestName, activeRoomNumber);
    setChatText("");
  }

  return (
    <div className="grid grid-cols-1 gap-4">
      <Suspense fallback={null}>
        <ConciergeTabSync onTab={setTab} />
      </Suspense>
      <PageHeader
        title="Chat & Help"
        actions={
          <a
            href={`https://wa.me/${whatsappNumber}?text=${encodeURIComponent(
              `Hello ${hotel.settings.hotelName} Front Desk, ${activeRoomNumber ? `Room ${activeRoomNumber} ` : ""}(${activeGuestName})`,
            )}`}
            target="_blank"
            rel="noreferrer"
            className={primaryButtonClass}
          >
            {copy.whatsappDesk}
          </a>
        }
      />

      <TabStrip
        tabs={[
          { key: "chat", label: "Front Desk Chat" },
          { key: "map", label: "Hotel Map" },
          { key: "travel", label: "Guides & Rides", badge: myTravel.length },
        ]}
        activeKey={tab}
        onChange={setTab}
      />

      {tab === "chat" ? (
        <div className="rounded-md border border-[#E6E4DF] bg-white p-5 sm:p-6">
          <div className="mb-3 flex flex-wrap gap-1.5">
            {FAQ_CHIPS.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() =>
                  guestActions.sendChatMessage(q, activeGuestName, activeRoomNumber)
                }
                className={compactActionButtonClass}
              >
                {q}
              </button>
            ))}
          </div>

          <div className="max-h-80 space-y-2.5 overflow-y-auto rounded-lg border border-[#E6E4DF] bg-white p-3">
            {portal.chatMessages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${
                  msg.sender === "guest" ? "items-end" : "items-start"
                }`}
              >
                <div
                  className={`max-w-[90%] sm:max-w-[80%] rounded-lg border px-3 py-2 text-[14px] ${
                    msg.sender === "guest"
                      ? "border-[#0F766E]/40 bg-[#F0FDFA] text-[#18181B]"
                      : "border-[#E6E4DF] bg-white text-[#18181B]"
                  }`}
                >
                  <p className="text-[12px] font-semibold text-[#6B6A65]">
                    {msg.senderName} · {msg.time}
                  </p>
                  <p className="mt-0.5">{msg.text}</p>
                </div>
              </div>
            ))}
          </div>

          <form onSubmit={handleSendChat} className="mt-3 flex min-w-0 gap-2">
            <input
              id="guest-concierge-chat"
              type="text"
              value={chatText}
              onChange={(e) => setChatText(e.target.value)}
              placeholder="Ask Reception anything..."
              className={`${controlBaseClass} min-w-0 flex-1`}
            />
            <button type="submit" className={`${primaryButtonClass} shrink-0`}>
              Send
            </button>
          </form>
        </div>
      ) : null}

      {tab === "map" ? (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
          <section className="min-w-0 rounded-md border border-[#E6E4DF] bg-white p-4 sm:p-6 lg:col-span-7">
            <h2 className="pb-3 text-[15.5px] font-semibold text-[#18181B]">
              Hotel Areas &amp; Rooms
            </h2>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 md:grid-cols-3">
              {CAMPUS_ZONES.map((z) => (
                <button
                  key={z.id}
                  type="button"
                  onClick={() => setActiveZoneId(z.id)}
                  className={`rounded-lg border p-3 text-left transition-colors ${
                    activeZoneId === z.id
                      ? "border-[#0F766E] bg-[#F0FDFA]"
                      : "border-[#E6E4DF] bg-white hover:bg-white"
                  }`}
                >
                  <p className="font-mono text-[12px] font-semibold text-[#0F766E]">{z.floor}</p>
                  <p className="mt-0.5 text-[14px] font-semibold text-[#18181B]">{z.name}</p>
                  <p className="mt-1 font-mono text-[12px] text-[#6B6A65]">{z.ext}</p>
                </button>
              ))}
            </div>
            <div className="mt-4 rounded-lg border border-[#E6E4DF] bg-white p-3.5 text-[14px]">
              <div className="flex items-center gap-1.5 font-semibold text-[#18181B]">
                <MapPinIcon className="h-4 w-4 text-[#0F766E]" />
                <span>{activeZone.name}</span>
              </div>
              <p className="mt-1 text-[#6B6A65]">{activeZone.info}</p>
            </div>
          </section>

          <section className="min-w-0 rounded-md border border-[#E6E4DF] bg-white p-4 lg:col-span-5">
            <h2 className="pb-2 text-[15.5px] font-semibold text-[#18181B]">
              Around Green Haven
            </h2>
            <div className="divide-y divide-[#E6E4DF] text-[13.5px]">
              {LOCAL_GUIDE.map((item) => (
                <div key={item.name} className="py-2.5">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[#18181B]">{item.name}</span>
                    <span className="font-mono text-[12px] text-[#0F766E]">{item.dist}</span>
                  </div>
                  <p className="text-[#6B6A65]">
                    {item.category} · {item.note}
                  </p>
                </div>
              ))}
            </div>
          </section>
        </div>
      ) : null}

      {tab === "travel" ? <GuestGuidesRidesCard /> : null}
    </div>
  );
}

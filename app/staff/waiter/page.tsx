"use client";

import { useMemo, useState, type FormEvent } from "react";
import { StaffShell } from "@/components/staff/staff-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  controlBaseClass,
  FormField,
  NoticeBanner,
  primaryButtonClass,
  TabStrip,
} from "@/components/ui/form-field";
import { ALL_FLOOR_TABLES, formatSlotLabel, formatTicketLocation } from "@/lib/dining-tables";
import { useGuestPortalStore } from "@/lib/guest-store";
import { hotelActions, useHotelStore } from "@/lib/hotel-store";
import { formatMoneyFromNpr } from "@/lib/hotel-utils";
import type { KitchenTicketItem } from "@/lib/types";

type WaiterTab = "orders" | "new_order" | "tables";

export default function WaiterDashboardPage() {
  const { menuItems, kitchenTickets, rooms, bookings, settings } = useHotelStore();
  const guestPortal = useGuestPortalStore();

  const [tab, setTab] = useState<WaiterTab>("orders");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  // New Order composer state
  const [cart, setCart] = useState<Record<string, number>>({});
  const [selectedRoomNumber, setSelectedRoomNumber] = useState("");
  const [orderNotes, setOrderNotes] = useState("");

  const activeOrders = useMemo(
    () => kitchenTickets.filter((t) => t.status !== "Voided"),
    [kitchenTickets],
  );

  const reservations = useMemo(
    () =>
      guestPortal.facilityBookings.filter(
        (f) => f.facilityType === "Restaurant Table" && f.status !== "Rejected",
      ),
    [guestPortal.facilityBookings],
  );

  function updateQty(itemId: string, delta: number) {
    setCart((prev) => {
      const nextQty = (prev[itemId] ?? 0) + delta;
      if (nextQty <= 0) {
        const rest = { ...prev };
        delete rest[itemId];
        return rest;
      }
      return { ...prev, [itemId]: nextQty };
    });
  }

  const cartItems = useMemo(
    () =>
      menuItems
        .filter((m) => (cart[m.id] ?? 0) > 0)
        .map((m) => ({ item: m, quantity: cart[m.id] })),
    [cart, menuItems],
  );

  function handleCreateOrder(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (cartItems.length === 0) {
      setError("Add at least one menu item before submitting an order.");
      return;
    }

    setError("");
    setNotice("");

    const ticketItems: KitchenTicketItem[] = cartItems.map(({ item, quantity }) => ({
      menuItemId: item.id,
      name: item.name,
      qty: quantity,
      unitPriceNpr: item.priceNpr,
      isImportedLiquor: item.isImportedLiquor,
    }));

    const hasBarOnly = cartItems.every(
      ({ item }) => item.category === "Bar/Liquor" || item.category === "Beverage",
    );
    const checkedInBooking = selectedRoomNumber
      ? bookings.find(
          (b) => b.roomNumber === selectedRoomNumber && b.bookingStatus === "Checked-In",
        )
      : undefined;

    const noteClean = orderNotes.trim();
    const tableLabel = selectedRoomNumber
      ? `Room ${selectedRoomNumber}${noteClean ? ` · ${noteClean}` : ""}`
      : noteClean || "Table Walk-In";

    hotelActions.createPosTicket({
      kind: hasBarOnly ? "BOT" : "KOT",
      tableId: selectedRoomNumber ? "TBL-8" : "TBL-1",
      tableLabel,
      source: "POS Waiter",
      roomNumber: selectedRoomNumber || undefined,
      guestName: checkedInBooking?.guestName,
      items: ticketItems,
    });

    setCart({});
    setOrderNotes("");
    setSelectedRoomNumber("");
    setTab("orders");
    setNotice("Order sent to kitchen.");
  }

  const counts = useMemo(() => {
    const ready = activeOrders.filter((o) => o.status === "Ready");
    const inKitchen = activeOrders.filter(
      (o) => o.status === "Pending" || o.status === "Preparing",
    );
    const served = activeOrders.filter(
      (o) =>
        o.status === "Served" ||
        o.status === "Posted to Room" ||
        o.status === "Settled",
    );
    return { ready, inKitchen, served };
  }, [activeOrders]);

  return (
    <StaffShell
      role="waiter"
      title="Waiter & Dining Panel"
      subtitle="Deliver ready kitchen orders, submit new table/room orders, and view table bookings."
      onRefresh={() => setNotice("Dining queue refreshed.")}
    >
      {error ? (
        <div
          role="alert"
          className="rounded-md border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2.5 text-[12.5px] font-medium text-[#B91C1C]"
        >
          {error}
        </div>
      ) : null}

      {notice ? <NoticeBanner message={notice} onDismiss={() => setNotice("")} /> : null}

      {/* Compact Horizontal KPI Strip */}
      <section className="grid grid-cols-2 divide-x divide-y divide-[#E6E4DF] overflow-hidden rounded-md border border-[#E6E4DF] bg-white sm:grid-cols-4 sm:divide-y-0">
        {[
          { label: "Ready to Serve", value: counts.ready.length },
          { label: "In Kitchen", value: counts.inKitchen.length },
          { label: "Served", value: counts.served.length },
          { label: "Dining Tables", value: ALL_FLOOR_TABLES.length },
        ].map((metric) => (
          <div key={metric.label} className="px-4 py-3">
            <p className="text-[12.5px] font-medium text-[#6B6A65]">{metric.label}</p>
            <p className="mt-1 font-mono text-[22px] font-semibold tabular-nums text-[#18181B]">
              {metric.value}
            </p>
          </div>
        ))}
      </section>

      <TabStrip
        tabs={[
          { key: "orders", label: "Orders Queue", badge: counts.ready.length },
          { key: "new_order", label: "New Food Order", badge: menuItems.length },
          { key: "tables", label: "Tables & Reservations", badge: reservations.length },
        ]}
        activeKey={tab}
        onChange={setTab}
      />

      {tab === "orders" ? (
        <div className="space-y-4">
          {counts.ready.length > 0 ? (
            <section className="rounded-md border border-[#0F766E]/35 bg-white p-4">
              <h2 className="mb-3 text-[15px] font-semibold text-[#0F766E]">
                Ready for Delivery ({counts.ready.length})
              </h2>
              <ul className="divide-y divide-[#E6E4DF]">
                {counts.ready.map((order) => {
                  const total = Math.max(
                    0,
                    order.items.reduce((s, i) => s + i.qty * i.unitPriceNpr, 0) -
                      order.discountAmtNpr,
                  );
                  const loc = formatTicketLocation(order);
                  return (
                    <li
                      key={order.id}
                      className="flex flex-wrap items-center justify-between gap-3 py-3 text-[13.5px] first:pt-1 last:pb-0"
                    >
                      <div className="space-y-1">
                        <p className="font-medium text-[#18181B]">
                          Order {order.ticketNumber} ·{" "}
                          <span className="font-mono text-[#0F766E]">
                            {formatMoneyFromNpr(total, settings.currency, settings.nrbRates)}
                          </span>
                        </p>
                        <p className="text-[12.5px] text-[#52525B]">
                          {order.items.map((i) => `${i.qty}x ${i.name}`).join(", ")}
                        </p>
                        <p className="text-[12px] text-[#6B6A65]">
                          {loc.primary}
                          {loc.roomLabel ? ` · ${loc.roomLabel}` : ""}
                          {loc.guestLabel ? ` · ${loc.guestLabel}` : ""}
                        </p>
                      </div>
                      <Button
                        variant="primary"
                        onClick={() => {
                          hotelActions.advanceTicketStatus(order.id, "Served");
                          setNotice(`Order ${order.ticketNumber} marked as Served.`);
                        }}
                      >
                        Mark Served
                      </Button>
                    </li>
                  );
                })}
              </ul>
            </section>
          ) : null}

          <section className="rounded-md border border-[#E6E4DF] bg-white p-4">
            <h2 className="mb-3 text-[15px] font-semibold text-[#18181B]">
              All Dining Orders ({activeOrders.length})
            </h2>
            {activeOrders.length === 0 ? (
              <p className="text-[13px] text-[#6B6A65]">No food orders yet.</p>
            ) : (
              <ul className="divide-y divide-[#E6E4DF]">
                {activeOrders.map((order) => {
                  const total = Math.max(
                    0,
                    order.items.reduce((s, i) => s + i.qty * i.unitPriceNpr, 0) -
                      order.discountAmtNpr,
                  );
                  const loc = formatTicketLocation(order);
                  return (
                    <li
                      key={order.id}
                      className="flex flex-wrap items-center justify-between gap-3 py-3 text-[13.5px]"
                    >
                      <div className="space-y-0.5">
                        <p className="font-medium text-[#18181B]">
                          Order {order.ticketNumber} ·{" "}
                          <span className="font-mono text-[#0F766E]">
                            {formatMoneyFromNpr(total, settings.currency, settings.nrbRates)}
                          </span>
                        </p>
                        <p className="text-[12.5px] text-[#52525B]">
                          {order.items.map((i) => `${i.qty}x ${i.name}`).join(", ")}
                        </p>
                        <p className="text-[12px] text-[#6B6A65]">
                          {loc.primary}
                          {loc.roomLabel ? ` · ${loc.roomLabel}` : ""}
                          {loc.guestLabel ? ` · ${loc.guestLabel}` : ""}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant={order.status === "Ready" ? "teal" : "default"}>
                          {order.status}
                        </Badge>
                        {order.status === "Ready" ? (
                          <Button
                            variant="primary"
                            onClick={() => {
                              hotelActions.advanceTicketStatus(order.id, "Served");
                              setNotice(`Order ${order.ticketNumber} marked as Served.`);
                            }}
                          >
                            Mark Served
                          </Button>
                        ) : null}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
      ) : null}

      {tab === "new_order" ? (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <section className="rounded-md border border-[#E6E4DF] bg-white p-4 lg:col-span-7">
            <h2 className="mb-3 text-[15px] font-semibold text-[#18181B]">
              Menu ({menuItems.length})
            </h2>
            {menuItems.length === 0 ? (
              <p className="text-[13px] text-[#6B6A65]">No menu items loaded.</p>
            ) : (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {menuItems.map((item) => {
                  const qty = cart[item.id] ?? 0;
                  return (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-2 rounded-md border border-[#E6E4DF] px-3 py-2.5 text-[13.5px]"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-medium text-[#18181B]">{item.name}</p>
                        <p className="font-mono text-[12px] text-[#0F766E]">
                          {formatMoneyFromNpr(
                            item.priceNpr,
                            settings.currency,
                            settings.nrbRates,
                          )}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-1.5">
                        {qty > 0 ? (
                          <>
                            <Button
                              type="button"
                              variant="secondary"
                              onClick={() => updateQty(item.id, -1)}
                            >
                              -
                            </Button>
                            <span className="w-5 text-center font-mono text-[13px] font-semibold">
                              {qty}
                            </span>
                          </>
                        ) : null}
                        <Button
                          type="button"
                          variant="secondary"
                          onClick={() => updateQty(item.id, 1)}
                        >
                          +
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          <form
            onSubmit={handleCreateOrder}
            className="space-y-4 rounded-md border border-[#E6E4DF] bg-white p-4 lg:col-span-5"
          >
            <h2 className="text-[15px] font-semibold text-[#18181B]">
              Order Summary ({cartItems.reduce((sum, c) => sum + c.quantity, 0)} items)
            </h2>

            {cartItems.length === 0 ? (
              <p className="text-[13px] text-[#6B6A65]">
                Select items from the menu to start a new order.
              </p>
            ) : (
              <ul className="divide-y divide-[#E6E4DF] rounded-md border border-[#E6E4DF]">
                {cartItems.map(({ item, quantity }) => (
                  <li
                    key={item.id}
                    className="flex items-center justify-between gap-2 px-3 py-2 text-[13px]"
                  >
                    <span className="min-w-0 truncate font-medium text-[#18181B]">
                      {quantity}x {item.name}
                    </span>
                    <span className="font-mono text-[#0F766E]">
                      {formatMoneyFromNpr(
                        item.priceNpr * quantity,
                        settings.currency,
                        settings.nrbRates,
                      )}
                    </span>
                  </li>
                ))}
              </ul>
            )}

            {rooms.length > 0 ? (
              <FormField label="Room (Optional)" htmlFor="waiter-order-room">
                <select
                  id="waiter-order-room"
                  value={selectedRoomNumber}
                  onChange={(e) => setSelectedRoomNumber(e.target.value)}
                  className={`${controlBaseClass} select-chevron`}
                >
                  <option value="">Table / Walk-in order</option>
                  {rooms.map((r) => (
                    <option key={r.id} value={r.roomNumber}>
                      Room {r.roomNumber} — {r.category}
                    </option>
                  ))}
                </select>
              </FormField>
            ) : null}

            <FormField label="Table / Delivery Note" htmlFor="waiter-order-notes">
              <input
                id="waiter-order-notes"
                type="text"
                value={orderNotes}
                onChange={(e) => setOrderNotes(e.target.value)}
                placeholder="e.g. Table T03, extra spicy"
                className={controlBaseClass}
              />
            </FormField>

            <button
              type="submit"
              disabled={cartItems.length === 0}
              className={`${primaryButtonClass} w-full justify-center disabled:opacity-60`}
            >
              Send Order to Kitchen
            </button>
          </form>
        </div>
      ) : null}

      {tab === "tables" ? (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <section className="rounded-md border border-[#E6E4DF] bg-white p-4 lg:col-span-6">
            <h2 className="mb-3 text-[15px] font-semibold text-[#18181B]">
              Dining Tables ({ALL_FLOOR_TABLES.length})
            </h2>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {ALL_FLOOR_TABLES.map((t) => (
                <div
                  key={t.id}
                  className="rounded-md border border-[#E6E4DF] bg-[#F8F7F4] p-3 text-center"
                >
                  <p className="font-mono text-[16px] font-bold text-[#18181B]">{t.id}</p>
                  <p className="mt-0.5 text-[12px] text-[#6B6A65]">
                    {t.areaKey} · {t.seats} seats
                  </p>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-md border border-[#E6E4DF] bg-white p-4 lg:col-span-6">
            <h2 className="mb-3 text-[15px] font-semibold text-[#18181B]">
              Table Reservations ({reservations.length})
            </h2>
            {reservations.length === 0 ? (
              <p className="text-[13px] text-[#6B6A65]">No active table reservations.</p>
            ) : (
              <ul className="divide-y divide-[#E6E4DF]">
                {reservations.map((res) => (
                  <li
                    key={res.id}
                    className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-[13px]"
                  >
                    <div>
                      <p className="font-medium text-[#18181B]">
                        {res.title} ·{" "}
                        <span className="font-mono">{res.guests} guests</span>
                      </p>
                      <p className="font-mono text-[12px] text-[#6B6A65]">
                        {res.date} · {formatSlotLabel(res.timeSlot)}
                        {res.guestName ? ` · ${res.guestName}` : ""}
                      </p>
                    </div>
                    <Badge variant="teal">{res.status}</Badge>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      ) : null}
    </StaffShell>
  );
}

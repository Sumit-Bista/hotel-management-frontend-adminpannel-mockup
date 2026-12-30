"use client";

import { useMemo, useState } from "react";
import { PlusIcon } from "./guest-icons";
import { useActiveGuestContext } from "./use-active-guest";
import {
  compactActionButtonClass,
  NoticeBanner,
  primaryButtonClass,
  SearchInput,
} from "@/components/ui/form-field";
import { PageHeader } from "@/components/ui/page-header";
import { StatusBadge } from "@/components/ui/status-badge";
import {
  EXTRA_GUEST_DISHES,
  GUEST_MENU_ENRICHMENTS,
} from "@/lib/guest-store";
import { hotelActions } from "@/lib/hotel-store";
import { formatMoneyFromNpr } from "@/lib/hotel-utils";
import type { MealPlan } from "@/lib/types";

interface Dish {
  id: string;
  name: string;
  category: string;
  priceNpr: number;
  description: string;
  includedInPlans: MealPlan[];
  inStock: boolean;
  prepMins: number;
  isImportedLiquor: boolean;
  isAdminMenu: boolean;
}

interface OrderLine {
  dish: Dish;
  qty: number;
}

const foodPhotos = {
  dumplings: "https://images.unsplash.com/photo-1563245372-f21724e3856d?auto=format&fit=crop&w=900&q=85",
  curry: "https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?auto=format&fit=crop&w=900&q=85",
  rice: "https://images.unsplash.com/photo-1512058564366-18510be2db19?auto=format&fit=crop&w=900&q=85",
  fish: "https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?auto=format&fit=crop&w=900&q=85",
  tea: "https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=900&q=85",
  dessert: "https://images.unsplash.com/photo-1488477181946-6428a0291777?auto=format&fit=crop&w=900&q=85",
  breakfast: "https://images.unsplash.com/photo-1533089860892-a7c6f0a88666?auto=format&fit=crop&w=900&q=85",
  salad: "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=900&q=85",
  drinks: "https://images.unsplash.com/photo-1535958636474-b021ee887b13?auto=format&fit=crop&w=900&q=85",
  plate: "https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=900&q=85",
};

function getDishPhoto(name: string, category: string): string {
  const text = `${name} ${category}`.toLowerCase();
  if (/momo|dumpling/.test(text)) return foodPhotos.dumplings;
  if (/curry|dal|lentil/.test(text)) return foodPhotos.curry;
  if (/rice|bhat|thali/.test(text)) return foodPhotos.rice;
  if (/fish|trout|salmon/.test(text)) return foodPhotos.fish;
  if (/tea|coffee|chai|latte/.test(text)) return foodPhotos.tea;
  if (/tart|cake|dessert|gelato|sweet/.test(text)) return foodPhotos.dessert;
  if (/breakfast|egg|toast|pancake/.test(text)) return foodPhotos.breakfast;
  if (/salad|quinoa|avocado|vegan/.test(text)) return foodPhotos.salad;
  if (/beer|lager|wine|drink|juice|bar|liquor/.test(text)) return foodPhotos.drinks;
  return foodPhotos.plate;
}

export function GuestDiningView() {
  const { hotel, booking } = useActiveGuestContext();
  const [query, setQuery] = useState("");
  const [order, setOrder] = useState<OrderLine[]>([]);
  const [notice, setNotice] = useState("");

  const dishes = useMemo<Dish[]>(() => {
    const menuDishes: Dish[] = hotel.menuItems
      .filter((item) => item.category !== "Spa/Activity")
      .map((item) => {
        const details = GUEST_MENU_ENRICHMENTS.find((entry) => entry.menuItemId === item.id);
        return {
          id: item.id,
          name: item.name,
          category: item.category,
          priceNpr: item.priceNpr,
          description: details?.description ?? item.category,
          includedInPlans: details?.includedInPlans ?? [],
          inStock: details?.inStock ?? true,
          prepMins: details?.prepMins ?? 15,
          isImportedLiquor: item.isImportedLiquor,
          isAdminMenu: true,
        };
      });
    const extras: Dish[] = EXTRA_GUEST_DISHES.map((item) => ({
      id: item.id,
      name: item.name,
      category: item.category,
      priceNpr: item.priceNpr,
      description: item.description,
      includedInPlans: item.includedInPlans,
      inStock: item.inStock,
      prepMins: item.prepMins,
      isImportedLiquor: false,
      isAdminMenu: false,
    }));
    return [...menuDishes, ...extras];
  }, [hotel.menuItems]);

  const visibleDishes = useMemo(() => {
    const search = query.trim().toLowerCase();
    return search
      ? dishes.filter((item) => `${item.name} ${item.description} ${item.category}`.toLowerCase().includes(search))
      : dishes;
  }, [dishes, query]);

  const activeKitchenTickets = useMemo(() => {
    if (!booking) return [];
    return hotel.kitchenTickets.filter(
      (ticket) => ticket.roomNumber === booking.roomNumber && ["Pending", "Preparing", "Ready"].includes(ticket.status),
    );
  }, [booking, hotel.kitchenTickets]);

  const waitingForGuest = useMemo(() => {
    const quantities = new Map<string, number>();
    for (const ticket of activeKitchenTickets) {
      for (const item of ticket.items) quantities.set(item.name, (quantities.get(item.name) ?? 0) + item.qty);
    }
    return Array.from(quantities, ([name, qty]) => ({ name, qty }));
  }, [activeKitchenTickets]);

  const activeBooking = booking;
  if (!activeBooking) return null;

  function priceFor(dish: Dish) {
    if (!booking) return dish.priceNpr;
    return dish.includedInPlans.includes(booking.mealPlan) ? 0 : dish.priceNpr;
  }

  function addDish(dish: Dish) {
    if (!dish.inStock) return;
    setOrder((current) => {
      const existing = current.find((line) => line.dish.id === dish.id);
      return existing
        ? current.map((line) => line.dish.id === dish.id ? { ...line, qty: line.qty + 1 } : line)
        : [...current, { dish, qty: 1 }];
    });
  }

  function changeQuantity(dishId: string, change: number) {
    setOrder((current) => current
      .map((line) => line.dish.id === dishId ? { ...line, qty: line.qty + change } : line)
      .filter((line) => line.qty > 0));
  }

  const orderTotal = order.reduce((total, line) => total + priceFor(line.dish) * line.qty, 0);
  const orderCount = order.reduce((total, line) => total + line.qty, 0);

  function placeOrder() {
    if (!booking || order.length === 0) return;
    const ticket = hotelActions.placeGuestRoomOrder({
      roomNumber: booking.roomNumber,
      guestName: booking.guestName,
      bookingId: booking.id,
      items: order.map(({ dish, qty }) => ({
        menuItemId: dish.isAdminMenu ? dish.id : "MENU-1",
        name: dish.name,
        qty,
        unitPriceNpr: priceFor(dish),
        isImportedLiquor: dish.isImportedLiquor,
      })),
      chargeToRoom: true,
      deliverySpot: "Room Delivery",
    });
    setOrder([]);
    setNotice(`Order ${ticket} placed for Room ${booking.roomNumber}.`);
  }

  return (
    <div className="space-y-4">
      <PageHeader title="Dining" description={`Room ${activeBooking.roomNumber}`} />
      <NoticeBanner message={notice} onDismiss={() => setNotice("")} />

      <div className="flex items-center justify-between gap-3 rounded-md border border-[#E6E4DF] bg-white p-3.5 lg:hidden">
        <div className="min-w-0">
          <p className="text-[13.5px] font-semibold text-[#18181B]">
            Your order ({orderCount} {orderCount === 1 ? "item" : "items"})
          </p>
          <p className="font-mono text-[12.5px] text-[#6B6A65]">
            {formatMoneyFromNpr(orderTotal, hotel.settings.currency, hotel.settings.nrbRates)}
          </p>
        </div>
        <a href="#guest-dining-order" className={`${compactActionButtonClass} shrink-0`}>
          Review Order ↓
        </a>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
          <aside id="guest-dining-order" className="order-2 h-fit rounded-md border border-[#E6E4DF] bg-white p-4 sm:p-5 lg:sticky lg:top-28 lg:order-2">
            <div className="flex items-center justify-between border-b border-[#E6E4DF] pb-3">
              <h2 className="text-[15px] font-semibold text-[#18181B]">Your order</h2>
              <span className="font-mono text-[12.5px] font-medium text-[#0F766E]">
                {orderCount} {orderCount === 1 ? "item" : "items"}
              </span>
            </div>

            {order.length === 0 ? (
              <p className="py-5 text-[13px] text-[#6B6A65]">Choose a dish to start your order.</p>
            ) : (
              <div className="divide-y divide-[#E6E4DF]">
                {order.map(({ dish, qty }) => (
                  <div key={dish.id} className="flex items-center justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <p className="truncate text-[13.5px] font-medium text-[#18181B]">{dish.name}</p>
                      <p className="mt-0.5 font-mono text-[12px] text-[#6B6A65]">
                        {formatMoneyFromNpr(priceFor(dish) * qty, hotel.settings.currency, hotel.settings.nrbRates)}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <button type="button" aria-label={`Remove one ${dish.name}`} onClick={() => changeQuantity(dish.id, -1)} className={compactActionButtonClass}>−</button>
                      <span className="w-4 text-center font-mono text-[13px]">{qty}</span>
                      <button type="button" aria-label={`Add one ${dish.name}`} onClick={() => changeQuantity(dish.id, 1)} className={compactActionButtonClass}>+</button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="mt-1 flex items-center justify-between border-t border-[#E6E4DF] py-3 text-[14px] font-semibold text-[#18181B]">
              <span>Total</span>
              <span className="font-mono tabular-nums">{formatMoneyFromNpr(orderTotal, hotel.settings.currency, hotel.settings.nrbRates)}</span>
            </div>
            <p className="mb-3 text-[12px] text-[#6B6A65]">
              Delivered to Room {activeBooking.roomNumber} · Charged to room
            </p>
            <button type="button" onClick={placeOrder} disabled={order.length === 0} className={`${primaryButtonClass} w-full justify-center py-2.5`}>
              Place order
            </button>

            <div className="mt-5 border-t border-[#E6E4DF] pt-4">
              <h3 className="text-[13px] font-semibold text-[#18181B]">Ordered dishes</h3>
              {waitingForGuest.length === 0 ? (
                <p className="mt-2 text-[12.5px] text-[#6B6A65]">No open dishes right now.</p>
              ) : (
                <ul className="mt-2 space-y-1.5">
                  {waitingForGuest.map((item) => (
                    <li key={item.name} className="flex justify-between gap-3 text-[12.5px] text-[#6B6A65]">
                      <span>{item.name}</span>
                      <span className="shrink-0 font-mono">×{item.qty}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </aside>

          <section className="order-1 min-w-0 lg:order-1">
            <SearchInput value={query} onChange={setQuery} placeholder="Search the menu" ariaLabel="Search menu items" className="mb-4 max-w-xl" />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {visibleDishes.map((dish) => {
                const included = dish.includedInPlans.includes(activeBooking.mealPlan);
                return (
                  <article key={dish.id} className="flex h-full flex-col overflow-hidden rounded-md border border-[#E6E4DF] bg-white">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={getDishPhoto(dish.name, dish.category)} alt={dish.name} loading="lazy" className="h-40 w-full shrink-0 object-cover" />
                    <div className="flex flex-1 flex-col p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-[12px] font-medium text-[#6B6A65]">{dish.category} · <span className="font-mono">{dish.prepMins}m</span></p>
                          <h3 className="mt-0.5 text-[15px] font-semibold leading-snug text-[#18181B]">{dish.name}</h3>
                        </div>
                        <span className="shrink-0 font-mono text-[12.5px] font-semibold text-[#0F766E]">
                          {included ? "Included" : formatMoneyFromNpr(dish.priceNpr, hotel.settings.currency, hotel.settings.nrbRates)}
                        </span>
                      </div>
                      <p className="mt-2 flex-1 text-[13px] leading-relaxed text-[#6B6A65]">{dish.description}</p>
                      {dish.inStock ? (
                        <button type="button" onClick={() => addDish(dish)} className="mt-4 inline-flex items-center justify-center gap-1.5 rounded-md border border-[#D5D2CA] bg-white px-3 py-2 text-[13px] font-medium text-[#18181B] transition-colors hover:border-[#0F766E] hover:text-[#0F766E]">
                          <PlusIcon className="h-4 w-4" />
                          Add to order
                        </button>
                      ) : (
                        <div className="mt-4">
                          <StatusBadge label="Sold Out" tone="red" />
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
            {visibleDishes.length === 0 ? <p className="rounded-md border border-dashed border-[#D5D2CA] bg-white p-8 text-center text-[13.5px] text-[#6B6A65]">No dishes match that search.</p> : null}
          </section>
      </div>
    </div>
  );
}

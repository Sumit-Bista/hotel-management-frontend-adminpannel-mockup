"use client";

import { useState, type FormEvent } from "react";
import { DataState } from "@/components/ui/data-state";
import { controlBaseClass, FormField, primaryButtonClass } from "@/components/ui/form-field";
import { Sheet } from "@/components/ui/sheet";
import { hotelActions, useHotelStore } from "@/lib/hotel-store";
import { formatMoneyFromNpr } from "@/lib/hotel-utils";

export function MenuBuilderSheet({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { menuItems, settings } = useHotelStore();
  const [foodName, setFoodName] = useState("");
  const [price, setPrice] = useState("");
  const [error, setError] = useState("");

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const cleanName = foodName.trim();
    if (!cleanName) {
      setError("Food name is required.");
      return;
    }
    const parsedPrice = Number(price);
    if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
      setError("Price must be greater than 0.");
      return;
    }

    setError("");
    hotelActions.upsertMenuItem({
      name: cleanName,
      priceNpr: parsedPrice,
    });
    setFoodName("");
    setPrice("");
  }

  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      title="Menu Builder"
      description="Create and manage dining menu items"
    >
      <div className="space-y-5">
        <form onSubmit={handleSubmit} className="space-y-3.5" noValidate>
          {error ? (
            <div
              role="alert"
              className="rounded-md border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-[12.5px] font-medium text-[#B91C1C]"
            >
              {error}
            </div>
          ) : null}

          <FormField label="Food Name" htmlFor="menu-builder-name" required>
            <input
              id="menu-builder-name"
              type="text"
              value={foodName}
              onChange={(e) => setFoodName(e.target.value)}
              placeholder="e.g. Chicken Mo:Mo"
              className={controlBaseClass}
            />
          </FormField>

          <FormField label="Price" htmlFor="menu-builder-price" required>
            <input
              id="menu-builder-price"
              type="number"
              min="0.01"
              step="0.01"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder="e.g. 250"
              className={controlBaseClass}
            />
          </FormField>

          <button
            type="submit"
            className={`${primaryButtonClass} w-full justify-center`}
          >
            Add Menu Item
          </button>
        </form>

        <div className="border-t border-[#E6E4DF] pt-4">
          <div className="mb-2 flex items-center justify-between">
            <h3 className="text-[13px] font-semibold text-[#18181B]">
              Menu Items ({menuItems.length})
            </h3>
          </div>
          {menuItems.length === 0 ? (
            <DataState kind="empty" title="No menu items loaded yet." />
          ) : (
            <ul className="divide-y divide-[#E6E4DF] rounded-md border border-[#E6E4DF] bg-[#F8F7F4]">
              {menuItems.map((item) => (
                <li
                  key={item.id}
                  className="flex items-center justify-between px-3 py-2 text-[13px]"
                >
                  <span className="font-medium text-[#18181B]">{item.name}</span>
                  <span className="font-mono text-[#0F766E]">
                    {formatMoneyFromNpr(
                      item.priceNpr,
                      settings.currency,
                      settings.nrbRates,
                    )}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </Sheet>
  );
}

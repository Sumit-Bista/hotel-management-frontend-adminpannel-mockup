"use client";

import { useState, type FormEvent } from "react";
import { PageHeader } from "@/components/ui/page-header";
import { controlBaseClass, FormField, primaryButtonClass } from "@/components/ui/form-field";
import { Button } from "@/components/ui/button";
import { hotelActions, useHotelStore } from "@/lib/hotel-store";
import { formatMoneyFromNpr } from "@/lib/hotel-utils";

function validateMenuItem(foodName: string, priceRaw: string) {
  const cleanName = foodName.trim();
  if (!cleanName) {
    return { ok: false as const, error: "Food name is required." };
  }
  const price = Number(priceRaw);
  if (!Number.isFinite(price) || Number.isNaN(price)) {
    return { ok: false as const, error: "Price must be a number." };
  }
  if (price <= 0) {
    return { ok: false as const, error: "Price must be greater than 0." };
  }
  return { ok: true as const, data: { foodName: cleanName, price } };
}

export default function AdminMenuBuilderPage() {
  const { menuItems, settings } = useHotelStore();
  const [foodName, setFoodName] = useState("");
  const [price, setPrice] = useState("");
  const [error, setError] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editPrice, setEditPrice] = useState("");

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const parsed = validateMenuItem(foodName, price);
    if (!parsed.ok) {
      setError(parsed.error);
      return;
    }

    setError("");
    hotelActions.upsertMenuItem({
      name: parsed.data.foodName,
      priceNpr: parsed.data.price,
    });
    setFoodName("");
    setPrice("");
  }

  function handleSaveEdit(itemId: string) {
    const parsed = validateMenuItem(editName, editPrice);
    if (!parsed.ok) {
      setError(parsed.error);
      return;
    }
    setError("");
    hotelActions.upsertMenuItem({
      id: itemId,
      name: parsed.data.foodName,
      priceNpr: parsed.data.price,
    });
    setEditingId(null);
  }

  function handleDelete(itemId: string) {
    setError("");
    hotelActions.deleteMenuItem(itemId);
  }

  return (
    <div className="grid grid-cols-1 gap-5">
      <PageHeader title="Menu Builder" />

      {error ? (
        <div
          role="alert"
          className="rounded-md border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2.5 text-[12.5px] font-medium text-[#B91C1C]"
        >
          {error}
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-md border border-[#E6E4DF] bg-white p-5 lg:col-span-4"
          noValidate
        >
          <h2 className="text-[16px] font-semibold text-[#18181B]">Add Menu Item</h2>

          <FormField label="Food Name" htmlFor="menu-food-name" required>
            <input
              id="menu-food-name"
              type="text"
              value={foodName}
              onChange={(e) => setFoodName(e.target.value)}
              placeholder="e.g. Chicken Mo:Mo"
              className={controlBaseClass}
            />
          </FormField>

          <FormField label="Price" htmlFor="menu-price" required>
            <input
              id="menu-price"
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

        <section className="rounded-md border border-[#E6E4DF] bg-white p-5 lg:col-span-8">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-[16px] font-semibold text-[#18181B]">
              Menu Items ({menuItems.length})
            </h2>
          </div>

          {menuItems.length === 0 ? (
            <p className="text-[13px] text-[#6B6A65]">No menu items found.</p>
          ) : (
            <ul className="divide-y divide-[#E6E4DF] rounded-md border border-[#E6E4DF]">
              {menuItems.map((item) => (
                <li
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-[13.5px]"
                >
                  {editingId === item.id ? (
                    <div className="flex w-full flex-wrap items-center gap-2">
                      <input
                        type="text"
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        className={`${controlBaseClass} max-w-xs`}
                      />
                      <input
                        type="number"
                        min="0.01"
                        step="0.01"
                        value={editPrice}
                        onChange={(e) => setEditPrice(e.target.value)}
                        className={`${controlBaseClass} w-28`}
                      />
                      <Button
                        variant="primary"
                        onClick={() => handleSaveEdit(item.id)}
                      >
                        Save
                      </Button>
                      <Button
                        variant="ghost"
                        onClick={() => setEditingId(null)}
                      >
                        Cancel
                      </Button>
                    </div>
                  ) : (
                    <>
                      <div className="min-w-0">
                        <span className="font-medium text-[#18181B]">{item.name}</span>
                        <span className="ml-2 text-[12px] text-[#6B6A65]">
                          {item.category}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-medium text-[#0F766E]">
                          {formatMoneyFromNpr(
                            item.priceNpr,
                            settings.currency,
                            settings.nrbRates,
                          )}
                        </span>
                        <Button
                          variant="ghost"
                          onClick={() => {
                            setEditingId(item.id);
                            setEditName(item.name);
                            setEditPrice(String(item.priceNpr));
                          }}
                        >
                          Edit
                        </Button>
                        <Button
                          variant="ghost"
                          onClick={() => handleDelete(item.id)}
                          className="text-[#B91C1C] hover:bg-[#FEF2F2] hover:text-[#B91C1C]"
                        >
                          Delete
                        </Button>
                      </div>
                    </>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

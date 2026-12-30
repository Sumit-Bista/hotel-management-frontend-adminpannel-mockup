"use client";

import { useId, useMemo, useState, type FormEvent } from "react";
import { CloseIcon, PlusIcon } from "@/components/icons";
import {
  compactActionButtonClass,
  compactDangerActionClass,
  controlBaseClass,
  FormField,
  primaryButtonClass,
  secondaryButtonClass,
} from "@/components/ui/form-field";
import { SlideOver } from "@/components/ui/slide-over";
import { hotelActions, useHotelStore } from "@/lib/hotel-store";
import { calculateInvoiceTotals, formatCurrency } from "@/lib/hotel-utils";
import type {
  ExtraCharge,
  ExtraChargeCategory,
  Invoice,
  PaymentMethod,
} from "@/lib/types";

const EXTRA_CATEGORIES: ExtraChargeCategory[] = [
  "Restaurant/Bar",
  "Room Service",
  "Minibar",
  "Laundry",
  "Spa/Activities",
  "Airport Transfer",
  "Banquets/Events",
  "Early/Late Fee",
];

const PAYMENT_METHODS: PaymentMethod[] = [
  "Cash",
  "Card",
  "eSewa",
  "Khalti",
  "Fonepay QR",
  "ConnectIPS",
  "IME Pay",
  "OTA Virtual Card",
  "City Ledger",
];

function InvoiceFormContent({
  invoice,
  onClose,
}: {
  invoice: Invoice | null;
  onClose: () => void;
}) {
  const { bookings, cityLedger, today } = useHotelStore();
  const baseId = useId();
  const isFinalized = Boolean(invoice?.finalized);

  const [bookingRef, setBookingRef] = useState(
    invoice?.bookingRef ?? bookings[0]?.id ?? "",
  );
  const [guestName, setGuestName] = useState(
    invoice?.guestName ?? bookings[0]?.guestName ?? "",
  );
  const [roomNumber, setRoomNumber] = useState(
    invoice?.roomNumber ?? bookings[0]?.roomNumber ?? "",
  );
  const [department, setDepartment] = useState<Invoice["department"]>(
    invoice?.department ?? "Rooms",
  );
  const [roomChargesNpr, setRoomChargesNpr] = useState(
    String(invoice?.roomChargesNpr ?? bookings[0]?.totalAmountNpr ?? 0),
  );
  const [extraCharges, setExtraCharges] = useState<ExtraCharge[]>(
    invoice?.extraCharges ?? [],
  );
  const [discountNpr, setDiscountNpr] = useState(String(invoice?.discountNpr ?? 0));
  const [voluntaryTipNpr, setVoluntaryTipNpr] = useState(
    String(invoice?.voluntaryTipNpr ?? 0),
  );
  const [paidAmountNpr, setPaidAmountNpr] = useState(
    String(invoice?.paidAmountNpr ?? 0),
  );
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(
    invoice?.paymentMethod ?? "Fonepay QR",
  );
  const [splitToCityLedger, setSplitToCityLedger] = useState(
    invoice?.splitToCityLedger ?? false,
  );
  const [cityLedgerAccountId, setCityLedgerAccountId] = useState(
    invoice?.cityLedgerAccountId ?? cityLedger[0]?.id ?? "",
  );
  const [issuedDate, setIssuedDate] = useState(invoice?.issuedDate ?? today);
  const [notes, setNotes] = useState(invoice?.notes ?? "");

  // Extra charge quick add state
  const [newCategory, setNewCategory] = useState<ExtraChargeCategory>("Restaurant/Bar");
  const [newDesc, setNewDesc] = useState("");
  const [newAmount, setNewAmount] = useState("");

  // Credit Note state for finalized bills
  const [cnAmount, setCnAmount] = useState("");
  const [cnReason, setCnReason] = useState("");

  const [error, setError] = useState("");

  const totals = useMemo(
    () =>
      calculateInvoiceTotals(
        {
          roomChargesNpr: Number(roomChargesNpr) || 0,
          extraCharges,
          discountNpr: Number(discountNpr) || 0,
          applyLuxuryTax: false,
          applyVat: false,
          voluntaryTipNpr: Number(voluntaryTipNpr) || 0,
          paidAmountNpr: Number(paidAmountNpr) || 0,
          splitToCityLedger,
          creditNotes: invoice?.creditNotes ?? [],
        },
        0,
        0,
        false,
      ),
    [
      roomChargesNpr,
      extraCharges,
      discountNpr,
      voluntaryTipNpr,
      paidAmountNpr,
      splitToCityLedger,
      invoice?.creditNotes,
    ],
  );

  function handleBookingChange(nextRef: string) {
    setBookingRef(nextRef);
    const b = bookings.find((bk) => bk.id === nextRef);
    if (b) {
      setGuestName(b.guestName);
      setRoomNumber(b.roomNumber);
      setRoomChargesNpr(String(b.totalAmountNpr));
      setSplitToCityLedger(b.splitFolio);
      if (b.cityLedgerAccountId) setCityLedgerAccountId(b.cityLedgerAccountId);
    }
  }

  function addExtraLine() {
    const amt = Math.max(0, Number(newAmount) || 0);
    if (amt <= 0) return;
    setExtraCharges((prev) => [
      ...prev,
      {
        id: `EC-${prev.length + 1}-${Math.round(amt)}`,
        category: newCategory,
        description: newDesc.trim() || newCategory,
        amountNpr: amt,
      },
    ]);
    setNewDesc("");
    setNewAmount("");
  }

  function removeExtraLine(id: string) {
    setExtraCharges((prev) => prev.filter((item) => item.id !== id));
  }

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (isFinalized) return;
    if (!guestName.trim()) {
      setError("Guest name is required.");
      return;
    }

    hotelActions.upsertInvoice({
      id: invoice?.id,
      invoiceNumber: invoice?.invoiceNumber,
      bookingRef: bookingRef.trim() || "DIRECT",
      guestName,
      roomNumber,
      department,
      roomChargesNpr: Math.max(0, Number(roomChargesNpr) || 0),
      extraCharges,
      discountNpr: Math.max(0, Number(discountNpr) || 0),
      applyLuxuryTax: false,
      applyVat: false,
      voluntaryTipNpr: Math.max(0, Number(voluntaryTipNpr) || 0),
      currency: "NPR",
      exchangeRateToNpr: 1,
      paidAmountNpr: Math.max(0, Number(paidAmountNpr) || 0),
      paymentMethod,
      splitToCityLedger,
      cityLedgerAccountId: splitToCityLedger ? cityLedgerAccountId : undefined,
      cbmsSynced: invoice?.cbmsSynced ?? false,
      finalized: invoice?.finalized ?? false,
      creditNotes: invoice?.creditNotes ?? [],
      issuedDate,
      notes,
    });
    onClose();
  }

  return (
    <div className="space-y-4">
      {isFinalized ? (
        <div className="rounded border border-[#E6E4DF] border-l-2 border-l-[#D97706] bg-white p-3.5 text-[14px] text-[#52525B]">
          <p className="font-medium text-[#18181B]">
            Finalized Bill Locked ({invoice?.invoiceNumber})
          </p>
          <p className="mt-1">
            Finalized bills cannot be edited or deleted. Issue a Refund / Adjustment Note below if needed.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <input
              type="number"
              min={1}
              value={cnAmount}
              onChange={(e) => setCnAmount(e.target.value)}
              placeholder="Refund amt (Rs.)"
              className="w-full rounded border border-[#D5D2CA] bg-white px-2.5 py-1.5 font-mono text-[14px] sm:w-36"
            />
            <input
              type="text"
              value={cnReason}
              onChange={(e) => setCnReason(e.target.value)}
              placeholder="Reason for refund / adjustment"
              className="w-full rounded border border-[#D5D2CA] bg-white px-2.5 py-1.5 text-[14px] sm:w-auto sm:min-w-[180px] sm:flex-1"
            />
            <button
              type="button"
              onClick={() => {
                const amt = Number(cnAmount) || 0;
                if (!invoice || amt <= 0 || !cnReason.trim()) return;
                hotelActions.issueCreditNote(invoice.id, amt, cnReason);
                setCnAmount("");
                setCnReason("");
              }}
              className={compactActionButtonClass}
            >
              Add Refund Note
            </button>
          </div>
          {(invoice?.creditNotes?.length ?? 0) > 0 ? (
            <ul className="mt-2.5 space-y-1 border-t border-[#E6E4DF] pt-2 font-mono text-[13px]">
              {invoice?.creditNotes.map((cn) => (
                <li key={cn.id}>
                  {cn.number} (-Rs. {cn.amountNpr}): {cn.reason}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}

      <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-3.5 sm:grid-cols-12">
        {error ? (
          <div className="rounded border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-[14px] text-[#B91C1C] sm:col-span-12">
            {error}
          </div>
        ) : null}

        <FormField label="Link Booking" htmlFor={`${baseId}-bk`} className="sm:col-span-6">
          <select
            id={`${baseId}-bk`}
            disabled={isFinalized}
            value={bookingRef}
            onChange={(e) => handleBookingChange(e.target.value)}
            className={controlBaseClass}
          >
            {bookings.map((b) => (
              <option key={b.id} value={b.id}>
                {b.id} · Rm {b.roomNumber} · {b.guestName}
              </option>
            ))}
            <option value="WALKIN-POS">Direct / Non-Room Event Folio</option>
          </select>
        </FormField>

        <FormField label="Department" htmlFor={`${baseId}-dept`} className="sm:col-span-6">
          <select
            id={`${baseId}-dept`}
            disabled={isFinalized}
            value={department}
            onChange={(e) => setDepartment(e.target.value as Invoice["department"])}
            className={controlBaseClass}
          >
            <option value="Rooms">Rooms</option>
            <option value="F&B">F&amp;B</option>
            <option value="Banquets">Banquets</option>
            <option value="Spa">Spa</option>
          </select>
        </FormField>

        <FormField label="Guest Name" htmlFor={`${baseId}-gn`} className="sm:col-span-6">
          <input
            id={`${baseId}-gn`}
            disabled={isFinalized}
            type="text"
            value={guestName}
            onChange={(e) => setGuestName(e.target.value)}
            className={controlBaseClass}
            required
          />
        </FormField>

        <FormField label="Room / Reference" htmlFor={`${baseId}-rm`} className="sm:col-span-3">
          <input
            id={`${baseId}-rm`}
            disabled={isFinalized}
            type="text"
            value={roomNumber}
            onChange={(e) => setRoomNumber(e.target.value)}
            className={controlBaseClass}
          />
        </FormField>

        <FormField label="Issued Date" htmlFor={`${baseId}-dt`} className="sm:col-span-3">
          <input
            id={`${baseId}-dt`}
            disabled={isFinalized}
            type="date"
            value={issuedDate}
            onChange={(e) => setIssuedDate(e.target.value)}
            className={controlBaseClass}
          />
        </FormField>

        <FormField label="Base / Room Charges (NPR)" htmlFor={`${baseId}-rc`} className="sm:col-span-4">
          <input
            id={`${baseId}-rc`}
            disabled={isFinalized}
            type="number"
            min={0}
            value={roomChargesNpr}
            onChange={(e) => setRoomChargesNpr(e.target.value)}
            className={controlBaseClass}
          />
        </FormField>

        <FormField label="Discount (NPR)" htmlFor={`${baseId}-dc`} className="sm:col-span-4">
          <input
            id={`${baseId}-dc`}
            disabled={isFinalized}
            type="number"
            min={0}
            value={discountNpr}
            onChange={(e) => setDiscountNpr(e.target.value)}
            className={controlBaseClass}
          />
        </FormField>

        <FormField label="Voluntary Tip (NPR)" htmlFor={`${baseId}-tip`} className="sm:col-span-4">
          <input
            id={`${baseId}-tip`}
            disabled={isFinalized}
            type="number"
            min={0}
            value={voluntaryTipNpr}
            onChange={(e) => setVoluntaryTipNpr(e.target.value)}
            className={controlBaseClass}
          />
        </FormField>

        {/* Split Folio Control */}
        <div className="rounded border border-[#E6E4DF] bg-white p-3 text-[14px] sm:col-span-12">
          <label className="flex items-center gap-2 font-medium text-[#18181B]">
            <input
              type="checkbox"
              disabled={isFinalized}
              checked={splitToCityLedger}
              onChange={(e) => setSplitToCityLedger(e.target.checked)}
              className="h-3.5 w-3.5 accent-[#0F766E]"
            />
            Split Bill to Company Account
          </label>
        </div>

        {splitToCityLedger ? (
          <FormField label="Company / Travel Agency Credit Account" htmlFor={`${baseId}-cl`} className="sm:col-span-12">
            <select
              id={`${baseId}-cl`}
              disabled={isFinalized}
              value={cityLedgerAccountId}
              onChange={(e) => setCityLedgerAccountId(e.target.value)}
              className={controlBaseClass}
            >
              {cityLedger.map((acct) => (
                <option key={acct.id} value={acct.id}>
                  {acct.companyName} ({acct.category}) — Bal Rs. {acct.currentBalanceNpr} / Limit Rs.{" "}
                  {acct.creditLimitNpr}
                </option>
              ))}
            </select>
          </FormField>
        ) : null}

        {/* Extra charges list */}
        <div className="rounded border border-[#E6E4DF] p-3 sm:col-span-12">
          <p className="text-[14px] font-medium text-[#18181B]">
            Extra Guest Charges (Food, Bar, Minibar, Laundry, Airport, Spa)
          </p>
          {extraCharges.length > 0 ? (
            <div className="mt-2 space-y-1.5">
              {extraCharges.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between rounded bg-white px-2.5 py-1.5 text-[14px]"
                >
                  <span>
                    <strong className="font-medium text-[#18181B]">{item.category}:</strong>{" "}
                    {item.description}
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-medium text-[#18181B]">
                      Rs. {item.amountNpr}
                    </span>
                    {!isFinalized ? (
                      <button
                        type="button"
                        onClick={() => removeExtraLine(item.id)}
                        className={compactDangerActionClass}
                      >
                        <CloseIcon className="h-3.5 w-3.5" />
                      </button>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>
          ) : null}

          {!isFinalized ? (
            <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-12">
              <select
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value as ExtraChargeCategory)}
                className="rounded border border-[#D5D2CA] px-2 py-1.5 text-[14px] sm:col-span-4"
              >
                {EXTRA_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={newDesc}
                onChange={(e) => setNewDesc(e.target.value)}
                placeholder="Description"
                className="rounded border border-[#D5D2CA] px-2.5 py-1.5 text-[14px] sm:col-span-4"
              />
              <input
                type="number"
                min={0}
                value={newAmount}
                onChange={(e) => setNewAmount(e.target.value)}
                placeholder="NPR"
                className="rounded border border-[#D5D2CA] px-2.5 py-1.5 font-mono text-[14px] sm:col-span-2"
              />
              <button
                type="button"
                onClick={addExtraLine}
                className="flex items-center justify-center gap-1 rounded border border-[#D5D2CA] bg-white px-2.5 py-1.5 text-[14px] font-medium text-[#18181B] hover:bg-[#F8F7F4] sm:col-span-2"
              >
                <PlusIcon className="h-4 w-4 text-slate-500" />
                Add
              </button>
            </div>
          ) : null}
        </div>

        <FormField label="Payment Channel" htmlFor={`${baseId}-pm`} className="sm:col-span-6">
          <select
            id={`${baseId}-pm`}
            disabled={isFinalized}
            value={paymentMethod}
            onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
            className={controlBaseClass}
          >
            {PAYMENT_METHODS.map((pm) => (
              <option key={pm} value={pm}>
                {pm}
              </option>
            ))}
          </select>
        </FormField>

        <FormField label="Paid Amount (NPR)" htmlFor={`${baseId}-paid`} className="sm:col-span-6">
          <input
            id={`${baseId}-paid`}
            disabled={isFinalized}
            type="number"
            min={0}
            value={paidAmountNpr}
            onChange={(e) => setPaidAmountNpr(e.target.value)}
            className={controlBaseClass}
          />
        </FormField>

        <FormField label="Bill Notes" htmlFor={`${baseId}-nt`} className="sm:col-span-12">
          <textarea
            id={`${baseId}-nt`}
            disabled={isFinalized}
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className={`${controlBaseClass} min-h-[72px]`}
          />
        </FormField>

        {/* Bill Summary */}
        <div className="rounded border border-[#E6E4DF] bg-white p-3 text-[14px] sm:col-span-12">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[#6B6A65]">
              Subtotal: <strong className="font-mono text-[#18181B]">{formatCurrency(totals.taxableBaseNpr, "NPR")}</strong>
            </span>
            <span className="text-[#18181B]">
              Total:{" "}
              <strong className="font-mono text-[#0F766E]">
                {formatCurrency(totals.grandTotalNpr, "NPR")}
              </strong>
            </span>
          </div>
          {splitToCityLedger ? (
            <p className="mt-1.5 font-mono text-[13px] text-[#52525B]">
              Bill Split → Company Share: Rs. {totals.companyShareNpr} | Guest Personal Share: Rs. {totals.guestShareNpr}
            </p>
          ) : null}
        </div>

        <div className="flex justify-end gap-2 border-t border-[#E6E4DF] pt-3 sm:col-span-12">
          <button type="button" onClick={onClose} className={secondaryButtonClass}>
            Close
          </button>
          {!isFinalized ? (
            <button type="submit" className={primaryButtonClass}>
              {invoice ? "Save Draft Bill" : "Create Draft Bill"}
            </button>
          ) : null}
        </div>
      </form>
    </div>
  );
}

export function InvoiceDrawer({
  open,
  invoice,
  onClose,
}: {
  open: boolean;
  invoice: Invoice | null;
  onClose: () => void;
}) {
  return (
    <SlideOver
      open={open}
      onClose={onClose}
      title={
        invoice
          ? `Bill ${invoice.invoiceNumber} · ${invoice.guestName}`
          : "New Guest or Company Bill"
      }
      size="lg"
    >
      <InvoiceFormContent
        key={invoice?.id ?? "new-invoice"}
        invoice={invoice}
        onClose={onClose}
      />
    </SlideOver>
  );
}

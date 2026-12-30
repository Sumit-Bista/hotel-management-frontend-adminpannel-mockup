"use client";

import { useMemo, useState, type ChangeEvent, type FormEvent } from "react";
import { PrinterIcon } from "./guest-icons";
import { useActiveGuestContext } from "./use-active-guest";
import { PrintableInvoiceModal } from "@/components/billing/printable-invoice";
import {
  compactActionButtonClass,
  controlBaseClass,
  FormField,
  NoticeBanner,
  primaryButtonClass,
  selectBaseClass,
} from "@/components/ui/form-field";
import { PageHeader } from "@/components/ui/page-header";
import { StatusBadge } from "@/components/ui/status-badge";
import { guestActions } from "@/lib/guest-store";
import type { GuestExtensionRequest } from "@/lib/guest-types";
import { hotelActions } from "@/lib/hotel-store";
import {
  calculateInvoiceTotals,
  formatCurrency,
  formatShortDate,
} from "@/lib/hotel-utils";
import type { PaymentMethod } from "@/lib/types";

const DIGITAL_GATEWAYS: Array<{ method: PaymentMethod; label: string }> = [
  { method: "Fonepay QR", label: "Fonepay Dynamic QR" },
  { method: "eSewa", label: "eSewa Wallet" },
  { method: "Khalti", label: "Khalti Wallet" },
  { method: "ConnectIPS", label: "ConnectIPS Bank" },
  { method: "IME Pay", label: "IME Pay" },
  { method: "Card", label: "Visa / Mastercard" },
];

export function GuestBillingView() {
  const { hotel, portal, booking, invoice, room } = useActiveGuestContext();

  const [folioView, setFolioView] = useState<"all" | "personal" | "company">("all");
  const [gateway, setGateway] = useState<PaymentMethod>("Fonepay QR");
  const [tipAmount, setTipAmount] = useState("0");
  const [extOption, setExtOption] = useState<GuestExtensionRequest["option"]>("Late Check-Out (14:00)");
  const [needBellboy, setNeedBellboy] = useState(true);
  const [showReceipt, setShowReceipt] = useState(false);
  const [notice, setNotice] = useState("");
  const [paymentProof, setPaymentProof] = useState("");
  const [paymentProofName, setPaymentProofName] = useState("");

  const effectiveInvoice = useMemo(() => {
    if (invoice) return invoice;
    if (!booking) return null;
    return {
      id: "DRAFT-PREVIEW",
      invoiceNumber: "DRAFT-STAY",
      fiscalYear: hotel.settings.fiscalYear,
      bookingRef: booking.id,
      guestName: booking.guestName,
      roomNumber: booking.roomNumber,
      department: "Rooms" as const,
      roomChargesNpr: booking.totalAmountNpr,
      extraCharges: [],
      discountNpr: 0,
      applyLuxuryTax: false,
      applyVat: false,
      voluntaryTipNpr: 0,
      currency: "NPR" as const,
      exchangeRateToNpr: 1,
      paidAmountNpr: 0,
      paymentMethod: "Card" as PaymentMethod,
      splitToCityLedger: booking.splitFolio,
      cityLedgerAccountId: booking.cityLedgerAccountId,
      cbmsSynced: false,
      finalized: false,
      creditNotes: [],
      status: booking.paymentStatus,
      issuedDate: hotel.today,
      notes: "",
    };
  }, [booking, hotel.settings, hotel.today, invoice]);

  const totals = useMemo(() => {
    if (!effectiveInvoice) return null;
    return calculateInvoiceTotals(
      effectiveInvoice,
      hotel.settings.vatRate,
      hotel.settings.luxuryTaxRate,
      hotel.settings.luxuryTaxEnabled,
    );
  }, [effectiveInvoice, hotel.settings]);

  const myExtensions = useMemo(() => {
    if (!booking) return [];
    return portal.extensionRequests.filter((e) => e.bookingId === booking.id);
  }, [booking, portal.extensionRequests]);

  if (!booking || !effectiveInvoice || !totals) return null;

  const companyAccount = effectiveInvoice.cityLedgerAccountId
    ? hotel.cityLedger.find((c) => c.id === effectiveInvoice.cityLedgerAccountId)
    : undefined;

  const defaultDue = totals.balanceDueNpr;
  const nightlyRate = room?.nightlyRateNpr ?? 16500;
  const extCost =
    extOption === "Late Check-Out (14:00)"
      ? 2500
      : extOption === "Late Check-Out (17:00)"
        ? 5000
        : extOption === "+1 Extra Night"
          ? nightlyRate
          : nightlyRate * 2;

  function handlePaySubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!booking) return;
    if (gateway === "Fonepay QR" && !paymentProofName) {
      setNotice("Add a photo of your QR payment statement before confirming.");
      return;
    }
    const amt = defaultDue;
    const tip = Math.max(0, Number(tipAmount) || 0);
    if (amt <= 0 && tip <= 0) return;

    hotelActions.recordGuestPayment(booking.id, amt, gateway, tip);
    guestActions.submitPaymentProof({
      bookingId: booking.id,
      guestName: booking.guestName,
      roomNumber: booking.roomNumber,
      amountNpr: amt,
      tipNpr: tip,
      paymentMethod: gateway,
      proofDataUrl: paymentProof || undefined,
      proofFileName: paymentProofName || undefined,
    });
    setTipAmount("0");
    setPaymentProof("");
    setPaymentProofName("");
    setNotice(`Payment of Rs. ${amt} received via ${gateway}${tip > 0 ? ` (+Rs. ${tip} voluntary tip)` : ""}.`);
  }

  function handlePaymentProofChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) {
      setPaymentProof("");
      setPaymentProofName("");
      return;
    }
    setPaymentProofName(file.name);
    const reader = new FileReader();
    reader.onload = () => setPaymentProof(typeof reader.result === "string" ? reader.result : "");
    reader.readAsDataURL(file);
  }

  function handleExpressCheckout() {
    if (!booking) return;
    if (needBellboy) {
      guestActions.requestConciergeService({
        bookingId: booking.id,
        roomNumber: booking.roomNumber,
        kind: "Luggage Pickup",
        scheduledFor: "Before Departure",
        detail: "Bellboy luggage assistance for Express Check-Out",
      });
    }
    guestActions.submitExpressCheckout({
      bookingId: booking.id,
      guestName: booking.guestName,
      roomNumber: booking.roomNumber,
      needBellboy,
    });
    hotelActions.checkOutBooking(booking.id);
    if (invoice) {
      hotelActions.finalizeAndSyncCbms(invoice.id);
    }
    setNotice("Check-out done. You can view or download your receipt now.");
    setShowReceipt(true);
  }

  return (
    <div className="grid grid-cols-1 gap-4">
      <div className="no-print grid grid-cols-1 gap-4">
        <PageHeader
          title="My Bill & Check-Out"
          actions={
            <button
              type="button"
              onClick={() => setShowReceipt(true)}
              className={compactActionButtonClass}
            >
              <PrinterIcon className="h-3.5 w-3.5" />
              View Receipt
            </button>
          }
        />

        <NoticeBanner message={notice} onDismiss={() => setNotice("")} />

        <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
          {/* Stay Bill Breakdown */}
          <section className="min-w-0 rounded-md border border-[#E6E4DF] bg-white p-4 sm:p-5 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
              <div>
                <h2 className="text-[15.5px] font-semibold text-[#18181B]">
                  Stay Bill · {effectiveInvoice.invoiceNumber}
                </h2>
                <p className="text-[12.5px] text-[#6B6A65]">
                  Your room nights and extra charges
                </p>
              </div>
              <StatusBadge label={totals.derivedStatus} />
            </div>

            {effectiveInvoice.splitToCityLedger ? (
              <div className="mb-3 flex flex-wrap gap-1.5">
                {(
                  [
                    { key: "all", label: "All Charges" },
                    { key: "personal", label: "Personal Share" },
                    { key: "company", label: `Company (${companyAccount?.companyName ?? "Agency"})` },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.key}
                    type="button"
                    onClick={() => setFolioView(t.key)}
                    className={`rounded-md border px-2.5 py-1 text-[12.5px] font-semibold ${
                      folioView === t.key
                        ? "border-[#0F766E]/40 bg-[#F0FDFA] text-[#0F766E]"
                        : "border-[#E6E4DF] bg-white text-[#6B6A65]"
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            ) : null}

            <div className="divide-y divide-[#E6E4DF] border-t border-[#E6E4DF] text-[14px]">
              {folioView !== "personal" || !effectiveInvoice.splitToCityLedger ? (
                <div className="flex items-center justify-between gap-3 py-2.5">
                  <div className="min-w-0">
                    <p className="font-medium text-[#18181B]">
                      Room Nights · #{booking.roomNumber} ({booking.nights}n · {booking.mealPlan})
                    </p>
                    <p className="text-[12.5px] text-[#6B6A65]">
                      {formatShortDate(booking.checkInDate, "AD")} →{" "}
                      {formatShortDate(booking.checkOutDate, "AD")}
                    </p>
                  </div>
                  <span className="shrink-0 font-mono font-semibold text-[#18181B]">
                    {formatCurrency(effectiveInvoice.roomChargesNpr, "NPR")}
                  </span>
                </div>
              ) : null}

              {folioView !== "company" || !effectiveInvoice.splitToCityLedger
                ? effectiveInvoice.extraCharges.map((ec) => (
                    <div key={ec.id} className="flex items-center justify-between gap-3 py-2.5">
                      <div className="min-w-0">
                        <p className="font-medium text-[#18181B]">{ec.description}</p>
                        <p className="text-[12.5px] text-[#6B6A65]">{ec.category}</p>
                      </div>
                      <span className="shrink-0 font-mono font-semibold text-[#18181B]">
                        {formatCurrency(ec.amountNpr, "NPR")}
                      </span>
                    </div>
                  ))
                : null}
            </div>

            {/* Bill Summary */}
            <div className="mt-4 space-y-1.5 border-t border-[#E6E4DF] pt-3 text-[13.5px]">
              {totals.discountNpr > 0 ? (
                <div className="flex justify-between text-[#0F766E]">
                  <span>Discount</span>
                  <span className="font-mono">-{formatCurrency(totals.discountNpr, "NPR")}</span>
                </div>
              ) : null}
              {totals.voluntaryTipNpr > 0 ? (
                <div className="flex justify-between text-[#6B6A65]">
                  <span>Voluntary Staff Tip</span>
                  <span className="font-mono">{formatCurrency(totals.voluntaryTipNpr, "NPR")}</span>
                </div>
              ) : null}
              <div className="flex justify-between border-t border-[#E6E4DF] pt-2 text-[16px] font-semibold text-[#18181B]">
                <span>Total Bill (NPR)</span>
                <span className="font-mono">
                  {formatCurrency(totals.grandTotalNpr, "NPR")}
                </span>
              </div>
              <div className="flex justify-between text-[#6B6A65]">
                <span>Paid So Far</span>
                <span className="font-mono text-[#0F766E]">
                  {formatCurrency(effectiveInvoice.paidAmountNpr, "NPR")}
                </span>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 text-[15.5px] font-semibold text-[#dc2626]">
                <span>Balance Due</span>
                <span className="font-mono">
                  {formatCurrency(totals.balanceDueNpr, "NPR")}
                </span>
              </div>
              {effectiveInvoice.splitToCityLedger ? (
                <p className="rounded bg-white px-2.5 py-1.5 font-mono text-[12.5px] text-[#6B6A65]">
                  Company Share: {formatCurrency(totals.companyShareNpr, "NPR")} · Your Personal Share: {formatCurrency(totals.guestShareNpr, "NPR")}
                </p>
              ) : null}
            </div>
          </section>

          {/* Digital Payment + Late Check-Out + Express Check-Out */}
          <div className="min-w-0 space-y-4 lg:col-span-5">
            <form
              onSubmit={handlePaySubmit}
              className="space-y-4 rounded-md border border-[#E6E4DF] bg-white p-5 sm:p-6"
            >
              <h2 className="text-[15.5px] font-semibold text-[#18181B]">
                Pay Online
              </h2>
              <FormField label="Payment Method" htmlFor="guest-payment-gateway">
                <select
                  id="guest-payment-gateway"
                  value={gateway}
                  onChange={(e) => setGateway(e.target.value as PaymentMethod)}
                  className={selectBaseClass}
                >
                  {DIGITAL_GATEWAYS.map((g) => (
                    <option key={g.method} value={g.method}>
                      {g.label}
                    </option>
                  ))}
                </select>
              </FormField>

              {gateway === "Fonepay QR" ? (
                <div className="space-y-3 rounded-lg border border-[#E6E4DF] bg-white p-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded border border-[#D5D2CA] bg-white p-1.5">
                      <svg viewBox="0 0 21 21" className="h-full w-full text-[#18181B]" aria-hidden="true">
                        <rect x="1" y="1" width="6" height="6" fill="none" stroke="currentColor" strokeWidth="1.5" />
                        <rect x="14" y="1" width="6" height="6" fill="none" stroke="currentColor" strokeWidth="1.5" />
                        <rect x="1" y="14" width="6" height="6" fill="none" stroke="currentColor" strokeWidth="1.5" />
                        <path d="M9 2h3v3H9zM8 10h5v3H8zM15 9h5v2h-5zM9 15h3v4H9zM15 15h4v4h-4z" fill="currentColor" />
                      </svg>
                    </div>
                    <div className="text-[12.5px] text-[#6B6A65]">
                      <p className="font-semibold text-[#18181B]">Fonepay Dynamic QR</p>
                      <p className="font-mono">Payable: Rs. {Math.round(defaultDue)}</p>
                    </div>
                  </div>
                  <FormField label="Payment statement photo" htmlFor="guest-payment-proof" required hint="Add a photo or screenshot of your QR payment.">
                    <input id="guest-payment-proof" type="file" accept="image/*" required onChange={handlePaymentProofChange} className="peer sr-only" />
                    <label htmlFor="guest-payment-proof" className="relative flex min-h-40 cursor-pointer items-center justify-center overflow-hidden rounded-lg border border-dashed border-[#D5D2CA] bg-white text-center transition hover:border-[#0F766E] hover:bg-[#F8F7F4] peer-focus-visible:ring-2 peer-focus-visible:ring-[#0F766E]/30">
                      {paymentProof ? (
                        <>
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={paymentProof} alt={`Payment statement: ${paymentProofName}`} className="absolute inset-0 h-full w-full object-contain" />
                          <span className="absolute inset-x-0 bottom-0 bg-[#17271f]/75 px-3 py-2 text-[12px] font-semibold text-white">Change photo</span>
                        </>
                      ) : (
                        <span className="px-4 text-[13px] font-semibold text-[#365a43]">+ Add photo</span>
                      )}
                    </label>
                  </FormField>
                </div>
              ) : null}

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <FormField label="Amount due (NPR)" htmlFor="guest-pay-amount">
                  <input
                    id="guest-pay-amount"
                    type="number"
                    value={Math.round(defaultDue)}
                    readOnly
                    className={`${controlBaseClass} font-mono`}
                  />
                </FormField>
                <FormField label="Staff Tip (Optional)" htmlFor="guest-tip-amount">
                  <input
                    id="guest-tip-amount"
                    type="number"
                    min={0}
                    value={tipAmount}
                    onChange={(e) => setTipAmount(e.target.value)}
                    className={`${controlBaseClass} font-mono`}
                  />
                </FormField>
              </div>

              <button type="submit" className={`${primaryButtonClass} w-full justify-center`}>
                Confirm Payment via {gateway}
              </button>
            </form>

            {/* Stay Extension / Late Check-Out */}
            <div className="space-y-2.5 rounded-md border border-[#E6E4DF] bg-white p-4">
              <h2 className="text-[15.5px] font-semibold text-[#18181B]">
                Extend Stay or Request Late Check-Out
              </h2>
              <select
                id="guest-ext-select"
                aria-label="Choose extension option"
                value={extOption}
                onChange={(e) => setExtOption(e.target.value as GuestExtensionRequest["option"])}
                className={controlBaseClass}
              >
                <option value="Late Check-Out (14:00)">Late Check-Out until 14:00 (+Rs. 2,500)</option>
                <option value="Late Check-Out (17:00)">Late Check-Out until 17:00 (+Rs. 5,000)</option>
                <option value="+1 Extra Night">+1 Extra Night (+Rs. {nightlyRate})</option>
                <option value="+2 Extra Nights">+2 Extra Nights (+Rs. {nightlyRate * 2})</option>
              </select>
              <button
                type="button"
                onClick={() => {
                  guestActions.requestStayExtension({
                    bookingId: booking.id,
                    option: extOption,
                    estimatedCostNpr: extCost,
                  });
                  setNotice(`Sent ${extOption} request to Front Desk.`);
                }}
                className={`${compactActionButtonClass} w-full justify-center py-2`}
              >
                Request ({formatCurrency(extCost, "NPR")} est.)
              </button>
              {myExtensions.map((ex) => (
                <div key={ex.id} className="flex flex-wrap items-center justify-between gap-2 text-[13px] text-[#6B6A65]">
                  <span>{ex.option}</span>
                  <StatusBadge label={ex.status} tone="amber" />
                </div>
              ))}
            </div>

            {/* Quick Check-Out */}
            <div className="space-y-3 rounded-md border border-[#E6E4DF] bg-white p-4">
              <h2 className="text-[15.5px] font-semibold text-[#18181B]">
                Quick Check-Out
              </h2>
              <label className="flex items-center gap-2 text-[13.5px] text-[#18181B]">
                <input
                  id="guest-need-bellboy"
                  type="checkbox"
                  checked={needBellboy}
                  onChange={(e) => setNeedBellboy(e.target.checked)}
                  className="h-4 w-4 accent-[#0F766E]"
                />
                Ask staff to help carry bags
              </label>
              <button
                type="button"
                disabled={booking.bookingStatus === "Checked-Out"}
                onClick={handleExpressCheckout}
                className={`${primaryButtonClass} w-full justify-center disabled:opacity-50`}
              >
                {booking.bookingStatus === "Checked-Out"
                  ? "Checked Out · Download Receipt Above"
                  : "Check Out Now"}
              </button>
            </div>
          </div>
        </div>
      </div>

      <PrintableInvoiceModal
        invoice={showReceipt ? effectiveInvoice : null}
        onClose={() => setShowReceipt(false)}
      />
    </div>
  );
}

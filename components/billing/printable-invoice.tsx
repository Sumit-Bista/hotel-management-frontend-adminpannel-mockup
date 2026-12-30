"use client";

import { CloseIcon, PrinterIcon } from "@/components/icons";
import { primaryButtonClass, secondaryButtonClass } from "@/components/ui/form-field";
import { StatusBadge } from "@/components/ui/status-badge";
import { useHotelStore } from "@/lib/hotel-store";
import {
  calculateInvoiceTotals,
  formatCurrency,
  formatShortDate,
} from "@/lib/hotel-utils";
import type { Invoice } from "@/lib/types";

export function PrintableInvoiceModal({
  invoice,
  onClose,
}: {
  invoice: Invoice | null;
  onClose: () => void;
}) {
  const { settings, cityLedger } = useHotelStore();
  if (!invoice) return null;

  const totals = calculateInvoiceTotals(
    invoice,
    settings.vatRate,
    settings.luxuryTaxRate,
    settings.luxuryTaxEnabled,
  );
  const companyAcct = invoice.cityLedgerAccountId
    ? cityLedger.find((c) => c.id === invoice.cityLedgerAccountId)
    : undefined;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#18181B]/45 p-4"
      onClick={onClose}
    >
      <div
        className="print-sheet max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-md border border-[#E6E4DF] bg-white p-4 sm:p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="no-print mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-[#E6E4DF] pb-2.5">
          <div className="flex items-center gap-2">
            <span className="text-[14px] font-medium text-[#18181B]">
              Printable Guest Bill
            </span>
            <StatusBadge label={invoice.finalized ? "Finalized" : "Draft"} />
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className={primaryButtonClass}
            >
              <PrinterIcon className="h-4 w-4" />
              Print Bill
            </button>
            <button type="button" onClick={onClose} className={secondaryButtonClass}>
              <CloseIcon className="h-4 w-4" />
              Close
            </button>
          </div>
        </div>

        <div className="space-y-4 text-[14px]">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E6E4DF] pb-3">
            <div>
              <h2 className="text-[19px] font-semibold text-[#18181B]">
                {settings.hotelName}
              </h2>
              <p className="text-[14px] text-[#52525B]">{settings.address}</p>
              <p className="font-mono text-[14px] text-[#6B6A65]">{settings.phone}</p>
            </div>
            <div className="sm:text-right">
              <p className="text-[13px] font-medium uppercase tracking-wider text-[#0F766E]">
                GUEST RECEIPT
              </p>
              <p className="font-mono text-[16.5px] font-semibold text-[#18181B]">
                {invoice.invoiceNumber}
              </p>
              <p className="font-mono text-[14px] text-[#6B6A65]">
                Issued: {formatShortDate(invoice.issuedDate, settings.calendarMode)}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 rounded border border-[#E6E4DF] bg-white p-3 sm:grid-cols-2">
            <div>
              <p className="text-[13px] font-medium uppercase tracking-wider text-[#6B6A65]">
                Billed Guest
              </p>
              <p className="font-medium text-[#18181B]">{invoice.guestName}</p>
              <p className="font-mono text-[14px] text-[#52525B]">
                Room {invoice.roomNumber || "N/A"} · Ref {invoice.bookingRef}
              </p>
            </div>
            <div className="sm:text-right">
              <p className="text-[13px] font-medium uppercase tracking-wider text-[#6B6A65]">
                Settlement &amp; Split
              </p>
              <p className="font-medium text-[#18181B]">{invoice.paymentMethod}</p>
              <p className="text-[14px] text-[#52525B]">
                {invoice.splitToCityLedger && companyAcct
                  ? `Split → ${companyAcct.companyName}`
                  : "Single Direct Folio"}
              </p>
            </div>
          </div>

          <div className="w-full overflow-x-auto">
            <table className="w-full min-w-[460px] border-collapse text-[14.5px]">
              <thead>
                <tr className="border-b border-[#E6E4DF] text-left text-[13px] font-medium uppercase tracking-wider text-[#6B6A65]">
                  <th className="py-2 pr-3">Particulars</th>
                  <th className="py-2 pr-3">Category</th>
                  <th className="py-2 text-right">Amount (NPR)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6E4DF]">
                <tr>
                  <td className="py-2 pr-3 font-medium text-[#18181B]">
                    Accommodation / Base Tariff ({invoice.department})
                  </td>
                  <td className="py-2 pr-3 text-[#6B6A65]">{invoice.department}</td>
                  <td className="py-2 text-right font-mono text-[#18181B]">
                    {formatCurrency(invoice.roomChargesNpr, "NPR")}
                  </td>
                </tr>
                {invoice.extraCharges.map((ec) => (
                  <tr key={ec.id}>
                    <td className="py-2 pr-3 text-[#18181B]">{ec.description}</td>
                    <td className="py-2 pr-3 text-[#6B6A65]">{ec.category}</td>
                    <td className="py-2 text-right font-mono text-[#18181B]">
                      {formatCurrency(ec.amountNpr, "NPR")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="space-y-1.5 border-t border-[#E6E4DF] pt-3 text-[14px]">
            <div className="flex justify-between">
              <span className="text-[#52525B]">Subtotal</span>
              <span className="font-mono text-[#18181B]">
                {formatCurrency(totals.subtotalNpr, "NPR")}
              </span>
            </div>
            {totals.discountNpr > 0 ? (
              <div className="flex justify-between text-[#B91C1C]">
                <span>Discount</span>
                <span className="font-mono">-{formatCurrency(totals.discountNpr, "NPR")}</span>
              </div>
            ) : null}
            {totals.voluntaryTipNpr > 0 ? (
              <div className="flex justify-between">
                <span className="text-[#52525B]">Voluntary Staff Tip</span>
                <span className="font-mono text-[#18181B]">
                  {formatCurrency(totals.voluntaryTipNpr, "NPR")}
                </span>
              </div>
            ) : null}
            {totals.creditNotesNpr > 0 ? (
              <div className="flex justify-between text-[#B45309]">
                <span>Refund / Credit Notes ({invoice.creditNotes.length})</span>
                <span className="font-mono">
                  -{formatCurrency(totals.creditNotesNpr, "NPR")}
                </span>
              </div>
            ) : null}
            <div className="flex justify-between border-t border-[#E6E4DF] pt-2 text-[15.5px] font-semibold text-[#18181B]">
              <span>Final Total (NPR)</span>
              <span className="font-mono">
                {formatCurrency(totals.grandTotalNpr, "NPR")}
              </span>
            </div>
            <div className="flex justify-between text-[#52525B]">
              <span>Amount Paid</span>
              <span className="font-mono">
                {formatCurrency(invoice.paidAmountNpr, "NPR")}
              </span>
            </div>
            <div className="flex justify-between font-medium text-[#18181B]">
              <span>Remaining Balance</span>
              <span className="font-mono">
                {formatCurrency(totals.balanceDueNpr, "NPR")}
              </span>
            </div>
            {invoice.splitToCityLedger ? (
              <div className="rounded border border-[#E6E4DF] bg-white px-2.5 py-1.5 font-mono text-[13px] text-[#52525B]">
                Split Bill: Company Account {formatCurrency(totals.companyShareNpr, "NPR")} · Guest Direct {formatCurrency(totals.guestShareNpr, "NPR")}
              </div>
            ) : null}
          </div>

          {invoice.notes ? (
            <p className="border-t border-[#E6E4DF] pt-2 text-[13.5px] text-[#6B6A65]">
              Notes: {invoice.notes}
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
}

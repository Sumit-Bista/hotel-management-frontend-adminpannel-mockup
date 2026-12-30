"use client";

import { useMemo, useState, type FormEvent } from "react";
import { PlusIcon, PrinterIcon, TrashIcon } from "@/components/icons";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
import {
  compactActionButtonClass,
  compactDangerActionClass,
  compactPrimaryActionClass,
  controlBaseClass,
  NoticeBanner,
  primaryButtonClass,
  SearchInput,
  SearchParamTabSync,
  selectBaseClass,
  TabStrip,
} from "@/components/ui/form-field";
import { PageHeader } from "@/components/ui/page-header";
import { StatusBadge } from "@/components/ui/status-badge";
import { guestActions, useGuestPortalStore } from "@/lib/guest-store";
import { hotelActions, useHotelStore } from "@/lib/hotel-store";
import {
  calculateInvoiceTotals,
  formatCurrency,
  formatMoneyFromNpr,
  formatShortDate,
  hasRolePermission,
} from "@/lib/hotel-utils";
import type {
  AccountingEntry,
  CityLedgerAccount,
  Invoice,
} from "@/lib/types";
import { InvoiceDrawer } from "./invoice-drawer";
import { PrintableInvoiceModal } from "./printable-invoice";

const BILLING_TABS = ["folios", "cityledger", "nightaudit", "accounting"] as const;
type BillingTab = (typeof BILLING_TABS)[number];

export function BillingView() {
  const {
    invoices,
    bookings,
    cityLedger,
    cashierShifts,
    nightAudit,
    accountingEntries,
    settings,
    today,
  } = useHotelStore();
  const guestPortal = useGuestPortalStore();

  const [tab, setTab] = useState<BillingTab>("folios");
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("All");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingInvoice, setEditingInvoice] = useState<Invoice | null>(null);
  const [printingInvoice, setPrintingInvoice] = useState<Invoice | null>(null);
  const [deletingInvoice, setDeletingInvoice] = useState<Invoice | null>(null);
  const [previewProof, setPreviewProof] = useState<{
    title: string;
    url: string;
    fileName?: string;
  } | null>(null);
  const [notice, setNotice] = useState("");

  // City Ledger settle state
  const [settleInputs, setSettleInputs] = useState<Record<string, string>>({});

  // Cashier Shift handover counted inputs
  const [cashInputs, setCashInputs] = useState<Record<string, string>>({});

  // Accounting voucher form
  const [accType, setAccType] = useState<AccountingEntry["type"]>("Vendor Payable");
  const [accDebit, setAccDebit] = useState("Kitchen Purchase A/c");
  const [accCredit, setAccCredit] = useState("Vendor Payable A/c");
  const [accVendor, setAccVendor] = useState("");
  const [accAmount, setAccAmount] = useState("");
  const [accDesc, setAccDesc] = useState("");

  const canDelete = hasRolePermission(settings.activeRole, "deleteRecords");
  const canAudit = hasRolePermission(settings.activeRole, "runNightAudit");
  const canViewAcc = hasRolePermission(settings.activeRole, "viewAccounting");

  const filteredInvoices = useMemo(() => {
    const q = query.trim().toLowerCase();
    return invoices.filter((inv) => {
      if (statusFilter !== "All" && inv.status !== statusFilter) return false;
      if (!q) return true;
      return (
        inv.invoiceNumber.toLowerCase().includes(q) ||
        inv.guestName.toLowerCase().includes(q) ||
        inv.bookingRef.toLowerCase().includes(q) ||
        inv.roomNumber.toLowerCase().includes(q)
      );
    });
  }, [invoices, query, statusFilter]);

  const invoiceColumns = useMemo<DataTableColumn<Invoice>[]>(
    () => [
      {
        key: "invoice",
        header: "Bill #",
        sortValue: (inv) => inv.invoiceNumber,
        render: (inv) => (
          <div className="whitespace-nowrap">
            <p className="font-mono text-[14px] font-medium text-[#18181B]">
              {inv.invoiceNumber}
            </p>
            <p className="font-mono text-[13px] text-[#6B6A65]">
              {formatShortDate(inv.issuedDate, settings.calendarMode)} ·{" "}
              <span className={inv.finalized ? "text-[#0F766E]" : "text-[#B45309]"}>
                {inv.finalized ? "Finalized" : "Draft"}
              </span>
            </p>
          </div>
        ),
      },
      {
        key: "guest",
        header: "Guest & Room",
        sortValue: (inv) => inv.guestName,
        render: (inv) => (
          <div className="whitespace-nowrap">
            <p className="text-[14px] font-medium text-[#18181B]">{inv.guestName}</p>
            <p className="text-[14px] text-[#6B6A65]">
              <span className="font-mono">Rm {inv.roomNumber || "N/A"}</span> ·{" "}
              <span className="font-mono text-[13px]">{inv.bookingRef}</span> · {inv.paymentMethod}
            </p>
          </div>
        ),
      },
      {
        key: "grandTotal",
        header: "Total & Balance",
        align: "right",
        sortValue: (inv) =>
          calculateInvoiceTotals(
            inv,
            settings.vatRate,
            settings.luxuryTaxRate,
            settings.luxuryTaxEnabled,
          ).grandTotalNpr,
        render: (inv) => {
          const t = calculateInvoiceTotals(
            inv,
            settings.vatRate,
            settings.luxuryTaxRate,
            settings.luxuryTaxEnabled,
          );
          return (
            <div className="whitespace-nowrap font-mono tabular-nums">
              <p className="text-[14px] font-medium text-[#18181B]">
                {formatMoneyFromNpr(t.grandTotalNpr, settings.currency, settings.nrbRates)}
              </p>
              <p className="text-[13px] text-[#6B6A65]">
                Bal:{" "}
                <span className={t.balanceDueNpr > 0 ? "font-medium text-[#B45309]" : ""}>
                  {formatMoneyFromNpr(
                    t.balanceDueNpr,
                    settings.currency,
                    settings.nrbRates,
                  )}
                </span>
              </p>
            </div>
          );
        },
      },
      {
        key: "status",
        header: "Status",
        sortValue: (inv) => inv.status,
        render: (inv) => (
          <div className="flex flex-col items-start gap-1 whitespace-nowrap">
            <StatusBadge label={inv.status} />
            {inv.splitToCityLedger ? (
              <span className="text-[13px] font-medium text-[#6B6A65]">
                Split Ledger
              </span>
            ) : null}
          </div>
        ),
      },
      {
        key: "actions",
        header: "Actions",
        align: "right",
        render: (inv) => (
          <div className="flex items-center justify-end gap-1.5 whitespace-nowrap">
            {!inv.finalized ? (
              <button
                type="button"
                onClick={() => {
                  hotelActions.finalizeAndSyncCbms(inv.id);
                  setNotice(`Finalized bill ${inv.invoiceNumber}.`);
                }}
                className={compactPrimaryActionClass}
              >
                Finalize
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => setPrintingInvoice(inv)}
              className={compactActionButtonClass}
            >
              Print
            </button>
            <button
              type="button"
              onClick={() => {
                setEditingInvoice(inv);
                setDrawerOpen(true);
              }}
              className={compactActionButtonClass}
            >
              {inv.finalized ? "Refund Note" : "Edit"}
            </button>
            {!inv.finalized && canDelete ? (
              <button
                type="button"
                onClick={() => setDeletingInvoice(inv)}
                aria-label={`Delete ${inv.invoiceNumber}`}
                className={compactDangerActionClass}
              >
                <TrashIcon className="h-4 w-4 text-slate-400" />
              </button>
            ) : null}
          </div>
        ),
      },
    ],
    [canDelete, settings.calendarMode, settings.currency, settings.luxuryTaxEnabled, settings.luxuryTaxRate, settings.nrbRates, settings.vatRate],
  );

  // Payment Channel Reconciliation Totals
  const channelSummary = useMemo(() => {
    const map = new Map<string, number>();
    for (const inv of invoices) {
      map.set(inv.paymentMethod, (map.get(inv.paymentMethod) ?? 0) + inv.paidAmountNpr);
    }
    return Array.from(map.entries());
  }, [invoices]);

  // Accounting summary without tax overhead
  const financialSnapshot = useMemo(() => {
    let salesTotal = 0;
    for (const inv of invoices) {
      const t = calculateInvoiceTotals(
        inv,
        settings.vatRate,
        settings.luxuryTaxRate,
        settings.luxuryTaxEnabled,
      );
      salesTotal += t.grandTotalNpr;
    }
    const vendorPayables = accountingEntries
      .filter((a) => a.type === "Vendor Payable")
      .reduce((s, a) => s + a.amountNpr, 0);
    const totalDebits = accountingEntries.reduce((s, a) => s + a.amountNpr, 0);
    return {
      salesTotal,
      vendorPayables,
      totalDebits,
    };
  }, [accountingEntries, invoices, settings.luxuryTaxEnabled, settings.luxuryTaxRate, settings.vatRate]);

  function handleAddAccounting(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const amt = Number(accAmount) || 0;
    if (amt <= 0 || !accDesc.trim()) return;
    hotelActions.addAccountingEntry({
      date: today,
      type: accType,
      accountDebit: accDebit.trim(),
      accountCredit: accCredit.trim(),
      vendorName: accVendor.trim() || undefined,
      amountNpr: amt,
      tdsAmountNpr: 0,
      vatAmountNpr: 0,
      description: accDesc.trim(),
    });
    setNotice(`Posted ${accType} voucher for Rs. ${amt}.`);
    setAccAmount("");
    setAccDesc("");
    setAccVendor("");
  }

  return (
    <div className="grid grid-cols-1 gap-4">
      <SearchParamTabSync validTabs={BILLING_TABS} onSync={setTab} />
      <div className="no-print grid grid-cols-1 gap-4">
        <PageHeader
          title="Bills, Payments & Daily Close"
          actions={
            <button
              type="button"
              onClick={() => {
                setEditingInvoice(null);
                setDrawerOpen(true);
              }}
              className={primaryButtonClass}
            >
              <PlusIcon className="h-4 w-4" />
              New Bill
            </button>
          }
        />

        <TabStrip
          tabs={[
            { key: "folios", label: "Guest Bills", badge: invoices.length },
            { key: "cityledger", label: "Company Credit", badge: cityLedger.length },
            { key: "nightaudit", label: "Daily Close & Cash", badge: nightAudit.status },
            { key: "accounting", label: "Ledger", badge: accountingEntries.length },
          ]}
          activeKey={tab}
          onChange={setTab}
        />

        <NoticeBanner message={notice} onDismiss={() => setNotice("")} />

        {tab === "folios" ? (
          <div className="grid grid-cols-1 gap-4">
            {(guestPortal.paymentSubmissions ?? []).length > 0 ||
            (guestPortal.expressCheckouts ?? []).some((e) => !e.acknowledged) ? (
              <div className="rounded-md border border-[#E6E4DF] border-l-2 border-l-[#0F766E] bg-white p-4">
                <p className="border-b border-[#E6E4DF] pb-2 text-[15.5px] font-medium text-[#18181B]">
                  Guest Portal Payments &amp; Express Check-Outs
                </p>
                <div className="mt-2 divide-y divide-[#E6E4DF]">
                  {(guestPortal.paymentSubmissions ?? []).map((pmt) => (
                    <div
                      key={pmt.id}
                      className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-[14px] last:pb-0"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-medium text-[#18181B]">
                            {pmt.guestName} · Rm {pmt.roomNumber}
                          </span>
                          <span className="font-mono text-[14px] text-[#52525B]">
                            {pmt.paymentMethod}
                          </span>
                          <StatusBadge
                            label={pmt.status}
                            tone={pmt.status === "Verified" ? "green" : "amber"}
                          />
                        </div>
                        <p className="mt-0.5 font-mono text-[14px] tabular-nums text-[#52525B]">
                          {formatMoneyFromNpr(
                            pmt.amountNpr,
                            settings.currency,
                            settings.nrbRates,
                          )}
                          {pmt.tipNpr > 0 ? ` (+Rs. ${pmt.tipNpr} tip)` : ""} ·{" "}
                          {pmt.submittedAt}
                          {pmt.proofFileName ? ` · ${pmt.proofFileName}` : ""}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        {pmt.proofDataUrl ? (
                          <button
                            type="button"
                            onClick={() =>
                              setPreviewProof({
                                title: `${pmt.guestName} (${pmt.paymentMethod})`,
                                url: pmt.proofDataUrl!,
                                fileName: pmt.proofFileName,
                              })
                            }
                            className={compactActionButtonClass}
                          >
                            View Receipt Photo
                          </button>
                        ) : null}
                        {pmt.status === "Pending Verification" ? (
                          <button
                            type="button"
                            onClick={() => {
                              guestActions.verifyPaymentSubmission(pmt.id);
                              setNotice(
                                `Verified ${pmt.paymentMethod} payment from ${pmt.guestName}.`,
                              );
                            }}
                            className={compactPrimaryActionClass}
                          >
                            Verify Payment
                          </button>
                        ) : null}
                      </div>
                    </div>
                  ))}

                  {(guestPortal.expressCheckouts ?? [])
                    .filter((e) => !e.acknowledged)
                    .map((exc) => (
                      <div
                        key={exc.id}
                        className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-[14px] last:pb-0"
                      >
                        <div className="min-w-0">
                          <span className="font-medium text-[#18181B]">
                            Express Check-Out · {exc.guestName} (Rm {exc.roomNumber})
                          </span>
                          <p className="mt-0.5 text-[14px] text-[#52525B]">
                            {exc.needBellboy
                              ? "Bellboy luggage assistance requested"
                              : "No luggage assistance requested"}{" "}
                            · <span className="font-mono">{exc.submittedAt}</span>
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            guestActions.acknowledgeExpressCheckout(exc.id);
                            setNotice(
                              `Acknowledged Express Check-Out for Room ${exc.roomNumber}.`,
                            );
                          }}
                          className={compactPrimaryActionClass}
                        >
                          Acknowledge
                        </button>
                      </div>
                    ))}
                </div>
              </div>
            ) : null}

            {guestPortal.extensionRequests.filter((e) => e.status === "Pending Approval").length >
            0 ? (
              <div className="rounded-md border border-[#E6E4DF] border-l-2 border-l-[#D97706] bg-white p-4">
                <p className="border-b border-[#E6E4DF] pb-2 text-[15.5px] font-medium text-[#18181B]">
                  Pending Late Check-Out / Extension Requests
                </p>
                <div className="mt-2 divide-y divide-[#E6E4DF]">
                  {guestPortal.extensionRequests
                    .filter((e) => e.status === "Pending Approval")
                    .map((ext) => (
                      <div
                        key={ext.id}
                        className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-[14px] last:pb-0"
                      >
                        <span>
                          <strong className="font-mono font-medium">{ext.bookingId}</strong> ·{" "}
                          {ext.option}{" "}
                          <span className="font-mono text-[#6B6A65]">
                            (Est. Rs. {ext.estimatedCostNpr})
                          </span>
                        </span>
                        <div className="flex gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              guestActions.resolveExtensionRequest(
                                ext.id,
                                "Approved",
                                ext.bookingId,
                                ext.estimatedCostNpr,
                                ext.option,
                              );
                              setNotice(`Approved ${ext.option} for ${ext.bookingId}.`);
                            }}
                            className={compactPrimaryActionClass}
                          >
                            Approve &amp; Post Fee
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              guestActions.resolveExtensionRequest(ext.id, "Declined")
                            }
                            className={compactDangerActionClass}
                          >
                            Decline
                          </button>
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            ) : null}

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-12">
              <SearchInput
                id="billing-folios-search"
                value={query}
                onChange={setQuery}
                placeholder="Search bill INV-2083, guest name, booking ID, room..."
                ariaLabel="Search bills"
                className="sm:col-span-8"
              />
              <div className="sm:col-span-4">
                <select
                  id="billing-status-filter"
                  aria-label="Filter payment status"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className={selectBaseClass}
                >
                  <option value="All">All Bill Statuses</option>
                  <option value="Paid">Paid</option>
                  <option value="Partial">Partial</option>
                  <option value="Unpaid">Unpaid</option>
                </select>
              </div>
            </div>

            <DataTable
              data={filteredInvoices}
              columns={invoiceColumns}
              getRowKey={(inv) => inv.id}
              defaultSortKey="invoice"
              defaultSortDir="desc"
              emptyTitle="No bills match your filter."
            />
          </div>
        ) : null}

        {tab === "cityledger" ? (
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
            {/* Left 8 Cols: Company Credit Accounts Table */}
            <div className="min-w-0 overflow-hidden rounded-md border border-[#E6E4DF] bg-white xl:col-span-8">
              <div className="border-b border-[#E6E4DF] px-4 py-3">
                <h2 className="text-[16.5px] font-semibold text-[#18181B]">
                  Company Credit Accounts
                </h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] border-collapse text-left text-[14px] tabular-nums">
                  <thead>
                    <tr className="border-b border-[#E6E4DF] bg-white text-[13px] font-medium uppercase tracking-wider text-[#6B6A65]">
                      <th className="px-3.5 py-2.5">Company</th>
                      <th className="px-3.5 py-2.5 text-right">Owed / Limit</th>
                      <th className="px-3.5 py-2.5 text-right">Used</th>
                      <th className="px-3.5 py-2.5 text-right">Settle Payment</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E6E4DF]">
                    {cityLedger.map((acct: CityLedgerAccount) => {
                      const pct =
                        acct.creditLimitNpr > 0
                          ? Math.min(
                              100,
                              Math.round((acct.currentBalanceNpr / acct.creditLimitNpr) * 100),
                            )
                          : 0;
                      const val = settleInputs[acct.id] ?? "25000";
                      return (
                        <tr key={acct.id} className="hover:bg-white">
                          <td className="px-3.5 py-2.5">
                            <p className="font-medium text-[#18181B]">{acct.companyName}</p>
                            <p className="text-[13.5px] text-[#6B6A65]">
                              {acct.category} · {acct.contactEmail}
                            </p>
                          </td>
                          <td className="px-3.5 py-2.5 text-right font-mono">
                            <p className="font-medium text-[#18181B]">
                              {formatMoneyFromNpr(
                                acct.currentBalanceNpr,
                                settings.currency,
                                settings.nrbRates,
                              )}
                            </p>
                            <p className="text-[13px] text-[#6B6A65]">
                              Limit{" "}
                              {formatMoneyFromNpr(
                                acct.creditLimitNpr,
                                settings.currency,
                                settings.nrbRates,
                              )}
                            </p>
                          </td>
                          <td className="px-3.5 py-2.5 text-right font-mono font-medium text-[#52525B]">
                            {pct}%
                          </td>
                          <td className="px-3.5 py-2.5 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              <input
                                type="number"
                                min={100}
                                value={val}
                                onChange={(e) =>
                                  setSettleInputs((p) => ({ ...p, [acct.id]: e.target.value }))
                                }
                                className="w-28 rounded border border-[#D5D2CA] px-2.5 py-1.5 font-mono text-[14px]"
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  const pmt = Number(val) || 0;
                                  if (pmt <= 0) return;
                                  hotelActions.settleCityLedgerAccount(acct.id, pmt);
                                  setNotice(
                                    `Recorded Rs. ${pmt} City Ledger payment for ${acct.companyName}.`,
                                  );
                                }}
                                className={compactPrimaryActionClass}
                              >
                                Record
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Right 4 Cols: Aging Buckets Rail */}
            <div className="min-w-0 rounded-md border border-[#E6E4DF] bg-white p-4 xl:col-span-4">
              <h2 className="border-b border-[#E6E4DF] pb-2.5 text-[16.5px] font-semibold text-[#18181B]">
                Receivables Aging
              </h2>
              <div className="divide-y divide-[#E6E4DF]">
                {cityLedger.map((acct: CityLedgerAccount) => (
                  <div key={acct.id} className="py-2.5 last:pb-0">
                    <p className="text-[14.5px] font-medium text-[#18181B]">{acct.companyName}</p>
                    <div className="mt-1.5 grid grid-cols-3 divide-x divide-[#E6E4DF] rounded border border-[#E6E4DF] bg-white py-1.5 text-center text-[13px]">
                      <div>
                        <p className="text-[#6B6A65]">0–30d</p>
                        <p className="font-mono font-medium text-[#18181B]">
                          Rs. {Math.round(acct.aging0to30Npr / 1000)}k
                        </p>
                      </div>
                      <div>
                        <p className="text-[#6B6A65]">31–60d</p>
                        <p className="font-mono font-medium text-[#B45309]">
                          Rs. {Math.round(acct.aging31to60Npr / 1000)}k
                        </p>
                      </div>
                      <div>
                        <p className="text-[#6B6A65]">61+d</p>
                        <p className="font-mono font-medium text-[#B91C1C]">
                          Rs. {Math.round(acct.aging61PlusNpr / 1000)}k
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : null}

        {tab === "nightaudit" ? (
          <div className="grid grid-cols-1 gap-4">
            <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
              <div className="min-w-0 rounded-md border border-[#E6E4DF] bg-white p-4 xl:col-span-8">
                <div className="flex items-center justify-between border-b border-[#E6E4DF] pb-2.5">
                  <h2 className="text-[16.5px] font-semibold text-[#18181B]">
                    End-of-Day Close
                  </h2>
                  <StatusBadge label={nightAudit.status} />
                </div>
                <p className="mt-2 text-[14px] text-[#52525B]">
                  Today&apos;s date:{" "}
                  <strong className="font-mono font-medium text-[#18181B]">
                    {formatShortDate(today, settings.calendarMode)}
                  </strong>
                </p>

                <div className="mt-3 grid grid-cols-1 divide-y divide-[#E6E4DF] rounded border border-[#E6E4DF] bg-white sm:grid-cols-2 sm:divide-x sm:divide-y-0">
                  <div className="p-3">
                    <p className="text-[13px] font-medium uppercase tracking-wider text-[#6B6A65]">
                      Staying Rooms to Charge
                    </p>
                    <p className="mt-1 font-mono text-[22px] font-semibold tabular-nums text-[#18181B]">
                      {bookings.filter((b) => b.bookingStatus === "Checked-In").length}
                    </p>
                  </div>
                  <div className="p-3">
                    <p className="text-[13px] font-medium uppercase tracking-wider text-[#6B6A65]">
                      Missed Arrivals (No-Shows)
                    </p>
                    <p className="mt-1 font-mono text-[22px] font-semibold tabular-nums text-[#B91C1C]">
                      {
                        bookings.filter(
                          (b) => b.checkInDate < today && b.bookingStatus === "Confirmed",
                        ).length
                      }
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={!canAudit}
                  onClick={() => {
                    hotelActions.runNightAudit();
                    setNotice(`Daily Close completed & date locked by ${settings.activeRole}.`);
                  }}
                  className={`${primaryButtonClass} mt-4 w-full justify-center disabled:opacity-50`}
                >
                  {canAudit
                    ? "Close Day & Create Manager Report"
                    : `Daily Close Locked (${settings.activeRole})`}
                </button>
              </div>

              <div className="min-w-0 rounded-md border border-[#E6E4DF] bg-white p-4 xl:col-span-4">
                <div className="flex items-center justify-between border-b border-[#E6E4DF] pb-2.5">
                  <h2 className="text-[16.5px] font-semibold text-[#18181B]">
                    Daily Manager Report
                  </h2>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className={compactActionButtonClass}
                  >
                    <PrinterIcon className="h-4 w-4 text-slate-400" />
                    Print
                  </button>
                </div>
                <dl className="mt-3 space-y-2 text-[14px]">
                  <div className="flex justify-between gap-2">
                    <dt className="text-[#6B6A65]">Last Closed Date:</dt>
                    <dd className="font-mono font-medium text-[#18181B]">
                      {formatShortDate(nightAudit.businessDate, settings.calendarMode)}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-[#6B6A65]">Closed By:</dt>
                    <dd className="text-right text-[#18181B]">
                      {nightAudit.closedBy || "Not closed today"}{" "}
                      {nightAudit.closedAt ? (
                        <span className="font-mono text-[14px] text-[#6B6A65]">
                          ({nightAudit.closedAt})
                        </span>
                      ) : null}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-[#6B6A65]">Rooms Posted:</dt>
                    <dd className="font-mono font-medium text-[#18181B]">
                      {nightAudit.roomsPosted}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-[#6B6A65]">Day Total:</dt>
                    <dd className="font-mono font-semibold text-[#18181B]">
                      {formatMoneyFromNpr(
                        nightAudit.totalRevenueNpr,
                        settings.currency,
                        settings.nrbRates,
                      )}
                    </dd>
                  </div>
                </dl>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
              <div className="min-w-0 rounded-md border border-[#E6E4DF] bg-white p-4 xl:col-span-5">
                <h2 className="border-b border-[#E6E4DF] pb-2.5 text-[16.5px] font-semibold text-[#18181B]">
                  Payments Received by Method
                </h2>
                <div className="divide-y divide-[#E6E4DF]">
                  {channelSummary.map(([method, npr]) => (
                    <div
                      key={method}
                      className="flex items-center justify-between py-2 text-[14px]"
                    >
                      <span className="text-[#52525B]">{method}</span>
                      <span className="font-mono font-medium tabular-nums text-[#18181B]">
                        {formatMoneyFromNpr(npr, settings.currency, settings.nrbRates)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="min-w-0 rounded-md border border-[#E6E4DF] bg-white p-4 xl:col-span-7">
                <h2 className="border-b border-[#E6E4DF] pb-2.5 text-[16.5px] font-semibold text-[#18181B]">
                  Shift Cash Check
                </h2>
                <div className="divide-y divide-[#E6E4DF]">
                  {cashierShifts.map((sh) => {
                    const expectedCash =
                      sh.openingFloatNpr + sh.cashSalesNpr - sh.refundsNpr;
                    const inputVal =
                      cashInputs[sh.id] ?? String(sh.actualCashCountedNpr);
                    const variance = (Number(inputVal) || 0) - expectedCash;
                    return (
                      <div key={sh.id} className="py-2.5 text-[14px] last:pb-0">
                        <div className="flex items-center justify-between">
                          <span className="font-medium text-[#18181B]">
                            {sh.shift} Shift · {sh.cashierName}
                          </span>
                          <StatusBadge label={sh.closed ? "Closed" : "Open"} />
                        </div>
                        <p className="mt-1 font-mono text-[13px] tabular-nums text-[#6B6A65]">
                          Float Rs. {sh.openingFloatNpr} + Cash Rs. {sh.cashSalesNpr} · Digital Rs.{" "}
                          {sh.digitalSalesNpr} · Card Rs. {sh.cardSalesNpr}
                        </p>
                        <div className="mt-2 flex flex-wrap items-center gap-2">
                          <input
                            type="number"
                            disabled={sh.closed}
                            value={inputVal}
                            onChange={(e) =>
                              setCashInputs((p) => ({ ...p, [sh.id]: e.target.value }))
                            }
                            className="w-28 rounded border border-[#D5D2CA] bg-white px-2.5 py-1.5 font-mono text-[14px]"
                          />
                          <span
                            className={`font-mono text-[13px] font-medium ${
                              variance === 0 ? "text-[#0F766E]" : "text-[#B91C1C]"
                            }`}
                          >
                            Var: Rs. {variance}
                          </span>
                          {!sh.closed ? (
                            <button
                              type="button"
                              onClick={() => {
                                hotelActions.closeCashierShift(
                                  sh.id,
                                  Number(inputVal) || 0,
                                );
                                setNotice(`Closed ${sh.shift} shift drawer for ${sh.cashierName}.`);
                              }}
                              className={compactPrimaryActionClass}
                            >
                              Close Shift
                            </button>
                          ) : null}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        ) : null}

        {tab === "accounting" ? (
          <div className="grid grid-cols-1 gap-4">
            {/* Simple Horizontal Metric Strip */}
            <div className="grid grid-cols-1 divide-y divide-[#E6E4DF] rounded-md border border-[#E6E4DF] bg-white sm:grid-cols-3 sm:divide-x sm:divide-y-0">
              <div className="px-4 py-3">
                <p className="text-[13px] font-medium uppercase tracking-wider text-[#6B6A65]">
                  Total Billed Sales
                </p>
                <p className="mt-1 font-mono text-[19px] font-semibold tabular-nums text-[#18181B]">
                  Rs. {Math.round(financialSnapshot.salesTotal)}
                </p>
              </div>
              <div className="px-4 py-3">
                <p className="text-[13px] font-medium uppercase tracking-wider text-[#6B6A65]">
                  Vendor Payables
                </p>
                <p className="mt-1 font-mono text-[19px] font-semibold tabular-nums text-[#18181B]">
                  Rs. {Math.round(financialSnapshot.vendorPayables)}
                </p>
              </div>
              <div className="px-4 py-3">
                <p className="text-[13px] font-medium uppercase tracking-wider text-[#6B6A65]">
                  Booked Journal Entries
                </p>
                <p className="mt-1 font-mono text-[19px] font-semibold tabular-nums text-[#18181B]">
                  Rs. {Math.round(financialSnapshot.totalDebits)}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
              <div
                className={`min-w-0 overflow-x-auto rounded-md border border-[#E6E4DF] bg-white ${
                  canViewAcc ? "xl:col-span-8" : "xl:col-span-12"
                }`}
              >
                <table className="w-full min-w-[600px] border-collapse text-left text-[14px]">
                  <thead>
                    <tr className="border-b border-[#E6E4DF] bg-white text-[13px] font-medium uppercase tracking-wider text-[#6B6A65]">
                      <th className="px-3.5 py-2.5">Date &amp; Type</th>
                      <th className="px-3.5 py-2.5">Debit / Credit</th>
                      <th className="px-3.5 py-2.5">Description</th>
                      <th className="px-3.5 py-2.5 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E6E4DF]">
                    {accountingEntries.map((entry) => (
                      <tr key={entry.id} className="hover:bg-white">
                        <td className="px-3.5 py-2.5">
                          <p className="font-mono text-[14px] font-medium text-[#18181B]">
                            {formatShortDate(entry.date, settings.calendarMode)}
                          </p>
                          <p className="text-[13px] text-[#6B6A65]">{entry.type}</p>
                        </td>
                        <td className="px-3.5 py-2.5 text-[14px] text-[#18181B]">
                          DR {entry.accountDebit} / CR {entry.accountCredit}
                          {entry.vendorName ? (
                            <p className="text-[13px] text-[#6B6A65]">Vendor: {entry.vendorName}</p>
                          ) : null}
                        </td>
                        <td className="px-3.5 py-2.5 text-[14px] text-[#52525B]">
                          {entry.description}
                        </td>
                        <td className="px-3.5 py-2.5 text-right font-mono font-medium text-[#18181B]">
                          {formatCurrency(entry.amountNpr, "NPR")}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {canViewAcc ? (
                <form
                  onSubmit={handleAddAccounting}
                  className="grid min-w-0 grid-cols-1 gap-2.5 self-start rounded-md border border-[#E6E4DF] bg-white p-4 sm:grid-cols-12 xl:col-span-4"
                >
                  <h3 className="border-b border-[#E6E4DF] pb-2 text-[15.5px] font-medium text-[#18181B] sm:col-span-12">
                    Add Account Entry
                  </h3>
                  <select
                    value={accType}
                    onChange={(e) => setAccType(e.target.value as AccountingEntry["type"])}
                    className={`${controlBaseClass} sm:col-span-12`}
                  >
                    <option value="Vendor Payable">Vendor Payable</option>
                    <option value="Journal">General Journal</option>
                  </select>
                  <input
                    type="text"
                    value={accDebit}
                    onChange={(e) => setAccDebit(e.target.value)}
                    placeholder="Debit Account"
                    className={`${controlBaseClass} sm:col-span-6`}
                  />
                  <input
                    type="text"
                    value={accCredit}
                    onChange={(e) => setAccCredit(e.target.value)}
                    placeholder="Credit Account"
                    className={`${controlBaseClass} sm:col-span-6`}
                  />
                  <input
                    type="text"
                    value={accVendor}
                    onChange={(e) => setAccVendor(e.target.value)}
                    placeholder="Vendor (optional)"
                    className={`${controlBaseClass} sm:col-span-6`}
                  />
                  <input
                    type="number"
                    min={1}
                    value={accAmount}
                    onChange={(e) => setAccAmount(e.target.value)}
                    placeholder="Amount NPR"
                    className={`${controlBaseClass} font-mono sm:col-span-6`}
                    required
                  />
                  <input
                    type="text"
                    value={accDesc}
                    onChange={(e) => setAccDesc(e.target.value)}
                    placeholder="Description / Bill Reference..."
                    className={`${controlBaseClass} sm:col-span-12`}
                    required
                  />
                  <button type="submit" className={`${primaryButtonClass} justify-center sm:col-span-12`}>
                    Post Entry
                  </button>
                </form>
              ) : null}
            </div>
          </div>
        ) : null}

        <InvoiceDrawer
          open={drawerOpen}
          invoice={editingInvoice}
          onClose={() => setDrawerOpen(false)}
        />

        <ConfirmDialog
          open={Boolean(deletingInvoice)}
          onCancel={() => setDeletingInvoice(null)}
          onConfirm={() => {
            if (deletingInvoice) {
              hotelActions.deleteInvoice(deletingInvoice.id);
              setDeletingInvoice(null);
            }
          }}
          title="Delete Draft Bill"
          message={`Delete draft bill ${deletingInvoice?.invoiceNumber ?? ""}? Finalized bills cannot be deleted.`}
          confirmLabel="Delete Draft"
          tone="danger"
        />
      </div>

      <PrintableInvoiceModal
        invoice={printingInvoice}
        onClose={() => setPrintingInvoice(null)}
      />

      {previewProof ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#18181B]/50 p-4"
          onClick={() => setPreviewProof(null)}
        >
          <div
            className="w-full max-w-lg rounded-md border border-[#E6E4DF] bg-white p-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between gap-3 border-b border-[#E6E4DF] pb-2.5">
              <div className="min-w-0">
                <p className="truncate text-[14.5px] font-semibold text-[#18181B]">
                  {previewProof.title}
                </p>
                {previewProof.fileName ? (
                  <p className="truncate font-mono text-[13px] text-[#6B6A65]">
                    {previewProof.fileName}
                  </p>
                ) : null}
              </div>
              <button
                type="button"
                onClick={() => setPreviewProof(null)}
                className={compactActionButtonClass}
              >
                Close
              </button>
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={previewProof.url}
              alt={previewProof.title}
              className="max-h-[70vh] w-full rounded-lg border border-[#E6E4DF] object-contain"
            />
          </div>
        </div>
      ) : null}
    </div>
  );
}

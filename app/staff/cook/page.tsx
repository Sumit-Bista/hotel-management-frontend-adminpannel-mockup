"use client";

import { useMemo, useState } from "react";
import { StaffShell } from "@/components/staff/staff-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { NoticeBanner, TabStrip } from "@/components/ui/form-field";
import { formatTicketLocation } from "@/lib/dining-tables";
import { hotelActions, useHotelStore } from "@/lib/hotel-store";
import { formatMoneyFromNpr } from "@/lib/hotel-utils";

type CookFilter = "active" | "pending" | "preparing" | "ready" | "all";

export default function CookDashboardPage() {
  const { kitchenTickets, settings } = useHotelStore();
  const [filter, setFilter] = useState<CookFilter>("active");
  const [notice, setNotice] = useState("");

  const visibleTicketBase = useMemo(
    () => kitchenTickets.filter((t) => t.status !== "Voided"),
    [kitchenTickets],
  );

  const counts = useMemo(() => {
    const pending = visibleTicketBase.filter((o) => o.status === "Pending").length;
    const preparing = visibleTicketBase.filter((o) => o.status === "Preparing").length;
    const ready = visibleTicketBase.filter((o) => o.status === "Ready").length;
    const served = visibleTicketBase.filter(
      (o) =>
        o.status === "Served" ||
        o.status === "Posted to Room" ||
        o.status === "Settled",
    ).length;
    return { pending, preparing, ready, served };
  }, [visibleTicketBase]);

  const visibleOrders = useMemo(() => {
    if (filter === "active") {
      return visibleTicketBase.filter(
        (o) => o.status === "Pending" || o.status === "Preparing",
      );
    }
    if (filter === "pending") {
      return visibleTicketBase.filter((o) => o.status === "Pending");
    }
    if (filter === "preparing") {
      return visibleTicketBase.filter((o) => o.status === "Preparing");
    }
    if (filter === "ready") {
      return visibleTicketBase.filter((o) => o.status === "Ready");
    }
    return visibleTicketBase;
  }, [filter, visibleTicketBase]);

  return (
    <StaffShell
      role="cook"
      title="Kitchen / Cook Panel"
      subtitle="Track incoming food tickets and mark dishes ready for service."
      onRefresh={() => setNotice("Kitchen orders refreshed.")}
      refreshing={false}
    >
      {notice ? <NoticeBanner message={notice} onDismiss={() => setNotice("")} /> : null}
      {/* Compact Horizontal KPI Strip */}
      <section className="grid grid-cols-2 divide-x divide-y divide-[#E6E4DF] overflow-hidden rounded-md border border-[#E6E4DF] bg-white sm:grid-cols-4 sm:divide-y-0">
        {[
          { label: "Pending", value: counts.pending },
          { label: "Preparing", value: counts.preparing },
          { label: "Ready for Pickup", value: counts.ready },
          { label: "Served", value: counts.served },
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
          { key: "active", label: "Active Kitchen", badge: counts.pending + counts.preparing },
          { key: "pending", label: "Pending", badge: counts.pending },
          { key: "preparing", label: "Preparing", badge: counts.preparing },
          { key: "ready", label: "Ready", badge: counts.ready },
          { key: "all", label: "All Orders", badge: visibleTicketBase.length },
        ]}
        activeKey={filter}
        onChange={setFilter}
      />

      {visibleOrders.length === 0 ? (
        <div className="rounded-md border border-[#E6E4DF] bg-white p-8 text-center text-[13.5px] text-[#6B6A65]">
          No kitchen orders in this queue.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
          {visibleOrders.map((order) => {
            const loc = formatTicketLocation(order);
            return (
              <article
                key={order.id}
                className="flex flex-col justify-between gap-3 rounded-md border border-[#E6E4DF] bg-white p-4"
              >
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E6E4DF] pb-2.5">
                    <div>
                      <span className="font-mono text-[14px] font-semibold text-[#18181B]">
                        Order {order.ticketNumber}
                      </span>
                      <p className="font-mono text-[11.5px] text-[#6B6A65]">
                        {order.createdAt}
                      </p>
                    </div>
                    <Badge
                      variant={
                        order.status === "Pending"
                          ? "warning"
                          : order.status === "Preparing" || order.status === "Ready"
                            ? "teal"
                            : "default"
                      }
                    >
                      {order.status}
                    </Badge>
                  </div>

                  {order.items.length ? (
                    <ul className="space-y-1 text-[13.5px] text-[#18181B]">
                      {order.items.map((item, idx) => (
                        <li key={`${item.menuItemId}-${idx}`} className="flex items-center justify-between gap-2">
                          <span>
                            <span className="font-mono font-semibold text-[#0F766E]">
                              {item.qty}x
                            </span>{" "}
                            {item.name}
                          </span>
                          <span className="font-mono text-[12px] text-[#6B6A65]">
                            {formatMoneyFromNpr(
                              item.unitPriceNpr * item.qty,
                              settings.currency,
                              settings.nrbRates,
                            )}
                          </span>
                        </li>
                      ))}
                    </ul>
                  ) : null}

                  <p className="rounded border border-[#E6E4DF] bg-[#F8F7F4] px-2.5 py-1.5 text-[12.5px] text-[#52525B]">
                    <span className="font-medium text-[#18181B]">Source: </span>
                    {order.source} · {order.createdBy}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E6E4DF] pt-3">
                  <span className="font-mono text-[12px] text-[#6B6A65]">
                    {loc.primary}
                    {loc.roomLabel ? ` · ${loc.roomLabel}` : ""}
                    {loc.guestLabel ? ` · ${loc.guestLabel}` : ""}
                  </span>
                  <div className="flex items-center gap-2">
                    {order.status === "Pending" ? (
                      <Button
                        variant="primary"
                        onClick={() => hotelActions.advanceTicketStatus(order.id, "Preparing")}
                      >
                        Start Preparing
                      </Button>
                    ) : null}
                    {order.status === "Preparing" ? (
                      <Button
                        variant="primary"
                        onClick={() => hotelActions.advanceTicketStatus(order.id, "Ready")}
                      >
                        Mark Ready
                      </Button>
                    ) : null}
                    {order.status === "Ready" ? (
                      <span className="text-[12.5px] font-medium text-[#0F766E]">
                        Ready for waiter pickup
                      </span>
                    ) : null}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </StaffShell>
  );
}

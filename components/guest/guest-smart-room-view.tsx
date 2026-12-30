"use client";

import Link from "next/link";
import { KeyIcon } from "./guest-icons";
import { useActiveGuestContext } from "./use-active-guest";
import { compactActionButtonClass, primaryButtonClass } from "@/components/ui/form-field";
import { PageHeader } from "@/components/ui/page-header";
import { StatusBadge } from "@/components/ui/status-badge";
import { guestActions } from "@/lib/guest-store";
import type { SmartRoomState } from "@/lib/guest-types";
import { formatShortDate } from "@/lib/hotel-utils";

export function GuestSmartRoomView() {
  const { hotel, portal, booking } = useActiveGuestContext();
  if (!booking) return null;

  const { smartRoom } = portal;
  const featureAllowed = (hotel.settings.smartRoomEnabled ?? true) && smartRoom.enabled;

  if (!featureAllowed) {
    return (
      <div className="rounded-md border border-[#E6E4DF] bg-white p-6 text-center">
        <h1 className="text-[20px] font-semibold text-[#18181B]">
          Smart Room Controls Not Enabled
        </h1>
        <p className="mt-1 text-[14px] text-[#6B6A65]">
          This room uses a normal keycard instead of a phone key.
        </p>
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          <Link href="/guest" className={compactActionButtonClass}>
            Back to Guest Home
          </Link>
          <Link href="/guest/services" className={compactActionButtonClass}>
            Room Services
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4">
      <PageHeader
        title={`Smart Room · #${booking.roomNumber}`}
        actions={
          <span className="text-[13.5px] font-medium text-[#0F766E]">
            Mobile Key Enabled
          </span>
        }
      />

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        {/* Digital Room Key */}
        <section className="flex min-w-0 flex-col justify-between rounded-md border border-[#E6E4DF] bg-white p-4 sm:p-6 lg:col-span-5">
          <div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-[14px] font-semibold text-[#18181B]">
                <KeyIcon className="h-4 w-4 text-[#0F766E]" />
                <span>Mobile Room Key</span>
              </div>
              <StatusBadge
                label={smartRoom.keyUnlocked ? "Door Unlocked" : "Locked"}
                tone={smartRoom.keyUnlocked ? "green" : "neutral"}
              />
            </div>
            <p className="mt-2 font-mono text-[22px] font-semibold text-[#18181B]">
              Room {booking.roomNumber}
            </p>
            <p className="text-[13px] text-[#6B6A65]">
              Valid until {formatShortDate(booking.checkOutDate, "AD")} · {hotel.settings.defaultCheckOutTime}
            </p>
          </div>

          <button
            type="button"
            onClick={() =>
              guestActions.updateSmartRoom({ keyUnlocked: !smartRoom.keyUnlocked })
            }
            className={`${primaryButtonClass} mt-5 w-full justify-center`}
          >
            {smartRoom.keyUnlocked ? "Lock Room Door" : "Tap to Unlock Door"}
          </button>
        </section>

        {/* Climate, Lighting & Curtains */}
        <section className="min-w-0 divide-y divide-[#E6E4DF] rounded-md border border-[#E6E4DF] bg-white p-4 sm:p-6 lg:col-span-7">
          <div className="grid grid-cols-1 gap-4 pb-4 sm:grid-cols-2">
            <div>
              <p className="text-[13px] font-medium text-[#6B6A65]">
                Temperature
              </p>
              <div className="mt-2 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() =>
                    guestActions.updateSmartRoom({
                      temperatureC: Math.max(16, smartRoom.temperatureC - 1),
                    })
                  }
                  className={compactActionButtonClass}
                >
                  -1°C
                </button>
                <span className="font-mono text-[22px] font-semibold text-[#18181B]">
                  {smartRoom.temperatureC}°C
                </span>
                <button
                  type="button"
                  onClick={() =>
                    guestActions.updateSmartRoom({
                      temperatureC: Math.min(30, smartRoom.temperatureC + 1),
                    })
                  }
                  className={compactActionButtonClass}
                >
                  +1°C
                </button>
              </div>
            </div>

            <div>
              <p className="text-[13px] font-medium text-[#6B6A65]">Room Lights</p>
              <div className="mt-2 grid grid-cols-3 gap-1.5">
                {(["Bright", "Relax", "Sleep"] as SmartRoomState["lightingPreset"][]).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => guestActions.updateSmartRoom({ lightingPreset: p })}
                    className={`rounded-md border px-2 py-1.5 text-[13px] font-semibold transition-colors ${
                      smartRoom.lightingPreset === p
                        ? "border-[#0F766E] bg-[#F0FDFA] text-[#0F766E]"
                        : "border-[#D5D2CA] bg-white text-[#6B6A65] hover:text-[#18181B]"
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="py-4">
            <div className="flex justify-between text-[13px] font-semibold text-[#18181B]">
              <span>Curtains</span>
              <span className="font-mono text-[#0F766E]">{smartRoom.curtainsOpenPct}% Open</span>
            </div>
            <input
              id="guest-smart-curtains"
              type="range"
              aria-label="Curtains openness percentage"
              min={0}
              max={100}
              step={10}
              value={smartRoom.curtainsOpenPct}
              onChange={(e) =>
                guestActions.updateSmartRoom({ curtainsOpenPct: Number(e.target.value) })
              }
              className="mt-2 w-full accent-[#0F766E]"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-4">
            <div>
              <p className="text-[14px] font-semibold text-[#18181B]">Room Smart TV Casting</p>
              <p className="font-mono text-[12.5px] text-[#6B6A65]">
                Wi-Fi GreenHaven-Guest → Code: RM-{booking.roomNumber}-TV
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                guestActions.updateSmartRoom({ tvCastPaired: !smartRoom.tvCastPaired })
              }
              className={compactActionButtonClass}
            >
              {smartRoom.tvCastPaired ? "Connected" : "Pair TV"}
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}

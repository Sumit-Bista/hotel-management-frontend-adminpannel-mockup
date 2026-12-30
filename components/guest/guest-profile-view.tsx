"use client";

import { useState, type ChangeEvent, type FormEvent } from "react";
import { CopyIcon, StarIcon } from "./guest-icons";
import { useActiveGuestContext } from "./use-active-guest";
import {
  compactActionButtonClass,
  controlBaseClass,
  FormField,
  primaryButtonClass,
} from "@/components/ui/form-field";
import { PageHeader } from "@/components/ui/page-header";
import { StatusBadge } from "@/components/ui/status-badge";
import { guestActions } from "@/lib/guest-store";
import type { GuestLostFoundClaim } from "@/lib/guest-types";
import { formatMoneyFromNpr } from "@/lib/hotel-utils";

export function GuestProfileView() {
  const { hotel, portal, booking, guest } = useActiveGuestContext();

  const [rating, setRating] = useState<number>(5);
  const [comment, setComment] = useState("");
  const [pulseSubmitted, setPulseSubmitted] = useState<{ low: boolean } | null>(null);

  // Lost & Found form
  const [lfDesc, setLfDesc] = useState("");
  const [lfSpot, setLfSpot] = useState(`Room ${booking?.roomNumber ?? ""}`);
  const [lfPhoto, setLfPhoto] = useState("");
  const [lfPref, setLfPref] = useState<GuestLostFoundClaim["deliveryPreference"]>(
    "Hold at Front Desk",
  );
  const [lfAddr, setLfAddr] = useState("");
  const [promoCopied, setPromoCopied] = useState(false);

  if (!booking) return null;

  const myClaims = portal.lostFoundClaims.filter((l) => l.bookingId === booking.id);
  const myPastBookings = hotel.bookings.filter(
    (b) =>
      b.id !== booking.id &&
      b.guestName.toLowerCase() === booking.guestName.toLowerCase(),
  );

  function handlePulseSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!booking) return;
    const entry = guestActions.submitPulseFeedback(booking.id, rating, comment);
    setPulseSubmitted({ low: entry.dutyManagerAlerted });
    setComment("");
  }

  function handleLostPhoto(e: ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (f) setLfPhoto(f.name);
  }

  function handleLostSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!booking || !lfDesc.trim()) return;
    guestActions.submitLostFoundClaim({
      bookingId: booking.id,
      roomNumber: booking.roomNumber,
      guestName: booking.guestName,
      itemDescription: lfDesc.trim(),
      lastSeenLocation: lfSpot.trim(),
      photoName: lfPhoto,
      deliveryPreference: lfPref,
      courierAddress: lfAddr.trim(),
      today: hotel.today,
    });
    setLfDesc("");
    setLfPhoto("");
    setLfAddr("");
  }

  function copyDirectPromo() {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText("GREENHAVEN15").catch(() => {});
    }
    setPromoCopied(true);
    setTimeout(() => setPromoCopied(false), 2000);
  }

  return (
    <div className="grid grid-cols-1 gap-4">
      <PageHeader title="Feedback, Lost & Found & Profile" />

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        {/* In-Stay Pulse Check + Service Recovery */}
        <section className="min-w-0 rounded-md border border-[#E6E4DF] bg-white p-4 sm:p-6 lg:col-span-6">
          <h2 className="text-[15.5px] font-semibold text-[#18181B]">
            How is your stay going?
          </h2>
          <form onSubmit={handlePulseSubmit} className="mt-3 space-y-3">
            <div className="flex flex-wrap gap-2">
              {[1, 2, 3, 4, 5].map((num) => (
                <button
                  key={num}
                  type="button"
                  onClick={() => {
                    setRating(num);
                    setPulseSubmitted(null);
                  }}
                  className={`inline-flex items-center gap-1 rounded-lg border px-3 py-2 font-mono text-[14px] font-semibold ${
                    rating === num
                      ? num <= 3
                        ? "border-[#fecaca] bg-[#fef2f2] text-[#b91c1c]"
                        : "border-[#0F766E] bg-[#F0FDFA] text-[#0F766E]"
                      : "border-[#E6E4DF] bg-white text-[#6B6A65]"
                  }`}
                >
                  <StarIcon className="h-3.5 w-3.5" />
                  {num}
                </button>
              ))}
            </div>

            {rating <= 3 ? (
              <div className="rounded-md border border-[#fde68a] bg-[#fef3c7]/60 px-3 py-2 text-[13px] text-[#92400e]">
                Sorry something wasn&apos;t right. Sending this alerts the hotel manager right away.
              </div>
            ) : null}

            <FormField label={rating <= 3 ? "What can we fix right away?" : "Any comments about your stay?"} htmlFor="guest-pulse-comment">
              <textarea
                id="guest-pulse-comment"
                rows={2}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Write your feedback..."
                className={controlBaseClass}
              />
            </FormField>

            <button type="submit" className={primaryButtonClass}>
              {rating <= 3 ? "Send Urgent Alert to Manager" : "Send Feedback"}
            </button>

            {pulseSubmitted ? (
              pulseSubmitted.low ? (
                <div className="rounded-lg border border-[#fecaca] bg-[#fef2f2] p-3 text-[13.5px] font-medium text-[#b91c1c]">
                  Urgent alert sent. The manager has been notified and will contact Room {booking.roomNumber} shortly.
                </div>
              ) : (
                <div className="space-y-2 rounded-lg border border-[#0F766E]/40 bg-[#F0FDFA] p-3 text-[13.5px] text-[#0D645D]">
                  <p className="font-semibold">Thank you! Would you share your review publicly?</p>
                  <div className="flex flex-wrap gap-2">
                    <a
                      href="https://www.google.com/search?q=Green+Haven+Resort+%26+Farmyard+Sarlahi+reviews"
                      target="_blank"
                      rel="noreferrer"
                      className={compactActionButtonClass}
                    >
                      Review on Google
                    </a>
                    <a
                      href="https://www.tripadvisor.com"
                      target="_blank"
                      rel="noreferrer"
                      className={compactActionButtonClass}
                    >
                      Review on TripAdvisor
                    </a>
                  </div>
                </div>
              )
            ) : null}
          </form>
        </section>

        {/* Guest Profile, Loyalty & Direct Rebook Promo */}
        <section className="min-w-0 space-y-4 rounded-md border border-[#E6E4DF] bg-white p-4 sm:p-6 lg:col-span-6">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="text-[15.5px] font-semibold text-[#18181B]">
                Guest Profile &amp; Loyalty
              </h2>
              <p className="text-[13px] text-[#6B6A65]">
                {guest?.email ?? booking.email} · {guest?.nationality ?? booking.nationality}
              </p>
            </div>
            <span className="text-[13px] font-semibold tabular-nums text-[#0F766E]">
              {guest?.loyaltyPoints ?? 450} pts
            </span>
          </div>

          <div className="grid grid-cols-1 gap-2.5 border-y border-[#E6E4DF] py-3 text-[13px] sm:grid-cols-2">
            <div>
              <p className="text-[#6B6A65]">Food Preference</p>
              <p className="font-semibold text-[#18181B]">{guest?.dietaryPreference ?? "Garden"}</p>
            </div>
            <div>
              <p className="text-[#6B6A65]">Saved Room Preference</p>
              <p className="font-semibold text-[#18181B]">{guest?.roomPreference || "Garden Room"}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[#0F766E]/40 bg-[#F0FDFA] p-3">
            <div>
              <p className="text-[13.5px] font-semibold text-[#18181B]">
                Book Direct Next Time (15% Off)
              </p>
              <p className="font-mono text-[13px] text-[#0F766E]">Promo Code: GREENHAVEN15</p>
            </div>
            <button type="button" onClick={copyDirectPromo} className={compactActionButtonClass}>
              <CopyIcon className="h-3.5 w-3.5" />
              {promoCopied ? "Copied" : "Copy Code"}
            </button>
          </div>

          <div>
            <p className="pb-1.5 text-[13px] font-semibold text-[#18181B]">Stay History</p>
            <div className="divide-y divide-[#E6E4DF] border-t border-[#E6E4DF] text-[13px]">
              {myPastBookings.map((pb) => (
                <div key={pb.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 last:pb-0">
                  <span>
                    <strong className="font-mono">{pb.id}</strong> · Room {pb.roomNumber} ({pb.nights}n)
                  </span>
                  <span className="font-mono text-[#18181B]">
                    {formatMoneyFromNpr(pb.totalAmountNpr, hotel.settings.currency, hotel.settings.nrbRates)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>

      {/* Lost & Found Portal */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <form
          onSubmit={handleLostSubmit}
          className="min-w-0 space-y-3.5 rounded-md border border-[#E6E4DF] bg-white p-4 sm:p-6 lg:col-span-5"
        >
          <h2 className="text-[15.5px] font-semibold text-[#18181B]">
            Report a Lost Item
          </h2>
          <FormField label="What did you lose?" htmlFor="guest-lf-desc" required>
            <input
              id="guest-lf-desc"
              type="text"
              required
              value={lfDesc}
              onChange={(e) => setLfDesc(e.target.value)}
              placeholder="Black leather wallet / USB-C charger"
              className={controlBaseClass}
            />
          </FormField>
          <FormField label="Where did you last see it?" htmlFor="guest-lf-spot">
            <input
              id="guest-lf-spot"
              type="text"
              value={lfSpot}
              onChange={(e) => setLfSpot(e.target.value)}
              className={controlBaseClass}
            />
          </FormField>
          <FormField label="Item Photo (Optional)" htmlFor="guest-lf-photo" hint={lfPhoto || undefined}>
            <input
              id="guest-lf-photo"
              type="file"
              accept="image/*"
              onChange={handleLostPhoto}
              className={controlBaseClass}
            />
          </FormField>
          <FormField label="How should we return it?" htmlFor="guest-lf-pref">
            <select
              id="guest-lf-pref"
              value={lfPref}
              onChange={(e) => setLfPref(e.target.value as GuestLostFoundClaim["deliveryPreference"])}
              className={controlBaseClass}
            >
              <option value="Hold at Front Desk">Hold at Front Desk for Pickup</option>
              <option value="Courier Shipping">Ship to My Address</option>
            </select>
          </FormField>
          {lfPref === "Courier Shipping" ? (
            <FormField label="Shipping Address" htmlFor="guest-lf-addr" required>
              <input
                id="guest-lf-addr"
                type="text"
                required
                value={lfAddr}
                onChange={(e) => setLfAddr(e.target.value)}
                className={controlBaseClass}
              />
            </FormField>
          ) : null}
          <button type="submit" className={`${primaryButtonClass} w-full justify-center`}>
            Send Lost Item Report
          </button>
        </form>

        <section className="min-w-0 rounded-md border border-[#E6E4DF] bg-white p-4 sm:p-6 lg:col-span-7">
          <h2 className="pb-3 text-[15.5px] font-semibold text-[#18181B]">
            Your Lost Item Reports
          </h2>
          {myClaims.length === 0 ? (
            <p className="rounded border border-[#E6E4DF] bg-white px-3 py-5 text-center text-[14px] text-[#6B6A65]">
              No lost item reports yet.
            </p>
          ) : (
            <div className="divide-y divide-[#E6E4DF]">
              {myClaims.map((cl) => (
                <div key={cl.id} className="flex flex-wrap items-start justify-between gap-2 py-3 text-[13.5px]">
                  <div className="min-w-0">
                    <p className="font-semibold text-[#18181B]">{cl.itemDescription}</p>
                    <p className="text-[#6B6A65]">
                      Last seen: {cl.lastSeenLocation} · {cl.deliveryPreference}
                    </p>
                  </div>
                  <StatusBadge
                    label={cl.status}
                    tone={
                      cl.status === "Returned" || cl.status === "Shipped"
                        ? "green"
                        : cl.status === "Found & Stored"
                          ? "blue"
                          : "amber"
                    }
                  />
                </div>
              ))}
            </div>
          )}

          {portal.feedbackEntries.some((f) => f.bookingId === booking.id) ? (
            <div className="mt-6 border-t border-[#E6E4DF] pt-4">
              <h3 className="pb-2 text-[14.5px] font-semibold text-[#18181B]">
                Feedback Status
              </h3>
              <div className="divide-y divide-[#E6E4DF] text-[13.5px]">
                {portal.feedbackEntries
                  .filter((f) => f.bookingId === booking.id)
                  .map((fb) => (
                    <div key={fb.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                      <div className="min-w-0">
                        <p className="font-semibold text-[#18181B]">
                          {fb.rating} / 5 ★ {fb.comment ? `· ${fb.comment}` : ""}
                        </p>
                        {fb.resolvedNote ? (
                          <p className="mt-0.5 text-[13px] text-[#0F766E]">
                            Front Desk reply: {fb.resolvedNote}
                          </p>
                        ) : null}
                      </div>
                      <StatusBadge
                        label={fb.resolved ? "Resolved" : fb.dutyManagerAlerted ? "With Duty Manager" : "Received"}
                        tone={fb.resolved ? "green" : fb.dutyManagerAlerted ? "amber" : "neutral"}
                      />
                    </div>
                  ))}
              </div>
            </div>
          ) : null}
        </section>
      </div>
    </div>
  );
}

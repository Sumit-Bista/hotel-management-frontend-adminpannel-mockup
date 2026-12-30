"use client";

import { useMemo, useState } from "react";
import { CloseIcon } from "@/components/icons";
import {
  compactSelectClass,
  dangerButtonClass,
  primaryButtonClass,
} from "@/components/ui/form-field";
import { StatusBadge } from "@/components/ui/status-badge";
import {
  calculateNights,
  formatCompactDate,
  formatMoneyFromNpr,
  sortRoomsByNumber,
} from "@/lib/hotel-utils";
import type { GuestRoomRequest } from "@/lib/guest-types";
import type { CalendarMode, CurrencyCode, Room } from "@/lib/types";

interface BookingRequestDetailPanelProps {
  request: GuestRoomRequest;
  rooms: Room[];
  currency: CurrencyCode;
  nrbRates: Record<CurrencyCode, number>;
  calendarMode: CalendarMode;
  onAccept: (req: GuestRoomRequest, assignedRoomNumber: string) => void;
  onReject: (req: GuestRoomRequest) => void;
  assignedRoomNumber?: string;
  onChangeAssignedRoom?: (roomNumber: string) => void;
  isVerified?: boolean;
  onChangeVerified?: (verified: boolean) => void;
  onAfterAction?: () => void;
}

export function BookingRequestDetailPanel({
  request,
  rooms,
  currency,
  nrbRates,
  calendarMode,
  onAccept,
  onReject,
  assignedRoomNumber: controlledRoom,
  onChangeAssignedRoom,
  isVerified: controlledVerified,
  onChangeVerified,
  onAfterAction,
}: BookingRequestDetailPanelProps) {
  const [localRoom, setLocalRoom] = useState(request.requestedRoomNumber);
  const [localVerified, setLocalVerified] = useState(false);
  const [lightboxImage, setLightboxImage] = useState<{ title: string; url: string } | null>(null);

  const sortedRooms = useMemo(() => sortRoomsByNumber(rooms), [rooms]);
  const assignedRoomNumber = controlledRoom ?? localRoom ?? request.requestedRoomNumber;
  const isVerified = controlledVerified ?? localVerified;

  const setAssignedRoom = (roomNumber: string) => {
    if (onChangeAssignedRoom) {
      onChangeAssignedRoom(roomNumber);
    } else {
      setLocalRoom(roomNumber);
    }
  };

  const setVerified = (verified: boolean) => {
    if (onChangeVerified) {
      onChangeVerified(verified);
    } else {
      setLocalVerified(verified);
    }
  };

  const nights =
    request.checkInDate && request.checkOutDate
      ? calculateNights(request.checkInDate, request.checkOutDate)
      : 1;
  const matchedRoom = sortedRooms.find((r) => r.roomNumber === assignedRoomNumber);
  const nightlyRateNpr = request.roomRateNpr ?? matchedRoom?.nightlyRateNpr ?? 15000;
  const roomSubtotalNpr = nightlyRateNpr * nights;
  const experiencesTotalNpr =
    request.experiencesTotalNpr ??
    (request.selectedExperiences ?? []).reduce((sum, item) => sum + item.amountNpr, 0);
  const estimatedTotalNpr = request.estimatedTotalNpr ?? roomSubtotalNpr + experiencesTotalNpr;

  return (
    <div className="space-y-5">
      {/* Applicant Header */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E6E4DF] pb-3.5">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-[13px] font-medium text-[#6B6A65]">{request.id}</span>
            <span className="text-[#D5D2CA]">·</span>
            <span className="text-[13.5px] font-medium text-[#6B6A65]">
              {request.bookingAs === "organization"
                ? "Booking as Organization"
                : "Booking as Individual"}
            </span>
            <span className="text-[#D5D2CA]">·</span>
            <span className="font-mono text-[13px] text-[#6B6A65]">Sent {request.createdAt}</span>
          </div>
          <h3 className="mt-1.5 text-[19px] font-semibold tracking-tight text-[#18181B]">
            {request.guestName}
          </h3>
        </div>
        <StatusBadge label={request.status} />
      </div>

      {/* Stay & Contact Metadata Strip */}
      <div className="grid grid-cols-1 gap-4 border-b border-[#E6E4DF] pb-4 text-[14.5px] sm:grid-cols-3">
        <div>
          <p className="text-[13px] font-medium text-[#6B6A65]">Contact Information</p>
          <p className="mt-1 font-mono font-medium tabular-nums text-[#18181B]">
            {request.phone || "No phone"}
          </p>
          <p className="truncate text-[14px] text-[#6B6A65]">
            {request.email || "No email provided"}
          </p>
        </div>

        <div>
          <p className="text-[13px] font-medium text-[#6B6A65]">Requested Stay Dates</p>
          <p className="mt-1 font-mono font-medium tabular-nums text-[#18181B]">
            {request.checkInDate && request.checkOutDate
              ? `${formatCompactDate(request.checkInDate, calendarMode)} – ${formatCompactDate(request.checkOutDate, calendarMode)}`
              : "Flexible"}
          </p>
          <p className="font-mono text-[13.5px] tabular-nums text-[#6B6A65]">
            {nights} night{nights === 1 ? "" : "s"} · {request.adults ?? 1}{" "}
            {(request.adults ?? 1) === 1 ? "guest" : "guests"}
          </p>
        </div>

        <div>
          <p className="text-[13px] font-medium text-[#6B6A65]">Requested Room</p>
          <p className="mt-1 font-semibold text-[#18181B]">
            {request.requestedRoomName || request.roomCategory || "Standard"}
          </p>
          <p className="font-mono text-[13.5px] tabular-nums text-[#6B6A65]">
            Room #{request.requestedRoomNumber} · {request.roomCategory || "Garden"}
          </p>
        </div>
      </div>

      {/* Identity & Photo Verification */}
      <div className="space-y-3 border-b border-[#E6E4DF] pb-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-[15px] font-semibold text-[#18181B]">
            Identity &amp; Photo Verification
          </p>
          <p className="font-mono text-[13.5px] tabular-nums text-[#6B6A65]">
            {request.idType ?? "ID Document"}:{" "}
            <strong className="font-semibold text-[#18181B]">
              {request.idNumber ?? "Not provided"}
            </strong>
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          {[
            {
              side: "Front",
              name: request.idPhotoFrontName,
              url: request.idPhotoFrontUrl,
            },
            {
              side: "Back",
              name: request.idPhotoBackName,
              url: request.idPhotoBackUrl,
            },
          ].map((doc) => (
            <div
              key={doc.side}
              className="rounded-md border border-[#E6E4DF] bg-[#F8F7F4] p-3"
            >
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="text-[13px] font-medium text-[#6B6A65]">
                  {doc.side} of {request.idType ?? "ID"}
                </span>
                {doc.url ? (
                  <button
                    type="button"
                    onClick={() =>
                      setLightboxImage({
                        title: `${request.guestName} · ${request.idType ?? "ID"} (${doc.side})`,
                        url: doc.url!,
                      })
                    }
                    className="text-[13px] font-medium text-[#0F766E] hover:underline"
                  >
                    Enlarge Photo
                  </button>
                ) : null}
              </div>

              {doc.url ? (
                <button
                  type="button"
                  onClick={() =>
                    setLightboxImage({
                      title: `${request.guestName} · ${request.idType ?? "ID"} (${doc.side})`,
                      url: doc.url!,
                    })
                  }
                  className="block w-full overflow-hidden rounded border border-[#E6E4DF] bg-white focus:outline-none focus:ring-2 focus:ring-[#0F766E]/25"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={doc.url}
                    alt={`${doc.side} of ${request.idType ?? "ID"} for ${request.guestName}`}
                    className="aspect-[16/10] w-full bg-white object-contain"
                  />
                </button>
              ) : (
                <div className="flex aspect-[16/10] items-center justify-center rounded border border-dashed border-[#D5D2CA] bg-white text-[13px] text-[#6B6A65]">
                  No {doc.side.toLowerCase()} photo uploaded
                </div>
              )}
              {doc.name ? (
                <p className="mt-1.5 truncate font-mono text-[12px] text-[#6B6A65]">{doc.name}</p>
              ) : null}
            </div>
          ))}
        </div>
      </div>

      {/* Notes, Add-On Experiences & Estimate */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-2.5">
          <p className="text-[15px] font-semibold text-[#18181B]">
            Add-on Experiences &amp; Guest Notes
          </p>
          {request.selectedExperiences && request.selectedExperiences.length > 0 ? (
            <ul className="divide-y divide-[#E6E4DF] rounded-md border border-[#E6E4DF]">
              {request.selectedExperiences.map((exp) => (
                <li
                  key={exp.name}
                  className="flex items-center justify-between gap-2 px-3 py-2.5 text-[14px]"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium text-[#18181B]">{exp.name}</p>
                    <p className="text-[12.5px] text-[#6B6A65]">{exp.unit}</p>
                  </div>
                  <span className="shrink-0 font-mono text-[13.5px] tabular-nums text-[#18181B]">
                    {exp.amountNpr > 0
                      ? formatMoneyFromNpr(exp.amountNpr, currency, nrbRates)
                      : exp.unit}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-[14px] text-[#6B6A65]">No add-on experiences selected.</p>
          )}
          {request.notes ? (
            <div className="rounded-md border border-[#E6E4DF] bg-[#F8F7F4] px-3.5 py-2.5 text-[14px] text-[#18181B]">
              <span className="font-medium text-[#18181B]">Guest note: </span>
              {request.notes}
            </div>
          ) : null}
        </div>

        <div className="space-y-2.5">
          <p className="text-[15px] font-semibold text-[#18181B]">Estimated Charges</p>
          <div className="space-y-2 rounded-md border border-[#E6E4DF] bg-[#F8F7F4] p-3.5 text-[14px]">
            <div className="flex items-center justify-between gap-2 text-[#6B6A65]">
              <span>
                Room · {nights}n × {formatMoneyFromNpr(nightlyRateNpr, currency, nrbRates)}
              </span>
              <span className="font-mono tabular-nums text-[#18181B]">
                {formatMoneyFromNpr(roomSubtotalNpr, currency, nrbRates)}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2 text-[#6B6A65]">
              <span>Experiences subtotal</span>
              <span className="font-mono tabular-nums text-[#18181B]">
                {formatMoneyFromNpr(experiencesTotalNpr, currency, nrbRates)}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2 border-t border-[#E6E4DF] pt-2.5 text-[15px] font-semibold text-[#18181B]">
              <span>Estimated Total</span>
              <span className="font-mono tabular-nums">
                {formatMoneyFromNpr(estimatedTotalNpr, currency, nrbRates)}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Review Gate & Accept / Reject Footer */}
      {request.status === "Pending" ? (
        <div className="flex flex-col gap-3.5 border-t border-[#E6E4DF] pt-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="flex items-center gap-2 text-[14px] text-[#18181B]">
              <span className="font-medium text-[#18181B]">Assign room:</span>
              <select
                value={assignedRoomNumber}
                onChange={(e) => setAssignedRoom(e.target.value)}
                className={compactSelectClass}
              >
                {sortedRooms.map((r) => (
                  <option key={r.id} value={r.roomNumber}>
                    Room #{r.roomNumber} · {r.category} ({r.status})
                  </option>
                ))}
              </select>
            </label>

            <label className="inline-flex cursor-pointer items-center gap-2 text-[14px] font-medium text-[#18181B]">
              <input
                type="checkbox"
                checked={isVerified}
                onChange={(e) => setVerified(e.target.checked)}
                className="h-4 w-4 rounded border-[#D5D2CA] accent-[#0F766E]"
              />
              <span>I have reviewed all guest details and ID documents</span>
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-[13.5px] text-[#6B6A65]">
              {isVerified
                ? "Ready to accept — this will create a Confirmed booking in Check-In."
                : "Confirm guest details & ID verification above before accepting."}
            </p>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  onReject(request);
                  onAfterAction?.();
                }}
                className={dangerButtonClass}
              >
                Reject Request
              </button>
              <button
                type="button"
                disabled={!isVerified}
                onClick={() => {
                  onAccept(request, assignedRoomNumber);
                  onAfterAction?.();
                }}
                className={primaryButtonClass}
              >
                Accept Booking
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E6E4DF] pt-3.5 text-[14px] text-[#6B6A65]">
          <span>
            Decision: <strong className="text-[#18181B]">{request.status}</strong>
            {request.reviewedAt ? ` · ${request.reviewedAt}` : ""}
          </span>
          {request.createdBookingId ? (
            <span className="font-mono text-[13.5px] text-[#0F766E]">
              Linked Booking {request.createdBookingId} (Room #{request.requestedRoomNumber})
            </span>
          ) : null}
        </div>
      )}

      {/* ID Photo Inspection Modal */}
      {lightboxImage ? (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/55 p-4"
          role="dialog"
          aria-modal="true"
          aria-label={lightboxImage.title}
          onClick={() => setLightboxImage(null)}
        >
          <div
            className="w-full max-w-xl rounded-md border border-[#E6E4DF] bg-white p-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between gap-2 border-b border-[#E6E4DF] pb-2">
              <p className="text-[15px] font-semibold text-[#18181B]">{lightboxImage.title}</p>
              <button
                type="button"
                onClick={() => setLightboxImage(null)}
                aria-label="Close ID inspection preview"
                className="rounded p-1 text-[#6B6A65] hover:bg-[#F8F7F4] hover:text-[#18181B]"
              >
                <CloseIcon className="h-4 w-4" />
              </button>
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={lightboxImage.url}
              alt={lightboxImage.title}
              className="max-h-[70vh] w-full rounded border border-[#E6E4DF] bg-white object-contain"
            />
          </div>
        </div>
      ) : null}
    </div>
  );
}

interface BookingRequestReviewerProps {
  requests: GuestRoomRequest[];
  rooms: Room[];
  currency: CurrencyCode;
  nrbRates: Record<CurrencyCode, number>;
  calendarMode: CalendarMode;
  onAccept: (req: GuestRoomRequest, assignedRoomNumber: string) => void;
  onReject: (req: GuestRoomRequest) => void;
}

export function BookingRequestReviewer({
  requests,
  rooms,
  currency,
  nrbRates,
  calendarMode,
  onAccept,
  onReject,
}: BookingRequestReviewerProps) {
  const [filterMode, setFilterMode] = useState<"pending" | "reviewed">("pending");
  const [selectedId, setSelectedId] = useState<string>("");
  const [assignedRooms, setAssignedRooms] = useState<Record<string, string>>({});
  const [verifiedMap, setVerifiedMap] = useState<Record<string, boolean>>({});

  const pendingList = useMemo(
    () => requests.filter((r) => r.status === "Pending"),
    [requests],
  );
  const reviewedList = useMemo(
    () => requests.filter((r) => r.status !== "Pending"),
    [requests],
  );

  const visibleList = filterMode === "pending" ? pendingList : reviewedList;

  const activeRequest = useMemo(() => {
    const match = visibleList.find((r) => r.id === selectedId);
    return match ?? visibleList[0] ?? null;
  }, [selectedId, visibleList]);

  const assignedRoomNumber = activeRequest
    ? assignedRooms[activeRequest.id] ?? activeRequest.requestedRoomNumber
    : "";
  const isVerified = activeRequest ? Boolean(verifiedMap[activeRequest.id]) : false;

  return (
    <section
      id="section-review-accept"
      aria-labelledby="heading-review-accept"
      className="rounded-md border border-[#E6E4DF] bg-white"
    >
      {/* Section Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E6E4DF] px-4 py-3.5 sm:px-5">
        <div className="flex flex-wrap items-center gap-2.5">
          <h2 id="heading-review-accept" className="text-[16.5px] font-semibold text-[#18181B]">
            1. Review &amp; Accept Booking Requests
          </h2>
          <span className="font-mono text-[13px] tabular-nums text-[#6B6A65]">
            {pendingList.length} pending
          </span>
        </div>

        <div className="inline-flex rounded-md border border-[#E6E4DF] bg-[#F8F7F4] p-0.5 text-[14px]">
          <button
            type="button"
            onClick={() => setFilterMode("pending")}
            className={`rounded px-3 py-1.5 font-medium transition-colors ${
              filterMode === "pending"
                ? "bg-white text-[#18181B]"
                : "text-[#6B6A65] hover:text-[#18181B]"
            }`}
          >
            Pending ({pendingList.length})
          </button>
          <button
            type="button"
            onClick={() => setFilterMode("reviewed")}
            className={`rounded px-3 py-1.5 font-medium transition-colors ${
              filterMode === "reviewed"
                ? "bg-white text-[#18181B]"
                : "text-[#6B6A65] hover:text-[#18181B]"
            }`}
          >
            Reviewed ({reviewedList.length})
          </button>
        </div>
      </div>

      {visibleList.length === 0 || !activeRequest ? (
        <div className="px-4 py-8 text-center">
          <p className="text-[15px] font-medium text-[#18181B]">
            {filterMode === "pending"
              ? "No pending booking requests"
              : "No reviewed requests yet"}
          </p>
          <p className="mt-1 text-[14px] text-[#6B6A65]">
            {filterMode === "pending"
              ? "New booking requests submitted from the website appear here for review."
              : "Accepted and rejected booking requests are logged here."}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 divide-y divide-[#E6E4DF] lg:grid-cols-12 lg:divide-x lg:divide-y-0">
          {/* Left Column: Request Queue List (4 cols) */}
          <div className="lg:col-span-4">
            <div className="divide-y divide-[#E6E4DF]">
              {visibleList.map((req) => {
                const selected = req.id === activeRequest.id;
                return (
                  <button
                    key={req.id}
                    type="button"
                    onClick={() => setSelectedId(req.id)}
                    className={`flex w-full flex-col gap-1.5 px-4 py-3.5 text-left transition-colors ${
                      selected
                        ? "border-l-2 border-l-[#0F766E] bg-[#F0FDFA]"
                        : "hover:bg-[#F8F7F4]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[12.5px] font-medium text-[#6B6A65]">
                        {req.id}
                        {req.bookingAs === "organization" ? " · Org" : " · Individual"}
                      </span>
                      <StatusBadge label={req.status} />
                    </div>
                    <p className="truncate text-[15px] font-semibold text-[#18181B]">
                      {req.guestName}
                    </p>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[13.5px] text-[#6B6A65]">
                      <span className="truncate">
                        {req.requestedRoomName || req.roomCategory || `Room #${req.requestedRoomNumber}`}
                      </span>
                      <span className="font-mono tabular-nums text-[#6B6A65]">
                        {req.checkInDate && req.checkOutDate
                          ? `${formatCompactDate(req.checkInDate, calendarMode)}–${formatCompactDate(req.checkOutDate, calendarMode)}`
                          : req.createdAt}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Column: Full Website Details & Verification Inspector (8 cols) */}
          <div className="min-w-0 p-4 sm:p-5 lg:col-span-8">
            <BookingRequestDetailPanel
              key={activeRequest.id}
              request={activeRequest}
              rooms={rooms}
              currency={currency}
              nrbRates={nrbRates}
              calendarMode={calendarMode}
              assignedRoomNumber={assignedRoomNumber}
              onChangeAssignedRoom={(roomNumber) =>
                setAssignedRooms((prev) => ({
                  ...prev,
                  [activeRequest.id]: roomNumber,
                }))
              }
              isVerified={isVerified}
              onChangeVerified={(verified) =>
                setVerifiedMap((prev) => ({
                  ...prev,
                  [activeRequest.id]: verified,
                }))
              }
              onAccept={onAccept}
              onReject={onReject}
            />
          </div>
        </div>
      )}
    </section>
  );
}

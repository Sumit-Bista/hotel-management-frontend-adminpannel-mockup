export type StatusTone = "green" | "blue" | "amber" | "red" | "neutral";

const TONE_DOT: Record<StatusTone, string> = {
  green: "bg-[#0F766E]",
  blue: "bg-[#2563EB]",
  amber: "bg-[#D97706]",
  red: "bg-[#DC2626]",
  neutral: "bg-[#A1A1AA]",
};

const LABEL_TONE_MAP: Record<string, StatusTone> = {
  "Vacant Clean": "green",
  Inspected: "green",
  Clean: "green",
  Available: "green",
  Paid: "green",
  Active: "green",
  Connected: "green",
  Reported: "green",
  Submitted: "green",
  Synced: "green",
  Ready: "green",
  Settled: "green",
  Closed: "green",
  "Clocked In": "green",
  Resolved: "green",
  Claimed: "green",
  Accepted: "green",
  Approved: "green",
  Returned: "green",
  "Checked-In": "blue",
  Occupied: "blue",
  Confirmed: "blue",
  "In-Progress": "blue",
  Preparing: "blue",
  "Posted to Room": "blue",
  Served: "blue",
  Partial: "amber",
  "Vacant Dirty": "amber",
  Dirty: "amber",
  Urgent: "amber",
  Pending: "amber",
  Requested: "amber",
  Tentative: "amber",
  Stored: "amber",
  "In Progress": "amber",
  Open: "amber",
  "Out of Order": "red",
  Maintenance: "red",
  Unpaid: "red",
  Cancelled: "red",
  Voided: "red",
  Rejected: "red",
  Declined: "red",
  Blacklisted: "red",
  Inactive: "neutral",
  "Checked-Out": "neutral",
  Normal: "neutral",
  "Not Required": "neutral",
  "Clocked Out": "neutral",
  "On Leave": "neutral",
  Disposed: "neutral",
};

export function StatusBadge({
  label,
  tone,
}: {
  label: string;
  tone?: StatusTone;
}) {
  const resolvedTone = tone ?? LABEL_TONE_MAP[label] ?? "neutral";
  const dotClass = TONE_DOT[resolvedTone];

  return (
    <span className="inline-flex items-center gap-2 whitespace-nowrap text-[14px] font-medium leading-5 text-[#18181B]">
      <span className={`h-2 w-2 shrink-0 rounded-full ${dotClass}`} aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}

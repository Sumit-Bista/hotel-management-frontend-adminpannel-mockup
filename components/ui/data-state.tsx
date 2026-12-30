import { Inbox, LoaderCircle } from "lucide-react";

export function DataState({
  kind,
  title,
  description,
}: {
  kind: "loading" | "empty";
  title: string;
  description?: string;
}) {
  const Icon = kind === "loading" ? LoaderCircle : Inbox;
  return (
    <div
      role={kind === "loading" ? "status" : undefined}
      aria-live={kind === "loading" ? "polite" : undefined}
      className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-4"
    >
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-white text-emerald-700 shadow-sm">
        <Icon className={`h-4 w-4 ${kind === "loading" ? "animate-spin" : ""}`} />
      </span>
      <span>
        <span className="block text-sm font-semibold text-slate-800">{title}</span>
        {description ? (
          <span className="mt-0.5 block text-xs leading-5 text-slate-500">
            {description}
          </span>
        ) : null}
      </span>
    </div>
  );
}

"use client";

import type { ReactNode } from "react";
import { X } from "lucide-react";

export function Sheet({
  open,
  onOpenChange,
  title,
  description,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  children: ReactNode;
}) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-black/35 transition-opacity"
        onClick={() => onOpenChange(false)}
        aria-hidden="true"
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-[#E6E4DF] bg-white shadow-xl"
      >
        <div className="flex items-start justify-between gap-3 border-b border-[#E6E4DF] px-5 py-4">
          <div className="min-w-0">
            <h2 className="text-[16px] font-semibold text-[#18181B]">{title}</h2>
            {description ? (
              <p className="mt-0.5 text-[12.5px] text-[#6B6A65]">{description}</p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            aria-label="Close"
            className="rounded-md p-1.5 text-[#6B6A65] hover:bg-[#F4F3EF] hover:text-[#18181B]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-5">{children}</div>
      </aside>
    </div>
  );
}

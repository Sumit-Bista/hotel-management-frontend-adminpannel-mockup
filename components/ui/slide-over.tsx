"use client";

import { useEffect, useId, type ReactNode } from "react";
import { CloseIcon } from "@/components/icons";

export function SlideOver({
  open,
  onClose,
  title,
  subtitle,
  size = "lg",
  children,
  footer,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  size?: "md" | "lg" | "xl";
  children: ReactNode;
  footer?: ReactNode;
}) {
  const titleId = useId();

  useEffect(() => {
    if (!open) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  const widthClass =
    size === "xl"
      ? "sm:max-w-2xl"
      : size === "md"
        ? "sm:max-w-md"
        : "sm:max-w-xl";

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end no-print"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
    >
      <div
        className="fixed inset-0 bg-[#18181b]/40 transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        className={`relative z-10 flex h-full w-full flex-col border-l border-[#E6E4DF] bg-white ${widthClass}`}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#E6E4DF] bg-white px-5 py-3.5">
          <div className="min-w-0">
            <h2
              id={titleId}
              className="text-[17px] font-semibold tracking-tight text-[#18181B]"
            >
              {title}
            </h2>
            {subtitle ? (
              <p className="mt-0.5 font-mono text-[13px] text-[#6B6A65]">{subtitle}</p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close panel"
            className="rounded-md border border-[#E6E4DF] bg-white p-1.5 text-[#6B6A65] transition-colors hover:bg-[#F8F7F4] hover:text-[#18181B]"
          >
            <CloseIcon className="h-4 w-4" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-4">{children}</div>
        {footer ? (
          <div className="border-t border-[#E6E4DF] bg-white px-5 py-3.5">
            {footer}
          </div>
        ) : null}
      </div>
    </div>
  );
}

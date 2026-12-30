"use client";

import { Suspense, useEffect, useId, type ReactNode } from "react";
import { useSearchParams } from "next/navigation";
import { CloseIcon, SearchIcon } from "@/components/icons";

export const controlBaseClass =
  "w-full rounded-md border border-[#D5D2CA] bg-white px-3 py-2 text-[14.5px] leading-5 text-[#18181B] placeholder:text-[#9C9A94] transition-colors focus:border-[#0F766E] focus:outline-none focus:ring-1 focus:ring-[#0F766E] disabled:cursor-not-allowed disabled:bg-[#F8F7F4] disabled:text-[#6B6A65]";

export const selectBaseClass = `${controlBaseClass} select-chevron`;

export const compactSelectClass =
  "select-chevron rounded-md border border-[#D5D2CA] bg-white px-3 py-1.5 text-[14px] font-medium text-[#18181B] transition-colors focus:border-[#0F766E] focus:outline-none focus:ring-1 focus:ring-[#0F766E]";

export const primaryButtonClass =
  "inline-flex items-center justify-center gap-1.5 rounded-md border border-[#0F766E] bg-[#0F766E] px-4 py-2 text-[14.5px] font-medium leading-5 text-white transition-colors hover:border-[#0D645D] hover:bg-[#0D645D] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/25 disabled:cursor-not-allowed disabled:opacity-50";

export const secondaryButtonClass =
  "inline-flex items-center justify-center gap-1.5 rounded-md border border-[#D5D2CA] bg-white px-4 py-2 text-[14.5px] font-medium leading-5 text-[#18181B] transition-colors hover:bg-[#F8F7F4] focus:outline-none focus:ring-1 focus:ring-[#D5D2CA] disabled:cursor-not-allowed disabled:opacity-50";

export const dangerButtonClass =
  "inline-flex items-center justify-center gap-1.5 rounded-md border border-[#FECACA] bg-white px-4 py-2 text-[14.5px] font-medium leading-5 text-[#B91C1C] transition-colors hover:bg-[#FEF2F2] focus:outline-none focus:ring-1 focus:ring-[#DC2626]/20 disabled:cursor-not-allowed disabled:opacity-50";

export const compactActionButtonClass =
  "inline-flex items-center justify-center gap-1.5 rounded-md border border-[#E6E4DF] bg-white px-3 py-1.5 text-[13.5px] font-medium leading-4 text-[#18181B] transition-colors hover:border-[#D5D2CA] hover:bg-[#F8F7F4] disabled:cursor-not-allowed disabled:opacity-50";

export const compactPrimaryActionClass =
  "inline-flex items-center justify-center gap-1.5 rounded-md border border-[#0F766E] bg-[#0F766E] px-3 py-1.5 text-[13.5px] font-medium leading-4 text-white transition-colors hover:border-[#0D645D] hover:bg-[#0D645D] disabled:cursor-not-allowed disabled:opacity-50";

export const compactDangerActionClass =
  "inline-flex items-center justify-center gap-1.5 rounded-md border border-transparent bg-transparent px-2.5 py-1.5 text-[13.5px] font-medium leading-4 text-[#6B6A65] transition-colors hover:border-[#FECACA] hover:bg-[#FEF2F2] hover:text-[#B91C1C] disabled:cursor-not-allowed disabled:opacity-50";

export function FormField({
  label,
  htmlFor,
  error,
  hint,
  required,
  className = "",
  children,
}: {
  label: string;
  htmlFor?: string;
  error?: string;
  hint?: string;
  required?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      <label
        htmlFor={htmlFor}
        className="text-[13.5px] font-medium text-[#6B6A65]"
      >
        {label}
        {required ? <span className="ml-0.5 text-[#DC2626]">*</span> : null}
      </label>
      {children}
      {error ? (
        <p className="text-[13px] font-medium text-[#DC2626]" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="text-[13px] text-[#6B6A65]">{hint}</p>
      ) : null}
    </div>
  );
}

export function SearchInput({
  value,
  onChange,
  placeholder,
  ariaLabel,
  id,
  className = "",
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  ariaLabel: string;
  id?: string;
  className?: string;
}) {
  const autoId = useId();
  const inputId = id ?? autoId;
  return (
    <div className={`relative ${className}`}>
      <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B6A65]" />
      <input
        id={inputId}
        name={inputId}
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={ariaLabel}
        className={`${controlBaseClass} pl-9`}
      />
    </div>
  );
}

export interface TabOption<T extends string> {
  key: T;
  label: string;
  badge?: number | string;
}

export function TabStrip<T extends string>({
  tabs,
  activeKey,
  onChange,
}: {
  tabs: ReadonlyArray<TabOption<T>>;
  activeKey: T;
  onChange: (key: T) => void;
}) {
  return (
    <div
      className="flex w-full max-w-full min-w-0 items-center gap-1 overflow-x-auto border-b border-[#E6E4DF] sm:flex-wrap"
      role="tablist"
    >
      {tabs.map((t) => {
        const active = t.key === activeKey;
        return (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(t.key)}
            className={`relative inline-flex shrink-0 items-center gap-2 whitespace-nowrap border-b-2 px-3.5 py-2.5 text-[14.5px] transition-colors ${
              active
                ? "border-[#0F766E] font-semibold text-[#18181B]"
                : "border-transparent font-medium text-[#6B6A65] hover:text-[#18181B]"
            }`}
          >
            <span>{t.label}</span>
            {t.badge !== undefined ? (
              <span
                className={`font-mono text-[13px] font-medium leading-none tabular-nums ${
                  active ? "text-[#0F766E]" : "text-[#6B6A65]"
                }`}
              >
                ({t.badge})
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}

export function NoticeBanner({
  message,
  onDismiss,
  tone = "success",
}: {
  message: string;
  onDismiss?: () => void;
  tone?: "success" | "warning";
}) {
  if (!message) return null;
  const borderAccent =
    tone === "warning" ? "border-l-2 border-l-[#D97706]" : "border-l-2 border-l-[#0F766E]";
  return (
    <div
      className={`flex items-center justify-between gap-3 rounded-md border border-[#E6E4DF] bg-white px-4 py-3 text-[14.5px] font-medium text-[#18181B] ${borderAccent}`}
      role="status"
    >
      <span>{message}</span>
      {onDismiss ? (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss message"
          className="rounded p-0.5 text-[#6B6A65] transition-colors hover:text-[#18181B]"
        >
          <CloseIcon className="h-4 w-4" />
        </button>
      ) : null}
    </div>
  );
}

function TabParamReader<T extends string>({
  validTabs,
  onSync,
}: {
  validTabs: readonly T[];
  onSync: (tab: T) => void;
}) {
  const params = useSearchParams();
  const tabParam = params.get("tab") as T | null;

  useEffect(() => {
    if (tabParam && validTabs.includes(tabParam)) {
      onSync(tabParam);
    }
  }, [onSync, tabParam, validTabs]);

  return null;
}

export function SearchParamTabSync<T extends string>({
  validTabs,
  onSync,
}: {
  validTabs: readonly T[];
  onSync: (tab: T) => void;
}) {
  return (
    <Suspense fallback={null}>
      <TabParamReader validTabs={validTabs} onSync={onSync} />
    </Suspense>
  );
}

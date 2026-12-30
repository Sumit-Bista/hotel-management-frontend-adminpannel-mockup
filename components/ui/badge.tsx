import type { HTMLAttributes } from "react";

type BadgeVariant = "default" | "teal" | "warning" | "danger" | "muted";

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  default: "border-[#E6E4DF] bg-[#F4F3EF] text-[#18181B]",
  teal: "border-[#0F766E]/30 bg-[#F0FDFA] text-[#0F766E]",
  warning: "border-[#D97706]/30 bg-[#FFFBEB] text-[#B45309]",
  danger: "border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C]",
  muted: "border-[#E6E4DF] bg-white text-[#6B6A65]",
};

export function Badge({
  variant = "default",
  className = "",
  ...props
}: HTMLAttributes<HTMLSpanElement> & { variant?: BadgeVariant }) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11.5px] font-medium ${VARIANT_CLASSES[variant]} ${className}`}
      {...props}
    />
  );
}

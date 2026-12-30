import type { ButtonHTMLAttributes } from "react";

type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    "bg-[#0F766E] text-white hover:bg-[#0D645D] border border-transparent",
  secondary:
    "bg-white text-[#18181B] border border-[#D5D2CA] hover:bg-[#F4F3EF]",
  ghost:
    "bg-transparent text-[#6B6A65] border border-transparent hover:bg-[#F4F3EF] hover:text-[#18181B]",
  danger:
    "bg-[#DC2626] text-white hover:bg-[#B91C1C] border border-transparent",
};

export function Button({
  variant = "secondary",
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant }) {
  return (
    <button
      className={`inline-flex items-center justify-center gap-1.5 rounded-md px-3 py-1.5 text-[13px] font-medium transition-colors disabled:opacity-50 ${VARIANT_CLASSES[variant]} ${className}`}
      {...props}
    />
  );
}

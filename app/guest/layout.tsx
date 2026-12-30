import type { Metadata } from "next";
import type { ReactNode } from "react";
import { GuestShell } from "@/components/guest/guest-shell";

export const metadata: Metadata = {
  title: "Guest Stay Portal · Green Haven",
  description: "Green Haven in-stay portal for room dining, guest services, and billing.",
};

export default function GuestLayout({ children }: { children: ReactNode }) {
  return <GuestShell>{children}</GuestShell>;
}

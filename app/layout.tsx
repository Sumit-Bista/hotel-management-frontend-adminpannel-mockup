import type { Metadata } from "next";
import { DM_Sans, Lora } from "next/font/google";
import { AppShell } from "@/components/layout/app-shell";
import "./globals.css";

const dmSans = DM_Sans({
  variable: "--font-ui",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const lora = Lora({
  variable: "--font-heading",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

export const metadata: Metadata = {
  title: "Green Haven — Operations",
  description:
    "Property operations, reservations, housekeeping, dining, and guest services for Green Haven Resort & Farmyard.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${dmSans.variable} ${lora.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-[#F8F7F4] font-sans text-[#18181B]">
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}

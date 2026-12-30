"use client";

import { GuestGuidesRidesCard } from "@/components/guest/guest-guides-rides-card";
import { PageHeader } from "@/components/ui/page-header";

export default function GuestRideGuidePage() {
  return (
    <div className="space-y-5">
      <PageHeader
        title="Book Ride / Guide"
        description="Ask reception to arrange a local guide for visits or a car, taxi, or e-rickshaw ride."
      />
      <GuestGuidesRidesCard />
    </div>
  );
}

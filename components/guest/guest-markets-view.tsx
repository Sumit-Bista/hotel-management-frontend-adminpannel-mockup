"use client";

import { ExternalLinkIcon } from "./guest-icons";
import { PageHeader } from "@/components/ui/page-header";
import { primaryButtonClass } from "@/components/ui/form-field";

const PLATFORMS = [
  {
    name: "HamiRider",
    url: "https://hamirider.com/",
    image: "/images/hamirider.png",
    imageAlt: "HamiRider rideshare and transport frontpage",
    description:
      "Fast local rides across the city. Book a bike or cab anytime during your stay.",
  },
  {
    name: "HamiChhau",
    url: "https://hamichhau.com/",
    image: "/images/hamichhau.png",
    imageAlt: "HamiChhau online market frontpage",
    description:
      "Shop local essentials, groceries, electronics, and gifts with doorstep delivery.",
  },
] as const;

export function GuestMarketsView() {
  return (
    <div className="space-y-4">
      <PageHeader
        title="Rides / Online Markets"
        description="Trusted partner transport and local online shopping during your stay."
      />

      <div className="grid grid-cols-1 divide-y divide-[#E6E4DF] overflow-hidden rounded-md border border-[#E6E4DF] bg-white lg:grid-cols-2 lg:divide-x lg:divide-y-0">
        {PLATFORMS.map((site) => (
          <section key={site.name} className="flex min-w-0 flex-col justify-between gap-4 p-5">
            <div className="space-y-3.5">
              <div className="aspect-[1574/829] w-full overflow-hidden rounded-md border border-[#E6E4DF] bg-white">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={site.image}
                  alt={site.imageAlt}
                  className="block h-full w-full object-contain object-center"
                />
              </div>

              <div>
                <h2 className="text-[16px] font-semibold text-[#18181B]">
                  {site.name}
                </h2>
                <p className="mt-1 text-[13.5px] leading-relaxed text-[#6B6A65]">
                  {site.description}
                </p>
              </div>
            </div>

            <div>
              <a
                href={site.url}
                target="_blank"
                rel="noopener noreferrer"
                className={`${primaryButtonClass} w-full justify-center sm:w-auto`}
              >
                <span>Visit Website</span>
                <ExternalLinkIcon className="h-4 w-4 shrink-0" />
              </a>
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}

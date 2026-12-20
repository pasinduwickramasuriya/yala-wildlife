"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import PackageCard from "@/components/PackageCard";
import { OrganizationJsonLd, LocalBusinessJsonLd } from "@/components/JsonLd";
import PackagesFAQSection from "@/components/PackagesFAQSection";
import { BreadcrumbJsonLd } from "@/components/BreadcrumbJsonLd";
import { SafariPackageJsonLd } from "@/components/SafariPackageJsonLd";
import { AutoSEOWrapper } from "@/components/AutoSEOWrapper";
import AdvancePaymentButton from "@/components/AdvancePaymentButton";

interface SafariPackage {
  id: string;
  name: string;
  slug: string;
  description?: string;
  price?: number;
  imageUrl?: string;
  mealPrice: number;
  ticketPrice: number;
}

const BREADCRUMB_ITEMS = [
  { name: "Home", item: "/" },
  { name: "Safari Packages", item: "/safari-packages" },
];

const TRUST_STRIPS = [
  "SLTDA LICENSED OPERATOR",
  "CERTIFIED NATURALIST INTELLIGENCE",
  "ALL INCLUSIVE EXPEDITION LOGISTICS",
  "PREMIUM WILDLIFE PHOTOGRAPHY SUPPORT",
];

let cachedPackages: SafariPackage[] | null = null;

export default function ClientSafariPackages() {
  const [packages, setPackages] = useState<SafariPackage[]>(() => cachedPackages ?? []);
  const [loading, setLoading] = useState(() => cachedPackages === null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    fetch("/api/package", { signal: controller.signal })
      .then((res) => {
        if (!res.ok) throw new Error("Failed to fetch packages");
        return res.json();
      })
      .then((data: SafariPackage[]) => {
        if (!active) return;
        const list = Array.isArray(data) ? data : [];
        cachedPackages = list;
        setPackages(list);
        setError(null);
      })
      .catch((err: unknown) => {
        if (!active || (err instanceof Error && err.name === "AbortError")) return;
        setError(err instanceof Error ? err.message : "An error occurred");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, []);

  return (
    <>
      <OrganizationJsonLd />
      <LocalBusinessJsonLd />
      <BreadcrumbJsonLd items={BREADCRUMB_ITEMS} />
      {packages.map((pkg) => (
        <SafariPackageJsonLd key={pkg.id} package={pkg} />
      ))}

      <div className="min-h-screen bg-[#050505] relative text-white overflow-x-clip selection:bg-green-500/30">
        {/* BACKGROUND IMAGE - NO BLUR, NO ANIMATIONS */}
        <div className="fixed inset-0 z-0 pointer-events-none">
          <Image
            src="/uploads/1748935199061-20250603_1239_Leopard%20Emerges%20from%20Darkness_simple_compose_01jwt9yv7qect8krxy794bcr23.webp"
            alt="Yala Leopard Background"
            fill
            priority
            sizes="100vw"
            quality={70}
            className="object-cover opacity-90"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-black/80 via-transparent to-black/80" />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_transparent_20%,_rgba(0,0,0,0.6)_100%)]" />
        </div>

        {/* MAIN CONTENT */}
        <section className="relative z-10 w-full py-24 px-4 md:px-6">
          {/* HERO HEADER */}
          <div className="container max-w-7xl mx-auto mb-16 text-center">
            <h1 className="flex justify-center items-center mb-10 selection:bg-[#00ff00] selection:text-black">
              <div className="inline-block bg-black/80 px-6 py-2.5 rounded-full shadow-2xl">
                <span className="text-[15px] sm:text-base font-bold text-white tracking-wider leading-snug">
                  Yala Safari Packages
                </span>
              </div>
            </h1>

            <div className="flex flex-col items-center gap-1.5 max-w-5xl mx-auto px-4 mb-16">
              <div className="inline-block bg-black/80 px-6 py-1.5 rounded-full shadow-xl">
                <p className="text-[13px] text-white font-medium tracking-wide leading-snug text-center">
                  Explore the breathtaking beauty of Yala National Park with our expert-guided safari packages.
                </p>
              </div>

              <div className="inline-block bg-black/80 px-6 py-1.5 rounded-full shadow-xl">
                <p className="text-[13px] text-white font-medium tracking-wide leading-snug text-center">
                  Witness the park&apos;s rich biodiversity, including elusive leopards and majestic elephants.
                </p>
              </div>

              <div className="inline-block bg-black/80 px-6 py-1.5 rounded-full shadow-xl">
                <p className="text-[13px] text-white font-medium tracking-wide leading-snug text-center">
                  Apex predator surveillance and habitat monitoring protocols managed by senior field guides.
                </p>
              </div>

              {/* ADVANCE PAYMENT STRIP */}
              <div className="flex flex-col items-center justify-center gap-4 pt-4">
                <div className="inline-block bg-black/80 px-6 py-2 rounded-full shadow-md">
                  <h3 className="text-[#fff] font-bold tracking-wider text-[10px] sm:text-xs">
                    Custom Expeditions Only
                  </h3>
                </div>

                <div className="inline-block bg-black/80 px-8 py-3.5 rounded-full max-w-sm shadow-xl">
                  <p className="text-white text-[11px] sm:text-xs font-normal leading-relaxed text-center">
                    Have a pre-arranged custom expedition with our team? <br />
                    Secure your booking directly right here.
                  </p>
                </div>

                <div className="inline-block">
                  <AdvancePaymentButton />
                </div>
              </div>
            </div>
          </div>

          {/* PACKAGES GRID */}
          <div id="packages-grid" className="max-w-[1440px] mx-auto px-6 md:px-24 lg:px-48 pb-20 relative z-10 scroll-mt-24">
            {loading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 justify-items-center">
                {[0, 1, 2].map((i) => (
                  <div
                    key={i}
                    className="w-[280px] md:w-full aspect-[3/4] bg-black/80 rounded-[2.5rem]"
                  />
                ))}
              </div>
            ) : error ? (
              <div className="flex justify-center">
                <div className="bg-black/80 px-6 py-3 rounded-2xl shadow-2xl">
                  <p className="text-red-400 text-[10px] font-bold uppercase tracking-widest leading-none">
                    System Error: {error}
                  </p>
                </div>
              </div>
            ) : packages.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-12 lg:gap-x-10 justify-items-center">
                {packages.map((pkg) => (
                  <div key={pkg.id} className="w-[280px] md:w-full max-w-[340px]">
                    <div className="h-full">
                      <PackageCard slug={pkg.slug} />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex justify-center">
                <div className="bg-black/80 px-10 py-5 rounded-full shadow-2xl">
                  <p className="text-neutral-400 text-[9px] font-bold uppercase tracking-widest text-center italic">
                    No expeditions currently available.
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* EXPEDITION INTELLIGENCE NOTES */}
          <div className="flex flex-col items-center gap-1.5 max-w-6xl mx-auto px-4 mt-20 mb-24 selection:bg-[#00ff00] selection:text-black">
            <div className="inline-block bg-black/80 px-5 py-1.5 rounded-full mb-1 shadow-md">
              <h2 className="text-[13px] font-bold text-[#00ff00] tracking-wider">
                Expedition Intelligence Notes
              </h2>
            </div>

            <div className="inline-block bg-black/80 px-6 py-1.5 rounded-full shadow-xl">
              <p className="text-[13px] text-white font-medium tracking-wide leading-snug text-center">
                Explore curated Yala National Park safari packages designed for mission-specific traveler requirements and budgets.
              </p>
            </div>

            <div className="inline-block bg-black/80 px-6 py-1.5 rounded-full shadow-xl">
              <p className="text-[13px] text-white font-medium tracking-wide leading-snug text-center">
                Half-day excursions: 4-hour deep-penetration missions into Block 1. Witness leopards and elephants with expert naturalist guides.
              </p>
            </div>

            <div className="inline-block bg-black/80 px-6 py-1.5 rounded-full shadow-xl">
              <p className="text-[13px] text-white font-medium tracking-wide leading-snug text-center">
                Full-day expeditions: 10-hour comprehensive multi-zone coverage. Includes premium photography support and tactical logistics.
              </p>
            </div>

            <div className="flex flex-wrap justify-center gap-2 pt-4">
              {TRUST_STRIPS.map((status) => (
                <div key={status} className="bg-black/80 px-4 py-1.5 rounded-full shadow-md">
                  <span className="text-[7px] md:text-[9px] font-semibold uppercase tracking-wider text-neutral-300">
                    {status}
                  </span>
                </div>
              ))}
            </div>

            <div className="sr-only">
              <AutoSEOWrapper
                pageTitle="Yala Safari Packages | Half Day, Full Day & Private Tours"
                pageDescription="Choose from half-day, full-day, and private Yala safari packages. All-inclusive tours with expert guides and luxury jeeps."
                pageType="package"
              >
                <p>Explore our carefully curated Yala National Park safari packages designed to suit every travelers needs and budget. From budget-friendly half-day excursions to luxury full-day expeditions, we offer the best safari experiences in Sri Lanka.</p>
                <p>Our half-day safari package is perfect for travelers with limited time. Departing at dawn or afternoon, this 4-hour adventure takes you deep into Block 1 of Yala National Park. Witness leopards, elephants, crocodiles, and exotic birds in their natural habitat with our expert naturalist guides.</p>
              </AutoSEOWrapper>
            </div>
          </div>

          <PackagesFAQSection />
        </section>
      </div>
    </>
  );
}
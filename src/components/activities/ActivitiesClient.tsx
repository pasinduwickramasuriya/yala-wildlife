"use client";

import { useEffect, useMemo, useState } from "react";
import { RotateCcw, ChevronDown } from "lucide-react";
import type { ActivityData } from "@/types/activity";
import { formatDealRemaining } from "@/lib/activity-helpers";
import ActivitySearchBar from "@/components/activities/ActivitySearchBar";
import ActivityCard from "@/components/activities/ActivityCard";
import ActivityFilters, { DurationFilter } from "@/components/activities/ActivityFilters";

const MAIN_BG_IMAGE =
  "/uploads/1748935199061-20250603_1239_Leopard%20Emerges%20from%20Darkness_simple_compose_01jwt9yv7qect8krxy794bcr23.webp";

const TOP_SEO_FAQS = [
  {
    question: "What is the best time of day for a Yala National Park safari in Sri Lanka?",
    answer:
      "Early morning sunrise safaris starting around 5:30 AM – 6:00 AM offer the highest chance of spotting leopards, sloth bears, and elephants while temperatures are cool. Afternoon game drives from 2:00 PM – 6:00 PM are also rewarding around waterholes as wildlife comes out to drink.",
  },
  {
    question: "Are Yala National Park entrance tickets included in the safari jeep price?",
    answer:
      "Most private 4x4 safari jeep and hotel transfer packages separate the jeep & guide rate from the Department of Wildlife Conservation (DWC) park entrance ticket (around $42 USD per foreign adult), which can be paid at the park gate or added during booking.",
  },
  {
    question: "Can I book a Yala safari with hotel pickup from Galle, Mirissa, or Tangalle and drop-off in Ella?",
    answer:
      "Yes. Our combined Safari & Drop-Off tours pick you up directly from coastal hotels in Hikkaduwa, Galle, Unawatuna, Weligama, Mirissa, Hiriketiya, or Tangalle in an air-conditioned vehicle, include a guided 4x4 Yala game drive, and drop you off at your hotel in Ella.",
  },
  {
    question: "Do your safari tours and transfers offer free cancellation?",
    answer:
      "Yes, eligible safari experiences and private transfers include free cancellation up to 24 hours before your scheduled pickup time. You can use the Free Cancellation filter on this page to view all flexible bookings.",
  },
  {
    question: "What type of safari vehicles and guides are provided?",
    answer:
      "All wildlife game drives operate in well-maintained 4x4 Toyota Hilux safari jeeps with elevated seating for unobstructed photography, driven by experienced local trackers and naturalist guides.",
  },
];

function parseDurationHours(duration: string): number {
  const matches = duration?.match(/(\d+(?:\.\d+)?)/g);
  if (!matches || matches.length === 0) return 0;
  const nums = matches.map(Number);
  return nums.reduce((sum, n) => sum + n, 0) / nums.length;
}

interface ActivitiesClientProps {
  initialActivities: ActivityData[];
}

export default function ActivitiesClient({ initialActivities }: ActivitiesClientProps) {
  const safeActivities = useMemo(
    () => (Array.isArray(initialActivities) ? initialActivities : []),
    [initialActivities]
  );
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  // useEffect(() => {        hydration error fixes 
  //   const interval = setInterval(() => setNowMs(Date.now()), 1000);
  //   return () => clearInterval(interval);
  // }, []); 
  useEffect(() => {
  setNowMs(Date.now());
  const interval = setInterval(() => setNowMs(Date.now()), 1000);
  return () => clearInterval(interval);
}, []);

  const maxAvailablePrice = useMemo(() => {
    const prices = safeActivities.map((a) => Number(a.pricePerPerson ?? 0));
    return Math.max(200, ...prices);
  }, [safeActivities]);

  const [searchQuery, setSearchQuery] = useState<string>("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [maxPrice, setMaxPrice] = useState<number>(maxAvailablePrice);
  const [durationFilter, setDurationFilter] = useState<DurationFilter>("all");
  const [freeCancellationOnly, setFreeCancellationOnly] = useState<boolean>(false);

  const categories = useMemo(() => {
    const unique = Array.from(new Set(safeActivities.map((a) => a.category).filter(Boolean)));
    return ["all", ...unique];
  }, [safeActivities]);

  const filteredActivities = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return safeActivities.filter((item) => {
      const deal = item.flashDeal?.enabled ? item.flashDeal : undefined;
      const dealActive = Boolean(deal && formatDealRemaining(deal.endsAt, nowMs));
      const effectivePrice =
        dealActive && deal ? deal.flashPricePerPerson : Number(item.pricePerPerson ?? 0);

      if (q) {
        const titleMatch = item.title?.toLowerCase().includes(q);
        const locationMatch = item.locationLabel?.toLowerCase().includes(q);
        const categoryMatch = item.category?.toLowerCase().includes(q);
        const overviewMatch = item.overview?.some((line) => line.toLowerCase().includes(q));
        const highlightMatch = item.highlights?.some((line) => line.toLowerCase().includes(q));
        if (!titleMatch && !locationMatch && !categoryMatch && !overviewMatch && !highlightMatch) {
          return false;
        }
      }

      if (selectedCategory !== "all" && item.category !== selectedCategory) {
        return false;
      }
      if (effectivePrice > 0 && effectivePrice > maxPrice) {
        return false;
      }
      if (freeCancellationOnly && !item.freeCancellation) {
        return false;
      }
      if (durationFilter !== "all") {
        const hours = parseDurationHours(item.duration);
        if (durationFilter === "short" && !(hours > 0 && hours <= 5)) return false;
        if (durationFilter === "half-day" && !(hours > 5 && hours <= 8)) return false;
        if (durationFilter === "full-day" && !(hours > 8)) return false;
      }
      return true;
    });
  }, [safeActivities, searchQuery, selectedCategory, maxPrice, freeCancellationOnly, durationFilter, nowMs]);

  const activeFilterCount =
    (selectedCategory !== "all" ? 1 : 0) +
    (maxPrice < maxAvailablePrice ? 1 : 0) +
    (durationFilter !== "all" ? 1 : 0) +
    (freeCancellationOnly ? 1 : 0);

  const hasActiveFilters = searchQuery.trim().length > 0 || activeFilterCount > 0;

  const resetFilters = () => {
    setSearchQuery("");
    setSelectedCategory("all");
    setMaxPrice(maxAvailablePrice);
    setDurationFilter("all");
    setFreeCancellationOnly(false);
  };

  const faqSchema = useMemo(
    () => ({
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: TOP_SEO_FAQS.map((faq) => ({
        "@type": "Question",
        name: faq.question,
        acceptedAnswer: {
          "@type": "Answer",
          text: faq.answer,
        },
      })),
    }),
    []
  );

  return (
    <main className="relative min-h-screen bg-[#050505] text-white pt-20 pb-10 sm:pt-14 sm:pb-12 lg:py-10 px-4 sm:px-6 overflow-x-clip">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />

      <div className="fixed inset-0 z-0 pointer-events-none bg-black" aria-hidden="true">
        <img
          src={MAIN_BG_IMAGE}
          alt=""
          className="w-full h-full object-cover object-center opacity-75"
        />
      </div>

      <div className="relative z-10 max-w-7xl mx-auto space-y-10 sm:space-y-14">
        <header className="space-y-4 pt-1">
          <div className="space-y-3">
            <h1 className="w-fit max-w-full rounded-2xl sm:rounded-full bg-black px-4 py-2 text-2xl sm:text-4xl font-black tracking-tight">
              Safari &amp; Travel Activities
            </h1>

            <p className="w-fit max-w-2xl rounded-2xl sm:rounded-full bg-black px-4 py-3 text-sm sm:text-[18px] leading-snug text-white">
              Filter by category, price per person, duration, or free cancellation, and select any activity to view full details.
            </p>
          </div>

          <ActivitySearchBar
            value={searchQuery}
            onChange={setSearchQuery}
            activities={safeActivities}
            className="w-full max-w-xl"
          />
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-3 order-1 lg:order-2">
            <ActivityFilters
              categories={categories}
              selectedCategory={selectedCategory}
              onSelectCategory={setSelectedCategory}
              maxPrice={maxPrice}
              maxAvailablePrice={maxAvailablePrice}
              onMaxPriceChange={setMaxPrice}
              durationFilter={durationFilter}
              onDurationFilterChange={setDurationFilter}
              freeCancellationOnly={freeCancellationOnly}
              onToggleFreeCancellation={() => setFreeCancellationOnly((prev) => !prev)}
              onResetFilters={resetFilters}
              activeFilterCount={activeFilterCount}
            />
          </div>

          <div className="lg:col-span-9 order-2 lg:order-1">
            <div className="flex items-center justify-between mb-4 text-xs text-white">
              <span className="rounded-full bg-black px-3 py-1.5">
                Showing <strong className="text-white">{filteredActivities.length}</strong>{" "}
                {filteredActivities.length === 1 ? "activity" : "activities"}
              </span>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="inline-flex items-center gap-1.5 rounded-full bg-black px-3 py-1.5 text-[#00ff00] hover:underline font-semibold cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset filters
                </button>
              )}
            </div>

            {filteredActivities.length === 0 ? (
              <div className="bg-black rounded-[2rem] p-8 sm:p-10 text-center space-y-3">
                <p className="text-base font-bold text-white">
                  {safeActivities.length === 0
                    ? "No activities published yet"
                    : "No activities match your search or filters"}
                </p>
                <p className="text-sm text-white">
                  {safeActivities.length === 0
                    ? "Please check back soon as new safari and travel activities are added."
                    : "Try another destination or activity keyword, or adjust your price, duration, or cancellation filters."}
                </p>
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="mt-2 inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#00ff00] text-black text-xs font-extrabold uppercase tracking-wider cursor-pointer"
                  >
                    Reset all filters
                  </button>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
                {filteredActivities.map((activity) => (
                  <ActivityCard key={activity.slug} activity={activity} nowMs={nowMs} />
                ))}
              </div>
            )}
          </div>
        </div>

        <section
          aria-labelledby="activities-faq-heading"
          className="max-w-4xl mx-auto pt-4 sm:pt-8 space-y-6"
        >
          <div className="flex flex-col items-center text-center space-y-3">
            <h2
              id="activities-faq-heading"
              className="w-fit rounded-2xl sm:rounded-full bg-black px-5 py-2.5 text-2xl sm:text-3xl font-black tracking-tight text-white"
            >
              Frequently Asked Questions
            </h2>
            <p className="max-w-2xl rounded-2xl sm:rounded-full bg-black px-4 py-2.5 text-sm sm:text-[18px] text-white">
              Everything you need to know about Yala National Park safaris, coastal hotel pickups, Ella transfers, and tickets.
            </p>
          </div>

          <div className="space-y-3">
            {TOP_SEO_FAQS.map((faq, index) => {
              const isOpen = openFaqIndex === index;
              return (
                <div
                  key={faq.question}
                  className="bg-black rounded-[2rem] overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaqIndex(isOpen ? null : index)}
                    aria-expanded={isOpen}
                    className="w-full flex items-center justify-between gap-4 px-5 sm:px-6 py-4 sm:py-5 text-left cursor-pointer"
                  >
                    <h3 className="text-sm sm:text-base font-bold text-white leading-snug">
                      {faq.question}
                    </h3>
                    <span className="shrink-0 w-8 h-8 rounded-full bg-[#050505] flex items-center justify-center text-[#00ff00]">
                      <ChevronDown
                        className={`w-4 h-4 transition-transform duration-200 ${
                          isOpen ? "rotate-180" : ""
                        }`}
                      />
                    </span>
                  </button>
                  {isOpen && (
                    <div className="px-5 sm:px-6 pb-5 pt-0 text-xs sm:text-sm text-white/90 leading-relaxed">
                      {faq.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </main>
  );
}

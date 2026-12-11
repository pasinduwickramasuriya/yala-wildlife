"use client";

import { memo, useCallback, useEffect, useMemo, useState } from "react";
import {
  Check,
  X,
  Clock,
  Globe,
  Smartphone,
  MapPin,
  AlertCircle,
  ChevronDown,
  Compass,
  Flame,
  Timer,
} from "lucide-react";
import type { ActivityData } from "@/types/activity";
import { getCountdownParts } from "@/lib/activity-helpers";
import BookingActivityForm from "./BookingActivityForm";

type TabKey = "overview" | "itinerary" | "included" | "faqs";

interface FaqItem {
  question: string;
  answer: string;
}

interface ActivityDetailsProps {
  activity: ActivityData;
}

const TABS: { id: TabKey; label: string }[] = [
  { id: "overview", label: "Overview" },
  { id: "itinerary", label: "Itinerary" },
  { id: "included", label: "Included" },
  { id: "faqs", label: "FAQs" },
];

interface FaqSectionProps {
  faqs: FaqItem[];
  openFaqIndex: number | null;
  onToggleFaq: (idx: number) => void;
}

const FaqSection = memo(function FaqSection({
  faqs,
  openFaqIndex,
  onToggleFaq,
}: FaqSectionProps) {
  return (
    <section className="space-y-3.5" style={{ contentVisibility: "auto" }}>
      <h2 className="text-[20px] sm:text-[22px] font-bold tracking-[-0.015em] leading-[1.3] text-white">
        Frequently asked questions
      </h2>
      {faqs.length === 0 ? (
        <div className="bg-black rounded-2xl p-5 text-[14px] text-white/80">
          No FAQs added for this activity yet.
        </div>
      ) : (
        <div className="space-y-3">
          {faqs.map((faq, idx) => {
            const isOpen = openFaqIndex === idx;
            return (
              <div key={idx} className="bg-[#050505] rounded-2xl overflow-hidden">
                <button
                  type="button"
                  onClick={() => onToggleFaq(idx)}
                  className="w-full px-6 py-4 text-left flex items-center justify-between gap-4 text-[16px] font-bold text-white hover:text-[#00ff00] transition-colors cursor-pointer"
                >
                  <span>{faq.question}</span>
                  <ChevronDown
                    className={`w-4 h-4 shrink-0 transition-transform ${
                      isOpen ? "rotate-180 text-[#00ff00]" : ""
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="px-6 pb-5 text-[14px] text-white leading-[1.65] pt-1">
                    {faq.answer}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
});

export default function ActivityDetails({ activity }: ActivityDetailsProps) {
  const [activeTab, setActiveTab] = useState<TabKey>("overview");
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  const deal = activity.flashDeal?.enabled ? activity.flashDeal : undefined;
  const dealEndsAt = deal?.endsAt;
  const [dealCountdown, setDealCountdown] = useState(() => getCountdownParts(dealEndsAt));

  useEffect(() => {
    if (!dealEndsAt) return;

    let intervalId: ReturnType<typeof setInterval> | null = null;
    let timeoutId: ReturnType<typeof setTimeout> | null = null;

    const syncCountdown = () => {
      const next = getCountdownParts(dealEndsAt);
      setDealCountdown(next);
      if (!next.active && intervalId) {
        clearInterval(intervalId);
        intervalId = null;
      }
    };

    syncCountdown();

    const startInterval = () => {
      if (intervalId) return;
      intervalId = setInterval(() => {
        if (typeof document !== "undefined" && document.hidden) return;
        syncCountdown();
      }, 1000);
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        if (intervalId) {
          clearInterval(intervalId);
          intervalId = null;
        }
        if (timeoutId) {
          clearTimeout(timeoutId);
          timeoutId = null;
        }
      } else {
        syncCountdown();
        const msToNextSecond = 1000 - (Date.now() % 1000);
        timeoutId = setTimeout(() => {
          syncCountdown();
          startInterval();
        }, msToNextSecond);
      }
    };

    const msToNextSecond = 1000 - (Date.now() % 1000);
    timeoutId = setTimeout(() => {
      syncCountdown();
      startInterval();
    }, msToNextSecond);

    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      if (timeoutId) clearTimeout(timeoutId);
      if (intervalId) clearInterval(intervalId);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [dealEndsAt]);

  const handleToggleFaq = useCallback((idx: number) => {
    setOpenFaqIndex((prev) => (prev === idx ? null : idx));
  }, []);

  const hasActiveDeal = Boolean(deal && dealCountdown.active);
  const overviewParagraphs = useMemo(() => activity.overview ?? [], [activity.overview]);
  const highlights = useMemo(() => activity.highlights ?? [], [activity.highlights]);
  const notSuitableFor = useMemo(() => activity.notSuitableFor ?? [], [activity.notSuitableFor]);
  const knowBeforeYouGo = useMemo(() => activity.knowBeforeYouGo ?? [], [activity.knowBeforeYouGo]);
  const itinerarySteps = useMemo(() => activity.itinerary ?? [], [activity.itinerary]);
  const includedItems = useMemo(() => activity.included ?? [], [activity.included]);
  const notIncludedItems = useMemo(() => activity.notIncluded ?? [], [activity.notIncluded]);
  const faqs = useMemo(() => activity.faqs ?? [], [activity.faqs]);

  return (
    <div
      className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start text-white"
      style={{
        fontFamily:
          '"Google Sans", "Open Sans", Roboto, -apple-system, BlinkMacSystemFont, Arial, sans-serif',
      }}
    >
      {/* LEFT SIDE: Activity Details */}
      <div className="lg:col-span-8 bg-[#050505] rounded-[2rem] overflow-hidden">
        <div className="p-6 sm:p-8 space-y-4 bg-[#050505]">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[12px]">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-black text-white font-semibold">
                <Compass className="w-3.5 h-3.5 text-[#00ff00]" />
                {activity.category}
              </span>
              {activity.freeCancellation && (
                <span className="inline-flex items-center gap-1 px-3.5 py-1 rounded-full bg-black text-[#00ff00] font-semibold">
                  <Check className="w-3.5 h-3.5" />
                  Free cancellation
                </span>
              )}
              {hasActiveDeal && deal && (
                <span className="inline-flex items-center gap-1 px-3.5 py-1 rounded-full bg-[#00ff00] text-black font-bold">
                  <Flame className="w-3.5 h-3.5" />
                  {deal.badgeLabel} · Save {deal.discountPercent}%
                </span>
              )}
            </div>
          </div>

          <h1 className="text-[26px] sm:text-[32px] font-bold tracking-[-0.02em] leading-[1.2] text-white">
            {activity.title}
          </h1>

          {hasActiveDeal && deal && (
            <div className="bg-black rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2 text-[13px]">
                <Flame className="w-4 h-4 text-[#00ff00] shrink-0" />
                <span className="font-bold text-[#00ff00]">
                  Save {deal.discountPercent}%
                </span>
                <span className="text-white">
                  — {deal.badgeLabel} ({deal.spotsLeft} spots left)
                </span>
              </div>
              <div className="inline-flex items-center gap-1.5 text-[13px] font-bold text-white tabular-nums">
                <Timer className="w-4 h-4 text-[#00ff00] shrink-0" />
                <span>Offer ends in:</span>
                <span className="text-[#00ff00]">
                  {dealCountdown.hours}:{dealCountdown.minutes}:{dealCountdown.seconds}
                </span>
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-5 text-[14px] text-white pt-1">
            <span className="inline-flex items-center gap-1.5 font-medium">
              <MapPin className="w-4 h-4 text-[#00ff00]" />
              {activity.locationLabel}
            </span>
            <span className="inline-flex items-center gap-1.5 font-medium">
              <Clock className="w-4 h-4 text-[#00ff00]" />
              {activity.duration}
            </span>
          </div>

          {activity.imageUrl && (
            <div className="pt-2">
              <div className="w-full h-48 sm:h-64 md:h-80 lg:h-96 rounded-2xl overflow-hidden bg-black">
                <img
                  src={activity.imageUrl}
                  alt={activity.title}
                  className="w-full h-full object-cover"
                  loading="eager"
                  decoding="async"
                />
              </div>
            </div>
          )}

          <div className="flex items-center gap-2 pt-3 overflow-x-auto no-scrollbar" role="tablist">
            {TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={activeTab === tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-4 py-2 rounded-full text-[12px] font-bold uppercase tracking-wider transition-colors cursor-pointer shrink-0 ${
                  activeTab === tab.id
                    ? "bg-[#00ff00] text-black"
                    : "bg-black text-white hover:text-[#00ff00]"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="p-6 sm:p-8 bg-[#050505]">
          {activeTab === "overview" && (
            <div className="space-y-8">
              {overviewParagraphs.length > 0 && (
                <section className="space-y-3.5">
                  <h2 className="text-[20px] sm:text-[22px] font-bold tracking-[-0.015em] leading-[1.3] text-white">
                    About this experience
                  </h2>
                  <div className="space-y-3.5 text-[16px] leading-[1.65] text-white">
                    {overviewParagraphs.map((paragraph, idx) => (
                      <p key={idx} className="text-white">
                        {paragraph}
                      </p>
                    ))}
                  </div>
                </section>
              )}

              <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="bg-black rounded-2xl p-5 space-y-1.5">
                  <div className="flex items-center gap-2 text-[12px] font-bold uppercase tracking-wider text-[#00ff00]">
                    <Check className="w-4 h-4" />
                    {activity.freeCancellation ? "Free cancellation" : "Cancellation policy"}
                  </div>
                  <p className="text-[14px] text-white leading-[1.55]">
                    {activity.cancellationNote ||
                      (activity.freeCancellation
                        ? "Cancel up to 24 hours in advance for a full refund."
                        : "Check cancellation terms before confirming your booking.")}
                  </p>
                </div>

                <div className="bg-black rounded-2xl p-5 space-y-1.5">
                  <div className="flex items-center gap-2 text-[12px] font-bold uppercase tracking-wider text-[#00ff00]">
                    <Clock className="w-4 h-4" />
                    Duration {activity.duration}
                  </div>
                  <p className="text-[14px] text-white leading-[1.55]">
                    Check availability to see starting times.
                  </p>
                </div>

                <div className="bg-black rounded-2xl p-5 space-y-1.5">
                  <div className="flex items-center gap-2 text-[12px] font-bold uppercase tracking-wider text-[#00ff00]">
                    <Globe className="w-4 h-4" />
                    Live tour guide
                  </div>
                </div>

                {activity.ticketType && (
                  <div className="bg-black rounded-2xl p-5 space-y-1.5">
                    <div className="flex items-center gap-2 text-[12px] font-bold uppercase tracking-wider text-[#00ff00]">
                      <Smartphone className="w-4 h-4" />
                      Mobile ticket
                    </div>
                    <p className="text-[14px] text-white leading-[1.55]">{activity.ticketType}</p>
                  </div>
                )}
              </section>

              {(highlights.length > 0 ||
                notSuitableFor.length > 0 ||
                knowBeforeYouGo.length > 0) && (
                <section className="grid grid-cols-1 md:grid-cols-2 gap-6" style={{ contentVisibility: "auto" }}>
                  {highlights.length > 0 && (
                    <div className="bg-black rounded-2xl p-6 space-y-3.5">
                      <h3 className="text-[20px] font-bold tracking-[-0.015em] text-white">
                        Highlights
                      </h3>
                      <ul className="space-y-3 text-[16px] leading-[1.6] text-white">
                        {highlights.map((item, idx) => (
                          <li key={idx} className="flex items-start gap-2.5">
                            <span className="text-[#00ff00] font-bold mt-0.5" aria-hidden="true">
                              ✦
                            </span>
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {(notSuitableFor.length > 0 || knowBeforeYouGo.length > 0) && (
                    <div className="bg-black rounded-2xl p-6 space-y-4">
                      {notSuitableFor.length > 0 && (
                        <>
                          <h3 className="text-[20px] font-bold tracking-[-0.015em] text-white">
                            Not suitable for
                          </h3>
                          <ul className="space-y-1.5 text-[16px] leading-[1.6] text-white list-disc list-inside">
                            {notSuitableFor.map((item, idx) => (
                              <li key={idx}>{item}</li>
                            ))}
                          </ul>
                        </>
                      )}

                      {knowBeforeYouGo.length > 0 && (
                        <div className="pt-3 space-y-2.5">
                          <h4 className="text-[16px] font-bold text-white flex items-center gap-2">
                            <AlertCircle className="w-4 h-4 text-[#00ff00]" />
                            Know before you go
                          </h4>
                          <ul className="space-y-2 text-[14px] text-white leading-[1.6] list-disc list-inside">
                            {knowBeforeYouGo.map((note, idx) => (
                              <li key={idx}>{note}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  )}
                </section>
              )}

              {activity.pickupNote && (
                <section className="bg-black rounded-2xl p-6 space-y-3.5" style={{ contentVisibility: "auto" }}>
                  <h3 className="text-[20px] sm:text-[22px] font-bold tracking-[-0.015em] text-white">
                    Meeting &amp; pickup
                  </h3>
                  <p className="text-[16px] leading-[1.6] text-white">{activity.pickupNote}</p>
                </section>
              )}

              <FaqSection
                faqs={faqs}
                openFaqIndex={openFaqIndex}
                onToggleFaq={handleToggleFaq}
              />
            </div>
          )}

          {activeTab === "itinerary" && (
            <section className="space-y-4">
              <h2 className="text-[20px] sm:text-[22px] font-bold tracking-[-0.015em] leading-[1.3] text-white">
                Itinerary
              </h2>
              {itinerarySteps.length === 0 ? (
                <div className="bg-black rounded-2xl p-5 text-[14px] text-white/80">
                  No itinerary steps added for this activity yet.
                </div>
              ) : (
                <div className="space-y-3.5">
                  {itinerarySteps.map((item, idx) => (
                    <div key={idx} className="bg-black rounded-2xl p-5 space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-[16px] font-bold text-white">
                          {item.step ?? idx + 1}. {item.title}
                        </span>
                        <span className="text-[12px] font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-[#050505] text-[#00ff00]">
                          {item.duration}
                        </span>
                      </div>
                      {item.description && (
                        <p className="text-[16px] text-white leading-[1.6]">{item.description}</p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {activeTab === "included" && (
            <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-black rounded-2xl p-6 space-y-3.5">
                <h2 className="text-[20px] sm:text-[22px] font-bold tracking-[-0.015em] text-white">
                  Included
                </h2>
                {includedItems.length === 0 ? (
                  <p className="text-[14px] text-white/75">No inclusions specified.</p>
                ) : (
                  <ul className="space-y-3 text-[16px] leading-[1.6] text-white">
                    {includedItems.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2.5">
                        <Check className="w-5 h-5 text-[#00ff00] shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="bg-black rounded-2xl p-6 space-y-3.5">
                <h2 className="text-[20px] sm:text-[22px] font-bold tracking-[-0.015em] text-white">
                  Not included
                </h2>
                {notIncludedItems.length === 0 ? (
                  <p className="text-[14px] text-white/75">No exclusions specified.</p>
                ) : (
                  <ul className="space-y-3 text-[16px] leading-[1.6] text-white">
                    {notIncludedItems.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2.5">
                        <X className="w-5 h-5 text-[#00ff00] shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </section>
          )}

          {activeTab === "faqs" && (
            <FaqSection
              faqs={faqs}
              openFaqIndex={openFaqIndex}
              onToggleFaq={handleToggleFaq}
            />
          )}
        </div>
      </div>

      {/* RIGHT SIDE: Booking Form Component */}
      <div className="lg:col-span-4 lg:sticky lg:top-6" style={{ transform: "translateZ(0)" }}>
        <BookingActivityForm activity={activity} />
      </div>
    </div>
  );
}
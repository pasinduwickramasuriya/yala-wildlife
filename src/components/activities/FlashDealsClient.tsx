"use client";

import { memo, useCallback, useEffect, useMemo, useState } from "react";
import { ChevronDown } from "lucide-react";
import type { ActivityData } from "@/types/activity";
import FlashDealCard from "@/components/activities/FlashDealCard";

const MAIN_BG_IMAGE =
  "/uploads/1748935199061-20250603_1239_Leopard%20Emerges%20from%20Darkness_simple_compose_01jwt9yv7qect8krxy794bcr23.webp";

const FLASH_DEAL_FAQS = [
  {
    question: "How long do Safari & Transfer Flash Deals remain active?",
    answer:
      "Each flash deal runs until its listed expiration timestamp shown in the live countdown timer. Once the timer reaches zero or remaining promotional spots sell out, pricing returns to the standard per-person rate.",
  },
  {
    question: "Do flash deal safari packages include a 4x4 jeep and local guide?",
    answer:
      "Yes. Eligible flash deal safari tours include a private or shared 4x4 safari jeep, an experienced local tracker or guide, and hotel pickup/drop-off within the listed service area unless noted otherwise on the activity page.",
  },
  {
    question: "Are national park entrance fees included in discounted flash deal prices?",
    answer:
      "Flash deal rates apply to the safari jeep, transfer, or tour package rate. Department of Wildlife Conservation (DWC) national park entrance tickets (approximately $42 USD per foreign adult for Yala) are typically listed separately under Not Included.",
  },
  {
    question: "Can I book a flash deal now for a future travel date?",
    answer:
      "Yes, as long as you complete your booking while the flash deal is still active and select an available date on the activity's booking page.",
  },
  {
    question: "What happens if my travel plans change after booking a flash deal?",
    answer:
      "Cancellation and rescheduling rules follow the specific activity's policy—most tours offer free cancellation up to 24 hours before pickup, as shown on each activity card and detail page.",
  },
];

const FAQ_SCHEMA_STRING = JSON.stringify({
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: FLASH_DEAL_FAQS.map((faq) => ({
    "@type": "Question",
    name: faq.question,
    acceptedAnswer: {
      "@type": "Answer",
      text: faq.answer,
    },
  })),
});

interface IndexedFlashActivity {
  activity: ActivityData;
  endMs: number;
}

function formatCountdown(totalSeconds: number) {
  const safe = Math.max(0, totalSeconds);
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;

  return {
    hours: String(hours).padStart(2, "0"),
    minutes: String(minutes).padStart(2, "0"),
    seconds: String(seconds).padStart(2, "0"),
  };
}

interface FlashDealsHeaderClockProps {
  earliestEndMs: number | null;
  onExpire: () => void;
}

// Isolated 1-second timer so the full page and cards do not re-render every second
const FlashDealsHeaderClock = memo(function FlashDealsHeaderClock({
  earliestEndMs,
  onExpire,
}: FlashDealsHeaderClockProps) {
  const [secondsLeft, setSecondsLeft] = useState<number>(() =>
    earliestEndMs ? Math.max(0, Math.floor((earliestEndMs - Date.now()) / 1000)) : 0
  );

  useEffect(() => {
    if (!earliestEndMs) {
      setSecondsLeft(0);
      return;
    }

    let intervalId: ReturnType<typeof setInterval> | null = null;
    let timeoutId: ReturnType<typeof setTimeout> | null = null;

    const syncClock = () => {
      const remaining = Math.max(0, Math.floor((earliestEndMs - Date.now()) / 1000));
      setSecondsLeft(remaining);
      if (remaining === 0) {
        if (intervalId) {
          clearInterval(intervalId);
          intervalId = null;
        }
        onExpire();
      }
    };

    syncClock();

    const startInterval = () => {
      if (intervalId) return;
      intervalId = setInterval(() => {
        if (typeof document !== "undefined" && document.hidden) return;
        syncClock();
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
        syncClock();
        const msToNextSecond = 1000 - (Date.now() % 1000);
        timeoutId = setTimeout(() => {
          syncClock();
          startInterval();
        }, msToNextSecond);
      }
    };

    const msToNextSecond = 1000 - (Date.now() % 1000);
    timeoutId = setTimeout(() => {
      syncClock();
      startInterval();
    }, msToNextSecond);

    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      if (timeoutId) clearTimeout(timeoutId);
      if (intervalId) clearInterval(intervalId);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [earliestEndMs, onExpire]);

  const countdown = useMemo(() => formatCountdown(secondsLeft), [secondsLeft]);

  return (
    <div className="bg-transparent rounded-[2rem] sm:rounded-full p-4 sm:p-5 space-y-3 shrink-0 w-full max-w-xs sm:max-w-none sm:w-fit flex flex-col items-center">
      <div className="w-fit flex items-center justify-center gap-2 rounded-full bg-black px-3.5 py-1.5 text-[14px] sm:text-[18px] font-semibold tracking-wider text-[#fff]">
        Next Deal Ends In
      </div>

      <div className="flex items-center justify-center gap-2 sm:gap-2.5">
        <div className="bg-black rounded-2xl sm:rounded-full px-3 sm:px-3.5 py-2 text-center min-w-[54px] sm:min-w-[60px]">
          <span className="text-[20px] sm:text-[22px] font-bold text-white block leading-tight tabular-nums">
            {countdown.hours}
          </span>
          <span className="text-[10px] sm:text-[11px] uppercase tracking-wider text-white">
            Hrs
          </span>
        </div>

        <span className="w-5 sm:w-6 h-8 rounded-full bg-black flex items-center justify-center text-[18px] sm:text-[20px] font-bold text-[#00ff00]">
          :
        </span>

        <div className="bg-black rounded-2xl sm:rounded-full px-3 sm:px-3.5 py-2 text-center min-w-[54px] sm:min-w-[60px]">
          <span className="text-[20px] sm:text-[22px] font-bold text-white block leading-tight tabular-nums">
            {countdown.minutes}
          </span>
          <span className="text-[10px] sm:text-[11px] uppercase tracking-wider text-white">
            Min
          </span>
        </div>

        <span className="w-5 sm:w-6 h-8 rounded-full bg-black flex items-center justify-center text-[18px] sm:text-[20px] font-bold text-[#00ff00]">
          :
        </span>

        <div className="bg-black rounded-2xl sm:rounded-full px-3 sm:px-3.5 py-2 text-center min-w-[54px] sm:min-w-[60px]">
          <span className="text-[20px] sm:text-[22px] font-bold text-[#00ff00] block leading-tight tabular-nums">
            {countdown.seconds}
          </span>
          <span className="text-[10px] sm:text-[11px] uppercase tracking-wider text-white">
            Sec
          </span>
        </div>
      </div>
    </div>
  );
});

interface FlashDealsClientProps {
  initialActivities: ActivityData[];
}

export default function FlashDealsClient({ initialActivities }: FlashDealsClientProps) {
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);
  const [filterEpoch, setFilterEpoch] = useState<number>(() => Date.now());

  const indexedDeals = useMemo<IndexedFlashActivity[]>(() => {
    const safe = Array.isArray(initialActivities) ? initialActivities : [];
    const results: IndexedFlashActivity[] = [];
    for (let i = 0; i < safe.length; i += 1) {
      const item = safe[i];
      if (!item.flashDeal?.enabled) continue;
      const endMs = new Date(item.flashDeal.endsAt).getTime();
      if (!Number.isNaN(endMs)) {
        results.push({ activity: item, endMs });
      }
    }
    return results;
  }, [initialActivities]);

  const flashActivities = useMemo(() => {
    return indexedDeals
      .filter((entry) => entry.endMs > filterEpoch)
      .map((entry) => entry.activity);
  }, [indexedDeals, filterEpoch]);

  const earliestEndMs = useMemo(() => {
    let earliest = Infinity;
    for (let i = 0; i < indexedDeals.length; i += 1) {
      const t = indexedDeals[i].endMs;
      if (t > filterEpoch && t < earliest) {
        earliest = t;
      }
    }
    return Number.isFinite(earliest) ? earliest : null;
  }, [indexedDeals, filterEpoch]);

  const handleDealExpired = useCallback(() => {
    setFilterEpoch(Date.now());
  }, []);

  return (
    <main
      className="relative min-h-screen bg-[#050505] text-white pt-24 pb-12 sm:pt-28 sm:pb-16 lg:pt-32 lg:pb-16 px-4 sm:px-6 overflow-x-clip"
      style={{
        fontFamily:
          '"Google Sans", "Open Sans", Roboto, -apple-system, BlinkMacSystemFont, Arial, sans-serif',
      }}
    >
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: FAQ_SCHEMA_STRING }}
      />

      <div
        className="fixed inset-0 z-0 pointer-events-none bg-black"
        style={{ transform: "translateZ(0)" }}
        aria-hidden="true"
      >
        <img
          src={MAIN_BG_IMAGE}
          alt=""
          className="w-full h-full object-cover object-center opacity-75"
          loading="eager"
          decoding="async"
        />
      </div>

      <div className="relative z-10 max-w-6xl mx-auto space-y-10 sm:space-y-14">
        <header className="flex flex-col items-start text-left lg:flex-row lg:items-center lg:justify-between gap-6 sm:gap-8">
          <div className="space-y-3 sm:space-y-4 max-w-2xl flex flex-col items-start text-left">
            <h1 className="w-fit max-w-full rounded-2xl sm:rounded-full bg-black px-5 py-2.5 text-[24px] sm:text-[34px] lg:text-[38px] font-bold tracking-[-0.02em] leading-[1.2] text-white">
              Safari &amp; Transfer Flash Deals
            </h1>

            <p className="w-fit max-w-2xl rounded-2xl sm:rounded-full bg-black px-5 py-3 text-[14px] sm:text-[16px] text-white leading-[1.6]">
              Lock in discounted per-person rates on safaris, coastal pickups, and scenic transfers before each deal expires.
            </p>
          </div>

          <FlashDealsHeaderClock
            earliestEndMs={earliestEndMs}
            onExpire={handleDealExpired}
          />
        </header>

        {flashActivities.length === 0 ? (
          <div className="bg-black rounded-[2rem] p-8 sm:p-10 text-center space-y-2">
            <p className="inline-block rounded-2xl sm:rounded-full bg-black px-4 py-1 text-[16px] sm:text-[18px] font-bold text-white">
              No active flash deals right now
            </p>
            <p className="text-[13px] sm:text-[14px] text-white/90">
              Check back soon for new limited-time safari and transfer offers.
            </p>
          </div>
        ) : (
          <section
            aria-label="Flash deal activities"
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5 justify-items-center"
          >
            {flashActivities.map((activity) => (
              <FlashDealCard key={activity.slug} activity={activity} />
            ))}
          </section>
        )}

        <section
          aria-labelledby="flash-deals-faq-heading"
          className="max-w-4xl mx-auto pt-4 sm:pt-8 space-y-6"
          style={{ contentVisibility: "auto" }}
        >
          <div className="flex flex-col items-center text-center space-y-3">
            <h2
              id="flash-deals-faq-heading"
              className="w-fit max-w-full rounded-2xl sm:rounded-full bg-black px-5 py-2.5 text-xl sm:text-3xl font-bold tracking-tight text-white"
            >
              Frequently Asked Questions
            </h2>
            <p className="max-w-2xl rounded-2xl sm:rounded-full bg-black px-4 py-2.5 text-sm sm:text-[18px] text-white">
              Quick answers about flash deal timers, 4x4 safari jeeps, park tickets, and booking flexibility.
            </p>
          </div>

          <div className="space-y-3">
            {FLASH_DEAL_FAQS.map((faq, index) => {
              const isOpen = openFaqIndex === index;
              return (
                <div
                  key={faq.question}
                  className="bg-black rounded-[1.75rem] sm:rounded-[2rem] overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaqIndex(isOpen ? null : index)}
                    aria-expanded={isOpen}
                    className="w-full flex items-center justify-between gap-4 px-5 sm:px-6 py-4 sm:py-5 text-left cursor-pointer"
                  >
                    <h3 className="rounded-xl bg-black text-sm sm:text-base font-bold text-white leading-snug">
                      {faq.question}
                    </h3>
                    <span className="shrink-0 w-8 h-8 rounded-full bg-black flex items-center justify-center text-[#00ff00]">
                      <ChevronDown
                        className={`w-4 h-4 transition-transform duration-200 ${isOpen ? "rotate-180" : ""
                          }`}
                      />
                    </span>
                  </button>
                  {isOpen && (
                    <div className="px-5 sm:px-6 pb-5 pt-0 text-xs sm:text-sm text-white/90 leading-relaxed bg-black">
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
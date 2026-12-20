"use client";

import { memo, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
    Clock,
    MapPin,
    ArrowUpRight,
    Timer,
    Flame,
    ArrowRight,
} from "lucide-react";
import type { ActivityData } from "@/types/activity";
import { formatDealRemaining } from "@/lib/activity-helpers";

interface HomeFlashDealsSectionProps {
    activities?: ActivityData[];
    title?: string;
    subtitle?: string;
    className?: string;
}

let cachedHomeActivities: ActivityData[] | null = null;
let inFlightHomeFetch: Promise<ActivityData[]> | null = null;

function getActivityDescription(activity: ActivityData): string | null {
    const overview = activity.overview;
    if (Array.isArray(overview)) {
        for (const line of overview) {
            if (typeof line === "string" && line.trim()) return line.trim();
        }
    }
    const highlights = activity.highlights;
    if (Array.isArray(highlights)) {
        for (const line of highlights) {
            if (typeof line === "string" && line.trim()) return line.trim();
        }
    }
    return null;
}

const FlashDealRow = memo(function FlashDealRow({
    activity,
    nowMs,
}: {
    activity: ActivityData;
    nowMs: number;
}) {
    const deal = activity.flashDeal;
    if (!deal || deal.enabled === false) return null;

    const currency = activity.currency ?? "$";
    const description = getActivityDescription(activity);
    const countdownText = deal.endsAt
        ? formatDealRemaining(deal.endsAt, nowMs)
        : null;

    return (
        <Link
            href={`/activities/${activity.slug}`}
            prefetch={false}
            className="group w-full bg-[#090b09] hover:bg-[#0e120e] rounded-2xl p-3 sm:px-5 sm:py-4 flex flex-row items-stretch sm:items-center justify-between gap-3 sm:gap-4 transition-colors"
        >
            {activity.imageUrl && (
                <div className="relative w-20 h-20 sm:w-24 sm:h-20 rounded-xl bg-[#111511] overflow-hidden shrink-0">
                    <img
                        src={activity.imageUrl}
                        alt={activity.title}
                        loading="lazy"
                        decoding="async"
                        className="w-full h-full object-cover"
                    />
                </div>
            )}

            <div className="min-w-0 flex-1 flex flex-col justify-between gap-1.5">
                <div className="flex items-start gap-2 min-w-0">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-full bg-[#00ff00] text-black text-[12px] font-medium leading-[16px] tracking-[0.01em] shrink-0 mt-0.5">
                        <Flame className="w-3 h-3 fill-black" aria-hidden="true" />
                        -{deal.discountPercent}%
                    </span>

                    <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-3 min-w-0">
                            <h3 className="text-[16px] font-medium leading-[22px] sm:leading-[24px] tracking-[0.00625em] text-white group-hover:text-[#00ff00] transition-colors whitespace-normal break-words">
                                {activity.title}
                            </h3>

                            <div className="hidden sm:flex items-center gap-3 text-[12px] text-white/70 shrink-0">
                                <span className="inline-flex items-center gap-1 truncate max-w-[180px]">
                                    <MapPin className="w-3.5 h-3.5 text-[#00ff00] shrink-0" aria-hidden="true" />
                                    <span className="truncate">{activity.locationLabel}</span>
                                </span>
                                <span className="inline-flex items-center gap-1 shrink-0 tabular-nums">
                                    <Clock className="w-3.5 h-3.5 text-[#00ff00] shrink-0" aria-hidden="true" />
                                    {activity.duration}
                                </span>
                            </div>
                        </div>

                        {description && (
                            <p className="text-[14px] leading-[20px] text-white line-clamp-2">
                                {description}
                            </p>
                        )}
                    </div>
                </div>

                {/* Mobile bottom strip */}
                <div className="flex sm:hidden items-center justify-between gap-2 text-[12px] text-white/70 pt-0.5 min-w-0">
                    <span className="inline-flex items-center gap-1 min-w-0 truncate">
                        <MapPin className="w-3.5 h-3.5 text-[#00ff00] shrink-0" aria-hidden="true" />
                        <span className="truncate">{activity.locationLabel}</span>
                    </span>
                    <div className="flex items-center gap-2 shrink-0 tabular-nums">
                        <span className="inline-flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5 text-[#00ff00] shrink-0" aria-hidden="true" />
                            {activity.duration}
                        </span>
                        {countdownText && (
                            <strong className="text-[#00ff00] font-bold tabular-nums">
                                {countdownText}
                            </strong>
                        )}
                    </div>
                </div>

                {/* Mobile price & button */}
                <div className="flex sm:hidden items-center justify-between gap-2 pt-1">
                    <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
                        <span className="inline-block bg-black text-[#00ff00] text-[12px] font-medium px-2 py-0.5 rounded-md shrink-0">
                            Flash Deals
                        </span>
                        {typeof deal.flashPricePerPerson === "number" && (
                            <span className="text-[16px] font-medium text-white tabular-nums">
                                {currency}{deal.flashPricePerPerson}
                            </span>
                        )}
                        {typeof activity.pricePerPerson === "number" && (
                            <span className="text-[12px] line-through text-white/55 tabular-nums">
                                {currency}{activity.pricePerPerson}
                            </span>
                        )}
                    </div>

                    <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#00ff00] group-hover:bg-[#1aff1a] text-black text-[14px] font-medium shrink-0 transition-colors">
                        <span>Deal</span>
                        <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </span>
                </div>
            </div>

            {/* Desktop right cluster */}
            <div className="hidden sm:flex items-center justify-end gap-3 lg:gap-4 shrink-0">
                <span className="inline-block bg-black text-[#00ff00] text-[18px] font-medium leading-[16px] px-2.5 py-1 rounded-md shrink-0">
                    Flash Deal
                </span>

                {countdownText && (
                    <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#141814] text-[12px] text-white">
                        <Timer className="w-3.5 h-3.5 text-[#00ff00] shrink-0" aria-hidden="true" />
                        <strong className="text-[#00ff00] font-bold tabular-nums">
                            {countdownText}
                        </strong>
                        {typeof deal.spotsLeft === "number" && (
                            <span className="text-white/70">· {deal.spotsLeft} left</span>
                        )}
                    </div>
                )}

                <div className="flex items-center gap-2.5 shrink-0">
                    {typeof deal.flashPricePerPerson === "number" && (
                        <div className="flex items-baseline gap-1.5">
                            <span className="text-[16px] font-medium text-white tabular-nums">
                                {currency}{deal.flashPricePerPerson}
                            </span>
                            {typeof activity.pricePerPerson === "number" && (
                                <span className="text-[12px] line-through text-white/55 tabular-nums">
                                    {currency}{activity.pricePerPerson}
                                </span>
                            )}
                        </div>
                    )}

                    <span className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-[#00ff00] group-hover:bg-[#1aff1a] text-black text-[14px] font-medium shrink-0 transition-colors">
                        <span>Deal</span>
                        <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </span>
                </div>
            </div>
        </Link>
    );
});

function HomeFlashDealsSection({
    activities,
    title = "Flash Deals",
    className = "",
}: HomeFlashDealsSectionProps) {
    const [fetchedActivities, setFetchedActivities] = useState<ActivityData[]>(
        () => cachedHomeActivities ?? []
    );

    useEffect(() => {
        if (activities !== undefined || cachedHomeActivities) return;

        let active = true;
        inFlightHomeFetch ??= fetch("/api/activities")
            .then((r) => (r.ok ? r.json() : []))
            .then((data) => (cachedHomeActivities = Array.isArray(data) ? data : []))
            .catch(() => [])
            .finally(() => {
                inFlightHomeFetch = null;
            });

        inFlightHomeFetch.then((list) => {
            if (active) setFetchedActivities(list);
        });

        return () => {
            active = false;
        };
    }, [activities]);

    const source = activities ?? fetchedActivities;

    const flashActivities = useMemo(
        () => source.filter((item) => item.flashDeal?.enabled && item.flashDeal?.endsAt),
        [source]
    );

    // Tick once every 5s (instead of 1s) and pause automatically when tab is hidden
    const [nowMs, setNowMs] = useState(() => Date.now());

    useEffect(() => {
        if (flashActivities.length === 0) return;

        const sync = () => {
            if (!document.hidden) setNowMs(Date.now());
        };

        sync();
        const id = window.setInterval(sync, 5000);
        document.addEventListener("visibilitychange", sync);

        return () => {
            window.clearInterval(id);
            document.removeEventListener("visibilitychange", sync);
        };
    }, [flashActivities.length]);

    if (flashActivities.length === 0) return null;

    return (
        <section
            aria-labelledby="home-flash-deals-heading"
            className={`w-full max-w-6xl mx-auto px-4 sm:px-6 py-4 sm:py-6 ${className}`}
        >
            <div className="mb-3 sm:mb-4 flex items-center justify-center gap-3">
                <h2
                    id="home-flash-deals-heading"
                    className="inline-block bg-black rounded-full px-5 py-2 text-[20px] font-black leading-[28px] tracking-[-0.005em] text-white"
                >
                    {title}
                </h2>

                <Link
                    href="/activities"
                    aria-label="Explore all activities"
                    className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-[#00ff00] text-black hover:bg-[#fff] hover:text-black transition-colors duration-200"
                >
                    <ArrowRight className="w-5 h-5" />
                </Link>
            </div>

            <div className="space-y-2.5">
                {flashActivities.map((activity) => (
                    <FlashDealRow
                        key={activity.slug}
                        activity={activity}
                        nowMs={nowMs}
                    />
                ))}
            </div>
        </section>
    );
}

export default memo(HomeFlashDealsSection);
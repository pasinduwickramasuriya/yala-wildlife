"use client";

import { memo, useEffect, useMemo, useRef, useState } from "react";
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

interface FlashDealRowProps {
    activity: ActivityData;
    nowMs: number | null;
}

const FONT_STACK =
    '"Google Sans", "Open Sans", Roboto, -apple-system, BlinkMacSystemFont, Arial, sans-serif';

const ROW_STYLE = {
    contentVisibility: "auto",
    containIntrinsicSize: "auto 104px",
    contain: "layout style paint",
    fontFamily: FONT_STACK,
} as const;

const IMAGE_STYLE = {
    transform: "translateZ(0)",
} as const;

const SECTION_STYLE = {
    contain: "layout style",
    fontFamily: FONT_STACK,
} as const;

// Module-level cache & deduplication so home page remounts never re-fetch
let cachedHomeActivities: ActivityData[] | null = null;
let inFlightHomeFetch: Promise<ActivityData[]> | null = null;

function getActivityDescription(activity: ActivityData): string | null {
    const overview = activity.overview;
    if (Array.isArray(overview)) {
        for (let i = 0; i < overview.length; i += 1) {
            const line = overview[i];
            if (typeof line === "string" && line.trim().length > 0) {
                return line.trim();
            }
        }
    }
    const highlights = activity.highlights;
    if (Array.isArray(highlights)) {
        for (let i = 0; i < highlights.length; i += 1) {
            const line = highlights[i];
            if (typeof line === "string" && line.trim().length > 0) {
                return line.trim();
            }
        }
    }
    return null;
}

function areFlashDealRowPropsEqual(
    prev: FlashDealRowProps,
    next: FlashDealRowProps
): boolean {
    if (prev.activity !== next.activity) return false;

    const deal = next.activity.flashDeal;
    if (!deal?.endsAt) return true;

    const prevRemaining =
        prev.nowMs !== null ? formatDealRemaining(deal.endsAt, prev.nowMs) : null;
    const nextRemaining =
        next.nowMs !== null ? formatDealRemaining(deal.endsAt, next.nowMs) : null;

    return prevRemaining === nextRemaining;
}

const FlashDealRow = memo(function FlashDealRow({
    activity,
    nowMs,
}: FlashDealRowProps) {
    const currency = activity.currency ?? "$";
    const deal = activity.flashDeal;

    const description = useMemo(
        () => getActivityDescription(activity),
        [activity]
    );

    const countdownText = useMemo(
        () =>
            deal?.endsAt && nowMs !== null
                ? formatDealRemaining(deal.endsAt, nowMs)
                : null,
        [deal?.endsAt, nowMs]
    );

    const formattedFlashPrice = useMemo(
        () =>
            deal && typeof deal.flashPricePerPerson === "number"
                ? `${currency}${deal.flashPricePerPerson}`
                : null,
        [currency, deal]
    );

    const formattedOriginalPrice = useMemo(
        () =>
            typeof activity.pricePerPerson === "number"
                ? `${currency}${activity.pricePerPerson}`
                : null,
        [currency, activity.pricePerPerson]
    );

    if (!deal || deal.enabled === false) return null;

    return (
        <Link
            href={`/activities/${activity.slug}`}
            prefetch={false}
            className="group w-full bg-[#090b09] hover:bg-[#0e120e] rounded-2xl p-3 sm:px-5 sm:py-4 flex flex-row items-stretch sm:items-center justify-between gap-3 sm:gap-4 transition-colors"
            style={ROW_STYLE}
        >
            {/* Small left thumbnail */}
            {activity.imageUrl && (
                <div className="relative w-20 h-20 sm:w-24 sm:h-20 rounded-xl bg-[#111511] overflow-hidden shrink-0">
                    <img
                        src={activity.imageUrl}
                        alt={activity.title}
                        loading="lazy"
                        decoding="async"
                        fetchPriority="low"
                        className="w-full h-full object-cover"
                        style={IMAGE_STYLE}
                    />
                </div>
            )}

            {/* Middle: Discount badge + Full Title + Description + Location/Duration */}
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

                            <div className="hidden sm:flex items-center gap-3 text-[12px] font-normal leading-[16px] tracking-[0.01em] text-white/70 shrink-0">
                                <span className="inline-flex items-center gap-1 truncate max-w-[180px]">
                                    <MapPin
                                        className="w-3.5 h-3.5 text-[#00ff00] shrink-0"
                                        aria-hidden="true"
                                    />
                                    <span className="truncate">{activity.locationLabel}</span>
                                </span>
                                <span className="inline-flex items-center gap-1 shrink-0 tabular-nums">
                                    <Clock
                                        className="w-3.5 h-3.5 text-[#00ff00] shrink-0"
                                        aria-hidden="true"
                                    />
                                    {activity.duration}
                                </span>
                            </div>
                        </div>

                        {description && (
                            <p className="text-[14px] font-normal leading-[20px] tracking-[0.014em] text-white line-clamp-2">
                                {description}
                            </p>
                        )}
                    </div>
                </div>

                {/* Mobile bottom strip: location, duration & inline countdown */}
                <div className="flex sm:hidden items-center justify-between gap-2 text-[12px] leading-[16px] text-white/70 pt-0.5 min-w-0">
                    <span className="inline-flex items-center gap-1 min-w-0 truncate">
                        <MapPin
                            className="w-3.5 h-3.5 text-[#00ff00] shrink-0"
                            aria-hidden="true"
                        />
                        <span className="truncate">{activity.locationLabel}</span>
                    </span>
                    <div className="flex items-center gap-2 shrink-0 tabular-nums">
                        <span className="inline-flex items-center gap-1">
                            <Clock
                                className="w-3.5 h-3.5 text-[#00ff00] shrink-0"
                                aria-hidden="true"
                            />
                            {activity.duration}
                        </span>
                        {countdownText && (
                            <strong className="text-[#00ff00] font-bold tabular-nums">
                                {countdownText}
                            </strong>
                        )}
                    </div>
                </div>

                {/* Mobile price & non-crashing Deal button */}
                <div className="flex sm:hidden items-center justify-between gap-2 pt-1">
                    <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
                        <span className="inline-block bg-black text-[#00ff00] text-[12px] font-medium leading-[16px] px-2 py-0.5 rounded-md shrink-0">
                            Flash Deals
                        </span>
                        {formattedFlashPrice !== null && (
                            <span className="text-[16px] font-medium leading-[22px] text-white tabular-nums">
                                {formattedFlashPrice}
                            </span>
                        )}
                        {formattedOriginalPrice && (
                            <span className="text-[12px] line-through text-white/55 tabular-nums">
                                {formattedOriginalPrice}
                            </span>
                        )}
                    </div>

                    <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#00ff00] group-hover:bg-[#1aff1a] text-black text-[14px] font-medium leading-[20px] shrink-0 transition-colors">
                        <span>Deal</span>
                        <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </span>
                </div>
            </div>

            {/* Desktop right cluster: Flash Deal badge + Countdown + Price + Pill CTA */}
            <div className="hidden sm:flex items-center justify-end gap-3 lg:gap-4 shrink-0">
                <span className="inline-block bg-black text-[#00ff00] text-[18px] font-medium leading-[16px] tracking-[0.01em] px-2.5 py-1 rounded-md shrink-0">
                    Flash Deal
                </span>

                {countdownText && (
                    <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#141814] text-[12px] font-normal leading-[16px] tracking-[0.01em] text-white">
                        <Timer
                            className="w-3.5 h-3.5 text-[#00ff00] shrink-0"
                            aria-hidden="true"
                        />
                        <strong className="text-[#00ff00] font-bold tabular-nums">
                            {countdownText}
                        </strong>
                        {typeof deal.spotsLeft === "number" && (
                            <span className="text-white/70">· {deal.spotsLeft} left</span>
                        )}
                    </div>
                )}

                <div className="flex items-center gap-2.5 shrink-0">
                    {formattedFlashPrice !== null && (
                        <div className="flex items-baseline gap-1.5">
                            <span className="text-[16px] font-medium leading-[24px] tracking-[0.00625em] text-white tabular-nums">
                                {formattedFlashPrice}
                            </span>
                            {formattedOriginalPrice && (
                                <span className="text-[12px] font-normal leading-[16px] line-through text-white/55 tabular-nums">
                                    {formattedOriginalPrice}
                                </span>
                            )}
                        </div>
                    )}

                    <span className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-[#00ff00] group-hover:bg-[#1aff1a] text-black text-[14px] font-medium leading-[20px] tracking-[0.01em] shrink-0 transition-colors">
                        <span>Deal</span>
                        <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </span>
                </div>
            </div>
        </Link>
    );
}, areFlashDealRowPropsEqual);

function HomeFlashDealsSection({
    activities,
    title = "Flash Deals",
    className = "",
}: HomeFlashDealsSectionProps) {
    const sectionRef = useRef<HTMLElement | null>(null);
    const [isNearViewport, setIsNearViewport] = useState<boolean>(
        () => activities !== undefined || cachedHomeActivities !== null
    );
    const [fetchedActivities, setFetchedActivities] = useState<ActivityData[]>(
        () => cachedHomeActivities ?? []
    );

    // Defer network fetch until section is near viewport on low-end/mobile devices
    useEffect(() => {
        if (activities !== undefined || cachedHomeActivities !== null) {
            setIsNearViewport(true);
            return;
        }
        const el = sectionRef.current;
        if (!el || typeof IntersectionObserver === "undefined") {
            setIsNearViewport(true);
            return;
        }

        const observer = new IntersectionObserver(
            (entries) => {
                if (entries[0]?.isIntersecting) {
                    setIsNearViewport(true);
                    observer.disconnect();
                }
            },
            { rootMargin: "250px 0px" }
        );

        observer.observe(el);
        return () => observer.disconnect();
    }, [activities]);

    useEffect(() => {
        if (activities !== undefined || !isNearViewport) return;
        if (cachedHomeActivities) {
            setFetchedActivities(cachedHomeActivities);
            return;
        }

        let cancelled = false;
        const controller =
            typeof AbortController !== "undefined" ? new AbortController() : null;

        if (!inFlightHomeFetch) {
            inFlightHomeFetch = fetch(
                "/api/activities",
                controller ? { signal: controller.signal } : undefined
            )
                .then((res) => (res.ok ? res.json() : []))
                .then((data) => {
                    const list = Array.isArray(data) ? data : [];
                    cachedHomeActivities = list;
                    return list;
                })
                .catch(() => [])
                .finally(() => {
                    inFlightHomeFetch = null;
                });
        }

        inFlightHomeFetch.then((list) => {
            if (!cancelled) setFetchedActivities(list);
        });

        return () => {
            cancelled = true;
            controller?.abort();
        };
    }, [activities, isNearViewport]);

    const sourceActivities = activities !== undefined ? activities : fetchedActivities;

    const flashActivities = useMemo(() => {
        if (!Array.isArray(sourceActivities)) return [];
        const active: ActivityData[] = [];
        for (let i = 0; i < sourceActivities.length; i += 1) {
            const item = sourceActivities[i];
            if (item.flashDeal?.enabled && item.flashDeal?.endsAt) {
                active.push(item);
            }
        }
        return active;
    }, [sourceActivities]);

    const hasTimedDeals = flashActivities.length > 0;
    const [nowMs, setNowMs] = useState<number | null>(null);

    // Pause timer when tab is hidden or section is far off-screen to prevent CPU wakeups & heat
    useEffect(() => {
        if (!hasTimedDeals) return;

        let intervalId: ReturnType<typeof setInterval> | null = null;
        let timeoutId: ReturnType<typeof setTimeout> | null = null;
        let isVisibleInViewport = true;

        const clearTimers = () => {
            if (timeoutId) {
                clearTimeout(timeoutId);
                timeoutId = null;
            }
            if (intervalId) {
                clearInterval(intervalId);
                intervalId = null;
            }
        };

        const canTick = () => {
            const docHidden = typeof document !== "undefined" && document.hidden;
            return !docHidden && isVisibleInViewport;
        };

        const tick = () => {
            if (canTick()) {
                setNowMs(Date.now());
            }
        };

        const startInterval = () => {
            if (intervalId || !canTick()) return;
            intervalId = setInterval(() => {
                if (!canTick()) return;
                setNowMs(Date.now());
            }, 1000);
        };

        const scheduleAlignedTick = () => {
            clearTimers();
            if (!canTick()) return;
            setNowMs(Date.now());
            const msToNextSecond = 1000 - (Date.now() % 1000);
            timeoutId = setTimeout(() => {
                tick();
                startInterval();
            }, msToNextSecond);
        };

        const handleVisibilityChange = () => {
            if (typeof document !== "undefined" && document.hidden) {
                clearTimers();
            } else {
                scheduleAlignedTick();
            }
        };

        let io: IntersectionObserver | null = null;
        if (sectionRef.current && typeof IntersectionObserver !== "undefined") {
            io = new IntersectionObserver(
                (entries) => {
                    const intersecting = Boolean(entries[0]?.isIntersecting);
                    if (intersecting === isVisibleInViewport) return;
                    isVisibleInViewport = intersecting;
                    if (intersecting) {
                        scheduleAlignedTick();
                    } else {
                        clearTimers();
                    }
                },
                { rootMargin: "120px 0px" }
            );
            io.observe(sectionRef.current);
        }

        scheduleAlignedTick();
        document.addEventListener("visibilitychange", handleVisibilityChange);

        return () => {
            clearTimers();
            io?.disconnect();
            document.removeEventListener("visibilitychange", handleVisibilityChange);
        };
    }, [hasTimedDeals]);

    if (flashActivities.length === 0 && !isNearViewport) {
        return (
            <section
                ref={sectionRef}
                aria-labelledby="home-flash-deals-heading"
                className={`w-full max-w-6xl mx-auto px-4 sm:px-6 py-4 sm:py-6 ${className}`}
                style={SECTION_STYLE}
            />
        );
    }

    if (flashActivities.length === 0) return null;

    return (
        <section
            ref={sectionRef}
            aria-labelledby="home-flash-deals-heading"
            className={`w-full max-w-6xl mx-auto px-4 sm:px-6 py-4 sm:py-6 ${className}`}
            style={SECTION_STYLE}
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
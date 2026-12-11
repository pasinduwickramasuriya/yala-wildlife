"use client";

import { memo, useMemo } from "react";
import Link from "next/link";
import { Clock, MapPin, Check, ArrowUpRight, Timer, Flame } from "lucide-react";
import type { ActivityData } from "@/types/activity";
import { formatDealRemaining } from "@/lib/activity-helpers";

interface ActivityCardProps {
  activity: ActivityData;
  nowMs: number | null;
}

function areCardPropsEqual(prev: ActivityCardProps, next: ActivityCardProps): boolean {
  if (prev.activity !== next.activity) return false;

  const deal = next.activity.flashDeal?.enabled ? next.activity.flashDeal : undefined;
  if (!deal) return true;

  const prevRemaining =
    prev.nowMs !== null ? formatDealRemaining(deal.endsAt, prev.nowMs) : null;
  const nextRemaining =
    next.nowMs !== null ? formatDealRemaining(deal.endsAt, next.nowMs) : null;

  return prevRemaining === nextRemaining;
}

function ActivityCard({ activity, nowMs }: ActivityCardProps) {
  const currency = activity.currency ?? "$";
  const deal = activity.flashDeal?.enabled ? activity.flashDeal : undefined;

  const countdownText = useMemo(
    () => (deal && nowMs !== null ? formatDealRemaining(deal.endsAt, nowMs) : null),
    [deal, nowMs]
  );

  const hasActiveDeal = Boolean(deal && countdownText);
  const displayPrice =
    hasActiveDeal && deal ? deal.flashPricePerPerson : activity.pricePerPerson;

  const formattedDisplayPrice = useMemo(
    () =>
      typeof displayPrice === "number" ? `${currency}${displayPrice}` : null,
    [currency, displayPrice]
  );

  const formattedOriginalPrice = useMemo(
    () =>
      hasActiveDeal && typeof activity.pricePerPerson === "number"
        ? `${currency}${activity.pricePerPerson}`
        : null,
    [hasActiveDeal, currency, activity.pricePerPerson]
  );

  return (
    <Link
      href={`/activities/${activity.slug}`}
      prefetch={false}
      className="group bg-[#000] border-2 rounded-2xl sm:rounded-[2rem] overflow-hidden flex flex-row sm:flex-col justify-between transition-colors"
      style={{
        contentVisibility: "auto",
        containIntrinsicSize: "auto 380px",
        contain: "layout style paint",
      }}
    >
      {/* Mobile: Left image | Desktop: Top image */}
      <div className="relative w-24 sm:w-full shrink-0 sm:h-44 bg-[#000] overflow-hidden">
        {activity.imageUrl && (
          <img
            src={activity.imageUrl}
            alt={activity.title}
            loading="lazy"
            decoding="async"
            fetchPriority="low"
            className="w-full h-full object-cover"
            style={{ transform: "translateZ(0)" }}
          />
        )}
        {hasActiveDeal && deal && (
          <div className="hidden sm:flex absolute top-3 left-3 right-3 flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#00ff00] text-black text-[11px] font-extrabold">
              <Flame className="w-3 h-3" aria-hidden="true" />
              Save {deal.discountPercent}%
            </span>
            <span className="px-2.5 py-1 rounded-full bg-black/80 text-white text-[11px] font-semibold">
              {deal.badgeLabel}
            </span>
          </div>
        )}
      </div>

      {/* Mobile: Compact right details & footer | Desktop: Content & footer */}
      <div className="flex-1 min-w-0 flex flex-col justify-between p-2.5 sm:p-5 gap-1.5 sm:gap-4">
        <div className="space-y-1 sm:space-y-2.5">
          {hasActiveDeal && deal && (
            <div className="flex sm:hidden items-center gap-1">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#00ff00] text-black text-[10px] font-extrabold shrink-0">
                <Flame className="w-2.5 h-2.5" aria-hidden="true" />
                Save {deal.discountPercent}%
              </span>
              <span className="px-2 py-0.5 rounded-full bg-white/10 text-white text-[10px] font-semibold truncate">
                {deal.badgeLabel}
              </span>
            </div>
          )}

          <div className="flex items-center justify-between gap-1.5 sm:gap-2 text-[10px] sm:text-[11px]">
            <span className="px-2 sm:px-3 py-0.5 sm:py-1 rounded-full bg-white/10 text-white font-semibold truncate">
              {activity.category}
            </span>
            {activity.freeCancellation && (
              <span className="inline-flex items-center gap-1 px-1.5 sm:px-2.5 py-0.5 sm:py-1 rounded-full bg-[#00ff00]/15 text-[#00ff00] font-semibold shrink-0">
                <Check className="w-3 h-3 shrink-0" aria-hidden="true" />
                Free cancellation
              </span>
            )}
          </div>

          <h2 className="text-sm sm:text-lg font-extrabold leading-tight sm:leading-snug text-white group-hover:text-[#00ff00] transition-colors line-clamp-2 sm:line-clamp-none">
            {activity.title}
          </h2>

          {hasActiveDeal && deal && countdownText && (
            <div className="flex items-center justify-between gap-1.5 px-2 sm:px-3 py-0.5 sm:py-1.5 rounded-lg sm:rounded-xl bg-[#131713] text-[10px] sm:text-[11px]">
              <span className="inline-flex items-center gap-1 sm:gap-1.5 text-white font-medium truncate">
                <Timer className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#00ff00] shrink-0" aria-hidden="true" />
                <span className="hidden sm:inline">Ends in:</span>
                <strong className="text-[#00ff00] font-extrabold tabular-nums">
                  {countdownText}
                </strong>
              </span>
              <span className="text-[#00ff00] font-bold shrink-0">
                {deal.spotsLeft} left
              </span>
            </div>
          )}
        </div>

        <div className="bg-[#000] space-y-1 sm:space-y-2.5">
          <div className="flex items-center justify-between gap-1.5 sm:gap-2 text-[11px] sm:text-xs text-neutral-300">
            <span className="inline-flex items-center gap-1 min-w-0 truncate">
              <MapPin className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#00ff00] shrink-0" aria-hidden="true" />
              <span className="truncate">{activity.locationLabel}</span>
            </span>
            <span className="inline-flex items-center gap-1 shrink-0">
              <Clock className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#00ff00]" aria-hidden="true" />
              {activity.duration}
            </span>
          </div>

          <div className="flex items-center justify-between gap-2">
            {formattedDisplayPrice !== null ? (
              <div className="min-w-0 flex items-baseline gap-1 sm:gap-1.5 flex-wrap">
                <span className="hidden sm:inline text-[11px] text-neutral-400">
                  {hasActiveDeal ? "Flash Deal" : "From"}
                </span>
                <span className="text-xs sm:text-sm font-extrabold text-white tabular-nums">
                  {formattedDisplayPrice}
                </span>
                {formattedOriginalPrice && (
                  <span className="text-[11px] sm:text-xs line-through text-neutral-400 tabular-nums">
                    {formattedOriginalPrice}
                  </span>
                )}
                <span className="text-[11px] sm:text-xs font-normal text-neutral-400">
                  / person
                </span>
              </div>
            ) : (
              <span />
            )}

            <span className="inline-flex items-center gap-1 text-[11px] sm:text-xs font-bold text-[#00ff00] shrink-0">
              View details
              <ArrowUpRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" aria-hidden="true" />
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}

export default memo(ActivityCard, areCardPropsEqual);
import type { ActivityData } from "@/types/activity";

export function normalizeActivitySlug(slug: string): string {
  return slug
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export function formatDealRemaining(endsAt: string, nowMs: number): string | null {
  const endMs = new Date(endsAt).getTime();
  if (Number.isNaN(endMs) || endMs <= nowMs) return null;
  const totalSeconds = Math.floor((endMs - nowMs) / 1000);
  const hours = String(Math.floor(totalSeconds / 3600)).padStart(2, "0");
  const minutes = String(Math.floor((totalSeconds % 3600) / 60)).padStart(2, "0");
  const seconds = String(totalSeconds % 60).padStart(2, "0");
  return `${hours}:${minutes}:${seconds}`;
}

export function getCountdownParts(endsAt?: string, nowMs: number = Date.now()) {
  if (!endsAt) {
    return { hours: "00", minutes: "00", seconds: "00", active: false };
  }
  const diffMs = new Date(endsAt).getTime() - nowMs;
  if (Number.isNaN(diffMs) || diffMs <= 0) {
    return { hours: "00", minutes: "00", seconds: "00", active: false };
  }
  const totalSeconds = Math.floor(diffMs / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return {
    hours: String(hours).padStart(2, "0"),
    minutes: String(minutes).padStart(2, "0"),
    seconds: String(seconds).padStart(2, "0"),
    active: true,
  };
}

export function getActivityEffectivePrice(
  activity: ActivityData,
  nowMs: number = Date.now()
): number {
  const deal = activity.flashDeal?.enabled ? activity.flashDeal : undefined;
  if (deal) {
    const endMs = new Date(deal.endsAt).getTime();
    if (!Number.isNaN(endMs) && endMs > nowMs && typeof deal.flashPricePerPerson === "number") {
      return deal.flashPricePerPerson;
    }
  }
  if (typeof activity.pricePerPerson === "number") {
    return activity.pricePerPerson;
  }
  if (activity.pricing?.mode === "tiered") {
    return activity.pricing.adultPrice;
  }
  if (activity.pricing?.mode === "per-person") {
    return activity.pricing.perPersonPrice;
  }
  return 0;
}

export function calculateActivityTotal(
  activity: ActivityData,
  counts: { adults?: number; children?: number; infants?: number; guests?: number }
): number {
  if (activity.pricing?.mode === "tiered") {
    const adults = Math.max(0, counts.adults ?? counts.guests ?? 1);
    const children = Math.max(0, counts.children ?? 0);
    const infants = Math.max(0, counts.infants ?? 0);

    const adultPrice = Number(activity.pricing.adultPrice ?? activity.pricePerPerson ?? 0);
    const childPrice = Number(activity.pricing.childPrice ?? 0);
    const infantPrice = Number(activity.pricing.infantPrice ?? 0);

    const rawTotal =
      adults * adultPrice +
      children * childPrice +
      infants * infantPrice;

    return activity.pricing.minimumTotal
      ? Math.max(rawTotal, Number(activity.pricing.minimumTotal))
      : rawTotal;
  }

  const guests = Math.max(1, counts.guests ?? counts.adults ?? 1);
  const unitPrice = Number(
    activity.pricing?.mode === "per-person"
      ? activity.pricing.perPersonPrice ?? activity.pricePerPerson ?? 0
      : activity.pricePerPerson ?? 0
  );
  const rawTotal = guests * unitPrice;
  return activity.pricing?.minimumTotal
    ? Math.max(rawTotal, Number(activity.pricing.minimumTotal))
    : rawTotal;
}

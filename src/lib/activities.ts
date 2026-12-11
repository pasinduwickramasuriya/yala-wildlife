import { getActivePrisma } from "@/lib/prisma";
import { normalizeActivitySlug } from "@/lib/activity-helpers";
import type {
  ActivityBookingConfig,
  ActivityData,
  ActivityFaq,
  ActivityFlashDeal,
  ActivityItineraryStep,
  ActivityPricing,
} from "@/types/activity";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function mapDbActivityToActivityData(record: any): ActivityData {
  const currency = record.currency || "$";
  const rawPricing = record.pricing || {};
  const mode = rawPricing.mode === "tiered" ? "tiered" : "per-person";

  const pricing: ActivityPricing =
    mode === "tiered"
      ? {
          mode: "tiered",
          currency: rawPricing.currency || currency,
          adultPrice: Number(rawPricing.adultPrice ?? record.pricePerPerson ?? 0),
          childPrice: Number(rawPricing.childPrice ?? 0),
          childAgeLabel: rawPricing.childAgeLabel ?? undefined,
          infantPrice: Number(rawPricing.infantPrice ?? 0),
          infantAgeLabel: rawPricing.infantAgeLabel ?? undefined,
          minimumTotal:
            rawPricing.minimumTotal !== null && rawPricing.minimumTotal !== undefined
              ? Number(rawPricing.minimumTotal)
              : undefined,
        }
      : {
          mode: "per-person",
          currency: rawPricing.currency || currency,
          perPersonPrice: Number(rawPricing.perPersonPrice ?? record.pricePerPerson ?? 0),
          minimumTotal:
            rawPricing.minimumTotal !== null && rawPricing.minimumTotal !== undefined
              ? Number(rawPricing.minimumTotal)
              : undefined,
        };

  let flashDeal: ActivityFlashDeal | undefined;
  if (record.flashDeal && typeof record.flashDeal === "object") {
    flashDeal = {
      enabled: Boolean(record.flashDeal.enabled),
      endsAt: String(record.flashDeal.endsAt || ""),
      discountPercent: Number(record.flashDeal.discountPercent ?? 0),
      flashPricePerPerson: Number(record.flashDeal.flashPricePerPerson ?? record.pricePerPerson ?? 0),
      spotsLeft: Number(record.flashDeal.spotsLeft ?? 0),
      badgeLabel: String(record.flashDeal.badgeLabel || "Flash Deal"),
    };
  }

  let bookingConfig: ActivityBookingConfig | undefined;
  if (record.bookingConfig && typeof record.bookingConfig === "object") {
    bookingConfig = {
      defaultGuests: record.bookingConfig.defaultGuests ?? undefined,
      defaultAdults: record.bookingConfig.defaultAdults ?? undefined,
      defaultChildren: record.bookingConfig.defaultChildren ?? undefined,
      defaultInfants: record.bookingConfig.defaultInfants ?? undefined,
      minAdults: record.bookingConfig.minAdults ?? undefined,
      minGuests: record.bookingConfig.minGuests ?? undefined,
      maxGuests: record.bookingConfig.maxGuests ?? undefined,
      dateLabel: record.bookingConfig.dateLabel ?? undefined,
      namePlaceholder: record.bookingConfig.namePlaceholder ?? undefined,
      emailPlaceholder: record.bookingConfig.emailPlaceholder ?? undefined,
      phonePlaceholder: record.bookingConfig.phonePlaceholder ?? undefined,
      pickupPlaceholder: record.bookingConfig.pickupPlaceholder ?? undefined,
      instantConfirmationText: record.bookingConfig.instantConfirmationText ?? undefined,
      submitLabel: record.bookingConfig.submitLabel ?? undefined,
    };
  }

  const itinerary: ActivityItineraryStep[] = Array.isArray(record.itinerary)
    ? record.itinerary.map((rawStep: Record<string, unknown>, index: number) => ({
        step: Number(rawStep.step ?? index + 1),
        title: String(rawStep.title || ""),
        duration: String(rawStep.duration || ""),
        description: rawStep.description ? String(rawStep.description) : undefined,
      }))
    : [];

  const faqs: ActivityFaq[] = Array.isArray(record.faqs)
    ? record.faqs.map((rawFaq: Record<string, unknown>) => ({
        question: String(rawFaq.question || ""),
        answer: String(rawFaq.answer || ""),
      }))
    : [];

  return {
    id: record.id,
    slug: String(record.slug || ""),
    imageUrl: String(record.imageUrl || ""),
    category: String(record.category || "Wildlife & Safari"),
    freeCancellation: Boolean(record.freeCancellation),
    cancellationNote: record.cancellationNote ?? undefined,
    title: String(record.title || ""),
    locationLabel: String(record.locationLabel || ""),
    duration: String(record.duration || ""),
    pricePerPerson: Number(record.pricePerPerson ?? 0),
    currency,
    pricing,
    flashDeal,
    overview: Array.isArray(record.overview) ? record.overview.map(String) : [],
    highlights: Array.isArray(record.highlights) ? record.highlights.map(String) : [],
    itinerary,
    included: Array.isArray(record.included) ? record.included.map(String) : [],
    notIncluded: Array.isArray(record.notIncluded) ? record.notIncluded.map(String) : [],
    ticketType: String(record.ticketType || ""),
    notSuitableFor: Array.isArray(record.notSuitableFor) ? record.notSuitableFor.map(String) : [],
    knowBeforeYouGo: Array.isArray(record.knowBeforeYouGo) ? record.knowBeforeYouGo.map(String) : [],
    pickupNote: String(record.pickupNote || ""),
    faqs,
    bookingConfig,
    createdAt: record.createdAt ? new Date(record.createdAt).toISOString() : undefined,
    updatedAt: record.updatedAt ? new Date(record.updatedAt).toISOString() : undefined,
  };
}

export async function getActivitiesFromDb(): Promise<ActivityData[]> {
  try {
    const activityModel = getActivePrisma().activity;
    if (!activityModel) {
      console.warn("Prisma.activity is undefined in memory. Restart dev server if schema was just updated.");
      return [];
    }
    const records = await activityModel.findMany({
      orderBy: { createdAt: "desc" },
    });
    return records.map(mapDbActivityToActivityData);
  } catch (error) {
    console.error("Failed to fetch activities from database:", error);
    return [];
  }
}

export async function getActivityBySlugFromDb(slug: string): Promise<ActivityData | null> {
  try {
    const activityModel = getActivePrisma().activity;
    if (!activityModel) {
      console.warn("Prisma.activity is undefined in memory.");
      return null;
    }
    let record = await activityModel.findUnique({ where: { slug } });
    if (!record) {
      const normalized = normalizeActivitySlug(slug);
      if (normalized && normalized !== slug) {
        record = await activityModel.findUnique({ where: { slug: normalized } });
      }
    }
    return record ? mapDbActivityToActivityData(record) : null;
  } catch (error) {
    console.error(`Failed to fetch activity by slug (${slug}):`, error);
    return null;
  }
}

export async function getFlashDealActivitiesFromDb(
  nowMs: number = Date.now(),
  includeExpiredEnabled: boolean = false
): Promise<ActivityData[]> {
  const activities = await getActivitiesFromDb();
  return activities.filter((item) => {
    if (!item.flashDeal?.enabled) return false;
    if (includeExpiredEnabled) return true;
    const endMs = new Date(item.flashDeal.endsAt).getTime();
    return !Number.isNaN(endMs) && endMs > nowMs;
  });
}

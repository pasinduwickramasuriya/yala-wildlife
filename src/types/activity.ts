export interface ActivityFaq {
  question: string;
  answer: string;
}

export interface ActivityItineraryStep {
  step: number;
  title: string;
  duration: string;
  description?: string;
}

export type ActivityPricingMode = "tiered" | "per-person";

export interface ActivityTieredPricing {
  mode: "tiered";
  currency: string;
  adultPrice: number;
  childPrice: number;
  childAgeLabel?: string;
  infantPrice: number;
  infantAgeLabel?: string;
  minimumTotal?: number;
}

export interface ActivityPerPersonPricing {
  mode: "per-person";
  currency: string;
  perPersonPrice: number;
  minimumTotal?: number;
}

export type ActivityPricing = ActivityTieredPricing | ActivityPerPersonPricing;

export interface ActivityFlashDeal {
  enabled: boolean;
  endsAt: string;
  discountPercent: number;
  flashPricePerPerson: number;
  spotsLeft: number;
  badgeLabel: string;
}

export interface ActivityBookingConfig {
  defaultGuests?: number;
  defaultAdults?: number;
  defaultChildren?: number;
  defaultInfants?: number;
  minAdults?: number;
  minGuests?: number;
  maxGuests?: number;
  dateLabel?: string;
  namePlaceholder?: string;
  emailPlaceholder?: string;
  phonePlaceholder?: string;
  pickupPlaceholder?: string;
  instantConfirmationText?: string;
  submitLabel?: string;
}

export interface ActivityData {
  id?: string;
  slug: string;
  imageUrl: string;
  category: string;
  freeCancellation: boolean;
  cancellationNote?: string;
  title: string;
  locationLabel: string;
  duration: string;
  pricePerPerson: number;
  currency: string;
  pricing: ActivityPricing;
  flashDeal?: ActivityFlashDeal;
  overview: string[];
  highlights: string[];
  itinerary: ActivityItineraryStep[];
  included: string[];
  notIncluded: string[];
  ticketType: string;
  notSuitableFor: string[];
  knowBeforeYouGo: string[];
  pickupNote: string;
  faqs: ActivityFaq[];
  bookingConfig?: ActivityBookingConfig;
  createdAt?: string;
  updatedAt?: string;
}

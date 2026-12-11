import type { Metadata } from "next";
import FlashDealsClient from "@/components/activities/FlashDealsClient";
import { getFlashDealActivitiesFromDb } from "@/lib/activities";
import type { ActivityData } from "@/types/activity";

export const dynamic = "force-dynamic";

const SITE_URL = "https://www.yalawildlife.com";
const PAGE_URL = `${SITE_URL}/flash-deals`;
const DEFAULT_OG_IMAGE = `${SITE_URL}/uploads/1748935199061-20250603_1239_Leopard%20Emerges%20from%20Darkness_simple_compose_01jwt9yv7qect8krxy794bcr23.webp`;

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "Yala Safari & Transfer Flash Deals | Limited-Time Offers",
  description:
    "Book discounted 4x4 Yala National Park safaris, coastal hotel pickups, and scenic Ella transfers before each live countdown deal expires.",
  keywords: [
    "Yala safari flash deals",
    "Yala National Park safari discount",
    "Tissamaharama safari offers",
    "Yala to Ella transfer deal",
    "Sri Lanka wildlife safari deals",
    "ella",
    "yala national park",
    "mirissa sri lanaka",
    "galle sri lanka",
  ],
  alternates: {
    canonical: PAGE_URL,
  },
  openGraph: {
    type: "website",
    url: PAGE_URL,
    siteName: "Yala Wildlife Safari",
    locale: "en_US",
    title: "Yala Safari & Transfer Flash Deals | Limited-Time Offers",
    description:
      "Lock in discounted per-person rates on private 4x4 Yala National Park safaris, coastal pickups, and scenic transfers before timers expire.",
    images: [
      {
        url: DEFAULT_OG_IMAGE,
        width: 1200,
        height: 630,
        alt: "Sri Lankan Leopard in Yala National Park - Yala Wildlife Safari Flash Deals",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Yala Safari & Transfer Flash Deals | Limited-Time Offers",
    description:
      "Discounted per-person rates on Yala National Park safaris and scenic transfers with live countdown timers.",
    images: [DEFAULT_OG_IMAGE],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
};

function resolveAbsoluteImageUrl(imageUrl?: string): string {
  if (!imageUrl) return DEFAULT_OG_IMAGE;
  if (imageUrl.startsWith("http://") || imageUrl.startsWith("https://")) {
    return imageUrl;
  }
  return `${SITE_URL}${imageUrl.startsWith("/") ? "" : "/"}${imageUrl}`;
}

function buildFlashDealsSchema(activities: ActivityData[]) {
  const itemListElements = activities.map((activity, index) => {
    const deal = activity.flashDeal;
    const activityUrl = `${SITE_URL}/activities/${activity.slug}`;
    const validPrice = deal?.flashPricePerPerson ?? activity.pricePerPerson;

    return {
      "@type": "ListItem",
      position: index + 1,
      url: activityUrl,
      item: {
        "@type": ["TouristTrip", "Product"],
        "@id": `${activityUrl}#trip`,
        name: activity.title,
        description:
          activity.overview?.[0] ??
          `${activity.title} in ${activity.locationLabel} (${activity.duration}).`,
        image: resolveAbsoluteImageUrl(activity.imageUrl),
        url: activityUrl,
        provider: {
          "@type": "TravelAgency",
          "@id": `${SITE_URL}/#organization`,
          name: "Yala Wildlife Safari",
          url: SITE_URL,
        },
        ...(typeof validPrice === "number"
          ? {
              offers: {
                "@type": "Offer",
                url: activityUrl,
                priceCurrency: activity.currency ?? "USD",
                price: validPrice,
                ...(deal?.endsAt ? { priceValidUntil: deal.endsAt } : {}),
                availability:
                  (deal?.spotsLeft ?? 1) > 0
                    ? "https://schema.org/InStock"
                    : "https://schema.org/SoldOut",
              },
            }
          : {}),
      },
    };
  });

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        "@id": `${PAGE_URL}#webpage`,
        url: PAGE_URL,
        name: "Yala Safari & Transfer Flash Deals | Limited-Time Offers",
        description:
          "Book discounted 4x4 Yala National Park safaris, coastal hotel pickups, and scenic Ella transfers before each live countdown deal expires.",
        isPartOf: {
          "@type": "WebSite",
          "@id": `${SITE_URL}/#website`,
          name: "Yala Wildlife Safari",
          url: SITE_URL,
        },
        mainEntity: {
          "@id": `${PAGE_URL}#itemlist`,
        },
      },
      {
        "@type": "BreadcrumbList",
        "@id": `${PAGE_URL}#breadcrumb`,
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: "Home",
            item: SITE_URL,
          },
          {
            "@type": "ListItem",
            position: 2,
            name: "Activities",
            item: `${SITE_URL}/activities`,
          },
          {
            "@type": "ListItem",
            position: 3,
            name: "Flash Deals",
            item: PAGE_URL,
          },
        ],
      },
      {
        "@type": "ItemList",
        "@id": `${PAGE_URL}#itemlist`,
        name: "Active Yala Safari & Transfer Flash Deals",
        numberOfItems: itemListElements.length,
        itemListElement: itemListElements,
      },
    ],
  };
}

export default async function FlashDealsPage() {
  const flashActivities = await getFlashDealActivitiesFromDb(Date.now(), true);
  const schema = buildFlashDealsSchema(flashActivities);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
      />
      <FlashDealsClient initialActivities={flashActivities} />
    </>
  );
}
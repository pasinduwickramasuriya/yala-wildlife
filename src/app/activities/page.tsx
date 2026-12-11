import type { Metadata } from "next";
import ActivitiesClient from "@/components/activities/ActivitiesClient";
import { getActivitiesFromDb } from "@/lib/activities";
import type { ActivityData } from "@/types/activity";

export const dynamic = "force-dynamic";

const SITE_URL = "https://www.yalawildlife.com";
const PAGE_URL = `${SITE_URL}/activities`;
const DEFAULT_OG_IMAGE = `${SITE_URL}/uploads/1748935199061-20250603_1239_Leopard%20Emerges%20from%20Darkness_simple_compose_01jwt9yv7qect8krxy794bcr23.webp`;

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "Yala National Park Safari Packages, Tours & Transfers",
  description:
    "Compare half-day and full-day Yala National Park 4x4 jeep safaris, Bundala birding tours, coastal hotel pickups from Galle, Mirissa, and Tangalle, and transfers to Ella.",
  keywords: [
    "Yala National Park safari packages",
    "Yala safari tours",
    "private Yala safari jeep",
    "Yala half day vs full day safari",
    "Bundala National Park safari",
    "Yala to Ella transfer",
    "Galle Mirissa Tangalle to Yala pickup",
  ],
  alternates: {
    canonical: PAGE_URL,
  },
  openGraph: {
    type: "website",
    url: PAGE_URL,
    siteName: "Yala Wildlife Safari",
    locale: "en_US",
    title: "Yala National Park Safari Packages, Tours & Transfers",
    description:
      "Browse private and shared 4x4 safari game drives in Yala and Bundala, coastal hotel pickups, and scenic hill-country transfers in Sri Lanka.",
    images: [
      {
        url: DEFAULT_OG_IMAGE,
        width: 1200,
        height: 630,
        alt: "Yala National Park Safari Game Drives and Sri Lanka Wildlife Tours",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Yala National Park Safari Packages, Tours & Transfers",
    description:
      "Compare Yala & Bundala 4x4 jeep safaris, coastal hotel pickups, and Ella transfers.",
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

function buildActivitiesGraph(activities: ActivityData[]) {
  const nowMs = Date.now();

  const itemListElements = activities.map((activity, index) => {
    const activityUrl = `${SITE_URL}/activities/${activity.slug}`;
    const deal = activity.flashDeal?.enabled ? activity.flashDeal : undefined;
    const endMs = deal?.endsAt ? new Date(deal.endsAt).getTime() : NaN;
    const isDealActive = Boolean(deal && !Number.isNaN(endMs) && endMs > nowMs);
    const activePrice =
      isDealActive && deal ? deal.flashPricePerPerson : activity.pricePerPerson;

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
        ...(typeof activePrice === "number"
          ? {
            offers: {
              "@type": "Offer",
              url: activityUrl,
              priceCurrency: activity.currency ?? "USD",
              price: activePrice,
              ...(isDealActive && deal?.endsAt
                ? { priceValidUntil: deal.endsAt }
                : {}),
              availability: "https://schema.org/InStock",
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
        name: "Yala National Park Safari Packages, Tours & Transfers",
        description:
          "Compare half-day and full-day Yala National Park 4x4 jeep safaris, Bundala birding tours, coastal hotel pickups from Galle, Mirissa, and Tangalle, and transfers to Ella.",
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
            item: PAGE_URL,
          },
        ],
      },
      {
        "@type": "ItemList",
        "@id": `${PAGE_URL}#itemlist`,
        name: "Yala National Park Safaris, Tours & Transfers",
        numberOfItems: itemListElements.length,
        itemListElement: itemListElements,
      },
    ],
  };
}

export default async function ActivitiesPage() {
  const activities = await getActivitiesFromDb();
  const schema = buildActivitiesGraph(activities);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
      />
      <ActivitiesClient initialActivities={activities} />
    </>
  );
}
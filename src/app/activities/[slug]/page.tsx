import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getActivityBySlugFromDb } from "@/lib/activities";
import ActivityDetails from "@/components/activities/ActivityDetails";
import type { ActivityData } from "@/types/activity";

export const dynamic = "force-dynamic";

const SITE_URL = "https://www.yalawildlife.com";
const MAIN_BG_IMAGE =
  "/uploads/1748935199061-20250603_1239_Leopard%20Emerges%20from%20Darkness_simple_compose_01jwt9yv7qect8krxy794bcr23.webp";
const DEFAULT_OG_IMAGE = `${SITE_URL}${MAIN_BG_IMAGE}`;

interface ActivitySlugPageProps {
  params: Promise<{ slug: string }>;
}

function resolveAbsoluteImageUrl(imageUrl?: string): string {
  if (!imageUrl) return DEFAULT_OG_IMAGE;
  if (imageUrl.startsWith("http://") || imageUrl.startsWith("https://")) {
    return imageUrl;
  }
  return `${SITE_URL}${imageUrl.startsWith("/") ? "" : "/"}${imageUrl}`;
}

function buildMetaDescription(activity: ActivityData): string {
  const base =
    activity.overview?.[0]?.trim() ||
    `Book ${activity.title} in ${activity.locationLabel} (${activity.duration}).`;
  const priceSnippet =
    typeof activity.pricePerPerson === "number"
      ? ` From ${activity.currency ?? "$"}${activity.pricePerPerson} per person.`
      : "";
  const combined = `${base}${base.endsWith(".") ? "" : "."}${priceSnippet}`;
  return combined.length <= 165 ? combined : `${combined.slice(0, 162).trimEnd()}...`;
}

export async function generateMetadata({
  params,
}: ActivitySlugPageProps): Promise<Metadata> {
  const { slug } = await params;
  const activity = await getActivityBySlugFromDb(slug);

  if (!activity) {
    return {
      title: "Activity Not Found | Yala Wildlife Safari",
      robots: {
        index: false,
        follow: false,
      },
    };
  }

  const pageUrl = `${SITE_URL}/activities/${activity.slug}`;
  const ogImage = resolveAbsoluteImageUrl(activity.imageUrl);
  const title = `${activity.title}`;
  const description = buildMetaDescription(activity);

  return {
    metadataBase: new URL(SITE_URL),
    title,
    description,
    keywords: [
      activity.title,
      `${activity.title} booking`,
      `${activity.locationLabel} ${activity.category}`,
      "Yala National Park safari",
      "Yala Wildlife Safari",
    ],
    alternates: {
      canonical: pageUrl,
    },
    openGraph: {
      type: "website",
      url: pageUrl,
      siteName: "Yala Wildlife Safari",
      locale: "en_US",
      title,
      description,
      images: [
        {
          url: ogImage,
          width: 1200,
          height: 630,
          alt: `${activity.title} - ${activity.locationLabel}`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogImage],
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
}

function buildActivityDetailGraph(activity: ActivityData) {
  const pageUrl = `${SITE_URL}/activities/${activity.slug}`;
  const imageUrl = resolveAbsoluteImageUrl(activity.imageUrl);
  const nowMs = Date.now();
  const deal = activity.flashDeal?.enabled ? activity.flashDeal : undefined;
  const endMs = deal?.endsAt ? new Date(deal.endsAt).getTime() : NaN;
  const isDealActive = Boolean(deal && !Number.isNaN(endMs) && endMs > nowMs);
  const activePrice =
    isDealActive && deal ? deal.flashPricePerPerson : activity.pricePerPerson;
  const description = buildMetaDescription(activity);

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": `${pageUrl}#webpage`,
        url: pageUrl,
        name: `${activity.title}`,
        description,
        isPartOf: {
          "@type": "WebSite",
          "@id": `${SITE_URL}/#website`,
          name: "Yala Wildlife Safari",
          url: SITE_URL,
        },
        breadcrumb: {
          "@id": `${pageUrl}#breadcrumb`,
        },
        mainEntity: {
          "@id": `${pageUrl}#trip`,
        },
      },
      {
        "@type": "BreadcrumbList",
        "@id": `${pageUrl}#breadcrumb`,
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
            name: activity.title,
            item: pageUrl,
          },
        ],
      },
      {
        "@type": ["TouristTrip", "Product"],
        "@id": `${pageUrl}#trip`,
        name: activity.title,
        description,
        image: [imageUrl],
        url: pageUrl,
        category: activity.category,
        touristType: "Wildlife & Nature Travelers",
        itinerary: {
          "@type": "ItemList",
          itemListElement: [
            {
              "@type": "ListItem",
              position: 1,
              name: `${activity.locationLabel} (${activity.duration})`,
            },
          ],
        },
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
              url: pageUrl,
              priceCurrency: activity.currency ?? "USD",
              price: activePrice,
              ...(isDealActive && deal?.endsAt
                ? { priceValidUntil: deal.endsAt }
                : {}),
              availability:
                isDealActive && (deal?.spotsLeft ?? 1) <= 0
                  ? "https://schema.org/SoldOut"
                  : "https://schema.org/InStock",
            },
          }
          : {}),
      },
    ],
  };
}

export default async function ActivitySlugPage({
  params,
}: ActivitySlugPageProps) {
  const { slug } = await params;
  const activity = await getActivityBySlugFromDb(slug);

  if (!activity) {
    notFound();
  }

  const schema = buildActivityDetailGraph(activity);

  return (
    <main className="relative min-h-screen bg-[#050505] text-white py-8 px-4 sm:px-6 overflow-x-clip">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
      />

      {/* Main Background Image + Dark Vignette Overlay */}
      <div className="fixed inset-0 z-0 pointer-events-none" aria-hidden="true">
        <img
          src={MAIN_BG_IMAGE}
          alt=""
          loading="eager"
          decoding="async"
          className="w-full h-full object-cover object-center opacity-75"
        />
      </div>

      <div className="relative z-10 max-w-7xl mx-auto space-y-5">

        <ActivityDetails activity={activity} />
      </div>
    </main>
  );
}
import type { MetadataRoute } from "next";
import { getFlashDealActivitiesFromDb } from "@/lib/activities";

export const dynamic = "force-dynamic";

const SITE_URL = "https://www.yalawildlife.com";

function resolveImageUrl(imageUrl?: string): string | null {
  if (!imageUrl) return null;
  if (imageUrl.startsWith("http://") || imageUrl.startsWith("https://")) {
    return imageUrl;
  }
  return `${SITE_URL}${imageUrl.startsWith("/") ? "" : "/"}${imageUrl}`;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const flashActivities = await getFlashDealActivitiesFromDb(now.getTime(), true);

  const flashDealsLanding: MetadataRoute.Sitemap[number] = {
    url: `${SITE_URL}/flash-deals`,
    lastModified: now,
    changeFrequency: "hourly",
    priority: 0.9,
  };

  const activeDealUrls: MetadataRoute.Sitemap = flashActivities.map((activity) => {
    const image = resolveImageUrl(activity.imageUrl);
    return {
      url: `${SITE_URL}/activities/${activity.slug}`,
      lastModified: now,
      changeFrequency: "hourly",
      priority: 0.85,
      ...(image ? { images: [image] } : {}),
    };
  });

  return [flashDealsLanding, ...activeDealUrls];
}
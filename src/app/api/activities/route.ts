import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { v2 as cloudinary } from "cloudinary";
import { getActivePrisma } from "@/lib/prisma";
import { verifyToken } from "@/lib/auth";
import { mapDbActivityToActivityData } from "@/lib/activities";
import { normalizeActivitySlug } from "@/lib/activity-helpers";

interface CloudinaryUploadResult {
  secure_url: string;
  [key: string]: unknown;
}

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

async function getAdminToken(request: NextRequest): Promise<string | undefined> {
  try {
    const cookieStore = await cookies();
    const tokenFromCookie = cookieStore.get("admin_token")?.value;
    if (tokenFromCookie) return tokenFromCookie;
  } catch {
    // ignore cookie store fallback
  }
  return (
    request.cookies.get("admin_token")?.value ||
    request.headers.get("authorization")?.replace(/^Bearer\s+/i, "")
  );
}

async function requireAdmin(request: NextRequest) {
  const token = await getAdminToken(request);
  if (!token) {
    return { error: NextResponse.json({ error: "Unauthorized: No token provided" }, { status: 401 }) };
  }
  const decoded = await verifyToken(token);
  if (!decoded || decoded.role !== "admin") {
    return { error: NextResponse.json({ error: "Forbidden: Admins only" }, { status: 403 }) };
  }
  return { decoded };
}

function parseListValue(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.map((item) => String(item).trim()).filter(Boolean);
  }
  if (typeof value !== "string") return [];
  const trimmed = value.trim();
  if (!trimmed) return [];
  if (trimmed.startsWith("[")) {
    try {
      const parsed = JSON.parse(trimmed);
      if (Array.isArray(parsed)) {
        return parsed.map((item) => String(item).trim()).filter(Boolean);
      }
    } catch {
      // fallback to newline splitting
    }
  }
  return trimmed
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
}

function parseJsonValue<T>(value: unknown, fallback: T): T {
  if (value === null || value === undefined || value === "") return fallback;
  if (typeof value === "object") return value as T;
  if (typeof value === "string") {
    try {
      return JSON.parse(value) as T;
    } catch {
      return fallback;
    }
  }
  return fallback;
}

function toOptionalNumber(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  const num = Number(value);
  return Number.isFinite(num) ? num : null;
}

function toOptionalInt(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  const num = parseInt(String(value), 10);
  return Number.isFinite(num) ? num : null;
}

function toOptionalString(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  const str = String(value).trim();
  return str.length > 0 ? str : null;
}

function buildPricingPayload(rawPricing: unknown, fallbackPrice: number, fallbackCurrency: string) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const p = (rawPricing && typeof rawPricing === "object" ? rawPricing : {}) as any;
  const mode = p.mode === "tiered" ? "tiered" : "per-person";
  const currency = toOptionalString(p.currency) || fallbackCurrency || "$";

  if (mode === "tiered") {
    return {
      mode: "tiered",
      currency,
      adultPrice: toOptionalNumber(p.adultPrice) ?? fallbackPrice,
      childPrice: toOptionalNumber(p.childPrice) ?? 0,
      childAgeLabel: toOptionalString(p.childAgeLabel) || "3 yo to 11 yo",
      infantPrice: toOptionalNumber(p.infantPrice) ?? 0,
      infantAgeLabel: toOptionalString(p.infantAgeLabel) || "Under 3 yo",
      perPersonPrice: null,
      minimumTotal: toOptionalNumber(p.minimumTotal),
    };
  }

  return {
    mode: "per-person",
    currency,
    adultPrice: null,
    childPrice: null,
    childAgeLabel: null,
    infantPrice: null,
    infantAgeLabel: null,
    perPersonPrice: toOptionalNumber(p.perPersonPrice) ?? fallbackPrice,
    minimumTotal: toOptionalNumber(p.minimumTotal),
  };
}

function buildFlashDealPayload(rawDeal: unknown, fallbackPrice: number) {
  if (!rawDeal || typeof rawDeal !== "object") return null;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const d = rawDeal as any;
  const enabled = Boolean(d.enabled);
  if (!enabled && !d.endsAt && !d.badgeLabel) return null;

  return {
    enabled,
    endsAt: String(d.endsAt || ""),
    discountPercent: toOptionalNumber(d.discountPercent) ?? 0,
    flashPricePerPerson: toOptionalNumber(d.flashPricePerPerson) ?? fallbackPrice,
    spotsLeft: toOptionalInt(d.spotsLeft) ?? 0,
    badgeLabel: toOptionalString(d.badgeLabel) || "Flash Deal",
  };
}

function buildItineraryPayload(rawItinerary: unknown) {
  if (!Array.isArray(rawItinerary)) return [];
  return rawItinerary
    .map((rawItem, index: number) => {
      const item = (rawItem && typeof rawItem === "object" ? rawItem : {}) as Record<string, unknown>;
      return {
        step: toOptionalInt(item.step) ?? index + 1,
        title: String(item.title || "").trim(),
        duration: String(item.duration || "").trim(),
        description: toOptionalString(item.description),
      };
    })
    .filter((item) => item.title.length > 0);
}

function buildFaqsPayload(rawFaqs: unknown) {
  if (!Array.isArray(rawFaqs)) return [];
  return rawFaqs
    .map((rawItem) => {
      const item = (rawItem && typeof rawItem === "object" ? rawItem : {}) as Record<string, unknown>;
      return {
        question: String(item.question || "").trim(),
        answer: String(item.answer || "").trim(),
      };
    })
    .filter((item) => item.question.length > 0 && item.answer.length > 0);
}

function buildBookingConfigPayload(rawConfig: unknown) {
  if (!rawConfig || typeof rawConfig !== "object") return null;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const c = rawConfig as any;
  const payload = {
    defaultGuests: toOptionalInt(c.defaultGuests),
    defaultAdults: toOptionalInt(c.defaultAdults),
    defaultChildren: toOptionalInt(c.defaultChildren),
    defaultInfants: toOptionalInt(c.defaultInfants),
    minAdults: toOptionalInt(c.minAdults),
    minGuests: toOptionalInt(c.minGuests),
    maxGuests: toOptionalInt(c.maxGuests),
    dateLabel: toOptionalString(c.dateLabel),
    namePlaceholder: toOptionalString(c.namePlaceholder),
    emailPlaceholder: toOptionalString(c.emailPlaceholder),
    phonePlaceholder: toOptionalString(c.phonePlaceholder),
    pickupPlaceholder: toOptionalString(c.pickupPlaceholder),
    instantConfirmationText: toOptionalString(c.instantConfirmationText),
    submitLabel: toOptionalString(c.submitLabel),
  };

  const hasAnyValue = Object.values(payload).some((v) => v !== null);
  return hasAnyValue ? payload : null;
}

async function uploadImageFile(imageFile: File): Promise<string> {
  const arrayBuffer = await imageFile.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);
  const uploadResult = await new Promise<CloudinaryUploadResult>((resolve, reject) => {
    cloudinary.uploader
      .upload_stream(
        { folder: "activities", resource_type: "image" },
        (error, result) => (error ? reject(error) : resolve(result as CloudinaryUploadResult))
      )
      .end(buffer);
  });
  return uploadResult.secure_url;
}

const handleError = (error: unknown, action: string) => {
  const errorMessage = error instanceof Error ? error.message : String(error);
  console.error(`Error ${action} activity:`, error);
  return NextResponse.json(
    { error: `Failed to ${action} activity`, details: errorMessage },
    { status: 500 }
  );
};

function getActivityModel() {
  return getActivePrisma().activity;
}

function stalePrismaResponse() {
  return NextResponse.json(
    {
      error: "Server restart required to load Activity database model",
      details:
        "Prisma Client has been regenerated, but the running server memory still holds an older Prisma instance. Restart the dev server to reload it.",
    },
    { status: 503 }
  );
}

// GET /api/activities
export async function GET(request: NextRequest) {
  try {
    const activityModel = getActivityModel();
    if (!activityModel) return stalePrismaResponse();

    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    const slug = searchParams.get("slug");
    const flashDealsOnly = searchParams.get("flashDeals") === "true";

    if (id) {
      const record = await activityModel.findUnique({ where: { id } });
      if (!record) return NextResponse.json({ error: "Activity not found" }, { status: 404 });
      return NextResponse.json(mapDbActivityToActivityData(record));
    }

    if (slug) {
      let record = await activityModel.findUnique({ where: { slug } });
      if (!record) {
        const normalized = normalizeActivitySlug(slug);
        if (normalized && normalized !== slug) {
          record = await activityModel.findUnique({ where: { slug: normalized } });
        }
      }
      if (!record) return NextResponse.json({ error: "Activity not found" }, { status: 404 });
      return NextResponse.json(mapDbActivityToActivityData(record));
    }

    const records = await activityModel.findMany({
      orderBy: { createdAt: "desc" },
    });
    const mapped = records.map(mapDbActivityToActivityData);

    if (flashDealsOnly) {
      const nowMs = Date.now();
      const activeDeals = mapped.filter((item: ReturnType<typeof mapDbActivityToActivityData>) => {
        if (!item.flashDeal?.enabled) return false;
        const endMs = new Date(item.flashDeal.endsAt).getTime();
        return !Number.isNaN(endMs) && endMs > nowMs;
      });
      return NextResponse.json(activeDeals);
    }

    return NextResponse.json(mapped);
  } catch (error) {
    return handleError(error, "fetching");
  }
}

async function parseRequestBody(request: NextRequest) {
  const contentType = request.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    const json = await request.json();
    return { isJson: true as const, data: json, imageFile: null as File | null };
  }
  const formData = await request.formData();
  const imageFile = formData.get("image") as File | null;
  return { isJson: false as const, formData, imageFile };
}

// POST /api/activities
export async function POST(request: NextRequest) {
  try {
    const auth = await requireAdmin(request);
    if (auth.error) return auth.error;

    const activityModel = getActivityModel();
    if (!activityModel) return stalePrismaResponse();

    const parsed = await parseRequestBody(request);
    const getField = (key: string): unknown =>
      parsed.isJson ? parsed.data?.[key] : parsed.formData.get(key);

    const title = String(getField("title") || "").trim();
    const rawSlug = String(getField("slug") || title).trim();
    const slug = normalizeActivitySlug(rawSlug);
    const category = String(getField("category") || "Wildlife & Safari").trim();
    const locationLabel = String(getField("locationLabel") || "").trim();
    const duration = String(getField("duration") || "").trim();
    const currency = String(getField("currency") || "$").trim() || "$";
    const pricePerPerson = Number(getField("pricePerPerson") ?? 0);

    if (!title || !slug || !locationLabel || !duration) {
      return NextResponse.json(
        { error: "Title, slug, location, and duration are required" },
        { status: 400 }
      );
    }
    if (Number.isNaN(pricePerPerson) || pricePerPerson < 0) {
      return NextResponse.json(
        { error: "Price per person must be a valid non-negative number" },
        { status: 400 }
      );
    }

    const existing = await activityModel.findUnique({ where: { slug } });
    if (existing) {
      return NextResponse.json(
        { error: `An activity with slug "${slug}" already exists` },
        { status: 409 }
      );
    }

    let finalImageUrl = String(getField("imageUrl") || "").trim();
    if (parsed.imageFile && parsed.imageFile.size > 0) {
      try {
        finalImageUrl = await uploadImageFile(parsed.imageFile);
      } catch (uploadError) {
        console.error("Cloudinary upload failed for activity:", uploadError);
        return NextResponse.json({ error: "Image upload failed" }, { status: 500 });
      }
    }

    if (!finalImageUrl) {
      return NextResponse.json(
        { error: "Cover image file or image URL is required" },
        { status: 400 }
      );
    }

    const freeCancellationRaw = getField("freeCancellation");
    const freeCancellation =
      typeof freeCancellationRaw === "boolean"
        ? freeCancellationRaw
        : String(freeCancellationRaw ?? "true") === "true";

    const cancellationNote = toOptionalString(getField("cancellationNote"));
    const ticketType =
      toOptionalString(getField("ticketType")) ||
      "Mobile ticket — Show your phone — no printing needed";
    const pickupNote =
      toOptionalString(getField("pickupNote")) ||
      "Hotel pickup is available in select areas — check your address below.";

    const overview = parseListValue(getField("overview"));
    const highlights = parseListValue(getField("highlights"));
    const included = parseListValue(getField("included"));
    const notIncluded = parseListValue(getField("notIncluded"));
    const notSuitableFor = parseListValue(getField("notSuitableFor"));
    const knowBeforeYouGo = parseListValue(getField("knowBeforeYouGo"));

    const pricing = buildPricingPayload(
      parseJsonValue(getField("pricing"), {}),
      pricePerPerson,
      currency
    );
    const flashDeal = buildFlashDealPayload(
      parseJsonValue(getField("flashDeal"), null),
      pricePerPerson
    );
    const itinerary = buildItineraryPayload(parseJsonValue(getField("itinerary"), []));
    const faqs = buildFaqsPayload(parseJsonValue(getField("faqs"), []));
    const bookingConfig = buildBookingConfigPayload(
      parseJsonValue(getField("bookingConfig"), null)
    );

    const created = await activityModel.create({
      data: {
        slug,
        title,
        imageUrl: finalImageUrl,
        category,
        freeCancellation,
        cancellationNote,
        locationLabel,
        duration,
        pricePerPerson,
        currency,
        pricing,
        flashDeal,
        overview,
        highlights,
        itinerary,
        included,
        notIncluded,
        ticketType,
        notSuitableFor,
        knowBeforeYouGo,
        pickupNote,
        faqs,
        bookingConfig,
      },
    });

    revalidatePath("/activities");
    revalidatePath("/flash-deals");
    revalidatePath(`/activities/${slug}`);

    return NextResponse.json(mapDbActivityToActivityData(created), { status: 201 });
  } catch (error) {
    return handleError(error, "creating");
  }
}

// PUT /api/activities?id=...
export async function PUT(request: NextRequest) {
  try {
    const auth = await requireAdmin(request);
    if (auth.error) return auth.error;

    const activityModel = getActivityModel();
    if (!activityModel) return stalePrismaResponse();

    const { searchParams } = new URL(request.url);
    const parsed = await parseRequestBody(request);
    const getField = (key: string): unknown =>
      parsed.isJson ? parsed.data?.[key] : parsed.formData.get(key);

    const id = searchParams.get("id") || String(getField("id") || "").trim();
    if (!id) {
      return NextResponse.json({ error: "Activity ID is required" }, { status: 400 });
    }

    const existing = await activityModel.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Activity not found" }, { status: 404 });
    }

    const title = String(getField("title") ?? existing.title).trim();
    const rawSlug = String(getField("slug") ?? existing.slug).trim();
    const slug = normalizeActivitySlug(rawSlug);

    if (!title || !slug) {
      return NextResponse.json({ error: "Title and slug are required" }, { status: 400 });
    }

    if (slug !== existing.slug) {
      const slugConflict = await activityModel.findUnique({ where: { slug } });
      if (slugConflict && slugConflict.id !== id) {
        return NextResponse.json(
          { error: `Another activity already uses slug "${slug}"` },
          { status: 409 }
        );
      }
    }

    const category = String(getField("category") ?? existing.category).trim();
    const locationLabel = String(getField("locationLabel") ?? existing.locationLabel).trim();
    const duration = String(getField("duration") ?? existing.duration).trim();
    const currency = String(getField("currency") ?? existing.currency ?? "$").trim() || "$";

    const priceRaw = getField("pricePerPerson");
    const pricePerPerson =
      priceRaw !== null && priceRaw !== undefined && priceRaw !== ""
        ? Number(priceRaw)
        : Number(existing.pricePerPerson);

    if (Number.isNaN(pricePerPerson) || pricePerPerson < 0) {
      return NextResponse.json(
        { error: "Price per person must be a valid non-negative number" },
        { status: 400 }
      );
    }

    let finalImageUrl = String(getField("imageUrl") ?? existing.imageUrl ?? "").trim();
    if (parsed.imageFile && parsed.imageFile.size > 0) {
      try {
        finalImageUrl = await uploadImageFile(parsed.imageFile);
      } catch (uploadError) {
        console.error("Cloudinary upload failed for activity update:", uploadError);
        return NextResponse.json({ error: "Image upload failed" }, { status: 500 });
      }
    }

    if (!finalImageUrl) {
      return NextResponse.json({ error: "Cover image is required" }, { status: 400 });
    }

    const freeCancellationRaw = getField("freeCancellation");
    const freeCancellation =
      freeCancellationRaw !== null && freeCancellationRaw !== undefined
        ? typeof freeCancellationRaw === "boolean"
          ? freeCancellationRaw
          : String(freeCancellationRaw) === "true"
        : existing.freeCancellation;

    const cancellationNoteRaw = getField("cancellationNote");
    const cancellationNote =
      cancellationNoteRaw !== null && cancellationNoteRaw !== undefined
        ? toOptionalString(cancellationNoteRaw)
        : existing.cancellationNote;

    const ticketTypeRaw = getField("ticketType");
    const ticketType =
      ticketTypeRaw !== null && ticketTypeRaw !== undefined
        ? String(ticketTypeRaw).trim() || existing.ticketType
        : existing.ticketType;

    const pickupNoteRaw = getField("pickupNote");
    const pickupNote =
      pickupNoteRaw !== null && pickupNoteRaw !== undefined
        ? String(pickupNoteRaw).trim()
        : existing.pickupNote;

    const overviewRaw = getField("overview");
    const overview =
      overviewRaw !== null && overviewRaw !== undefined
        ? parseListValue(overviewRaw)
        : existing.overview;

    const highlightsRaw = getField("highlights");
    const highlights =
      highlightsRaw !== null && highlightsRaw !== undefined
        ? parseListValue(highlightsRaw)
        : existing.highlights;

    const includedRaw = getField("included");
    const included =
      includedRaw !== null && includedRaw !== undefined
        ? parseListValue(includedRaw)
        : existing.included;

    const notIncludedRaw = getField("notIncluded");
    const notIncluded =
      notIncludedRaw !== null && notIncludedRaw !== undefined
        ? parseListValue(notIncludedRaw)
        : existing.notIncluded;

    const notSuitableForRaw = getField("notSuitableFor");
    const notSuitableFor =
      notSuitableForRaw !== null && notSuitableForRaw !== undefined
        ? parseListValue(notSuitableForRaw)
        : existing.notSuitableFor;

    const knowBeforeYouGoRaw = getField("knowBeforeYouGo");
    const knowBeforeYouGo =
      knowBeforeYouGoRaw !== null && knowBeforeYouGoRaw !== undefined
        ? parseListValue(knowBeforeYouGoRaw)
        : existing.knowBeforeYouGo;

    const pricingRaw = getField("pricing");
    const pricing =
      pricingRaw !== null && pricingRaw !== undefined
        ? buildPricingPayload(parseJsonValue(pricingRaw, {}), pricePerPerson, currency)
        : existing.pricing;

    const flashDealRaw = getField("flashDeal");
    const flashDeal =
      flashDealRaw !== null && flashDealRaw !== undefined
        ? buildFlashDealPayload(parseJsonValue(flashDealRaw, null), pricePerPerson)
        : existing.flashDeal;

    const itineraryRaw = getField("itinerary");
    const itinerary =
      itineraryRaw !== null && itineraryRaw !== undefined
        ? buildItineraryPayload(parseJsonValue(itineraryRaw, []))
        : existing.itinerary;

    const faqsRaw = getField("faqs");
    const faqs =
      faqsRaw !== null && faqsRaw !== undefined
        ? buildFaqsPayload(parseJsonValue(faqsRaw, []))
        : existing.faqs;

    const bookingConfigRaw = getField("bookingConfig");
    const bookingConfig =
      bookingConfigRaw !== null && bookingConfigRaw !== undefined
        ? buildBookingConfigPayload(parseJsonValue(bookingConfigRaw, null))
        : existing.bookingConfig;

    const updated = await activityModel.update({
      where: { id },
      data: {
        slug,
        title,
        imageUrl: finalImageUrl,
        category,
        freeCancellation,
        cancellationNote,
        locationLabel,
        duration,
        pricePerPerson,
        currency,
        pricing,
        flashDeal,
        overview,
        highlights,
        itinerary,
        included,
        notIncluded,
        ticketType,
        notSuitableFor,
        knowBeforeYouGo,
        pickupNote,
        faqs,
        bookingConfig,
      },
    });

    revalidatePath("/activities");
    revalidatePath("/flash-deals");
    revalidatePath(`/activities/${slug}`);
    if (existing.slug && existing.slug !== slug) {
      revalidatePath(`/activities/${existing.slug}`);
    }

    return NextResponse.json(mapDbActivityToActivityData(updated));
  } catch (error) {
    return handleError(error, "updating");
  }
}

// DELETE /api/activities?id=...
export async function DELETE(request: NextRequest) {
  try {
    const auth = await requireAdmin(request);
    if (auth.error) return auth.error;

    const activityModel = getActivityModel();
    if (!activityModel) return stalePrismaResponse();

    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "Activity ID is required" }, { status: 400 });
    }

    const existing = await activityModel.findUnique({
      where: { id },
      select: { id: true, slug: true },
    });

    if (!existing) {
      return NextResponse.json({ error: "Activity not found" }, { status: 404 });
    }

    await activityModel.delete({ where: { id } });

    revalidatePath("/activities");
    revalidatePath("/flash-deals");
    revalidatePath(`/activities/${existing.slug}`);

    return NextResponse.json({ message: "Activity deleted successfully" }, { status: 200 });
  } catch (error) {
    return handleError(error, "deleting");
  }
}

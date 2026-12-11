# Activities & Flash Deals Module

This guide explains how **Activities** (`/activities`, `/activities/[slug]`), **Flash Deals** (`/flash-deals`), and the **Admin Activities Panel** (`/admin/activities`) work end-to-end with MongoDB and Prisma.

---

## 1. Architecture & Data Flow

All activity data lives in MongoDB (`Activity` collection) and is rendered dynamically on every request (`export const dynamic = "force-dynamic"`).

```text
Admin Panel (/admin/activities)
   │  Create / Update / Delete (multipart/form-data or JSON)
   ▼
API Route (/api/activities)  ──► Cloudinary (if image file uploaded)
   │
   ├──► MongoDB (`Activity` collection via Prisma)
   └──► revalidatePath("/activities", "/flash-deals", "/activities/[slug]")
          │
          ▼
Public Server Pages (`force-dynamic`)
   ├── /activities        ──► getActivitiesFromDb()           ──► ActivitiesClient
   ├── /activities/[slug] ──► getActivityBySlugFromDb(slug)   ──► ActivityDetails + BookingActivityForm
   └── /flash-deals       ──► getFlashDealActivitiesFromDb()  ──► FlashDealsClient
```

---

## 2. Folder & File Structure

```text
prisma/
└── schema.prisma                         # `Activity` model + embedded composite types

src/
├── types/
│   └── activity.ts                       # TypeScript interfaces (`ActivityData`, pricing, flash deals, etc.)
│
├── lib/
│   ├── prisma.ts                         # Prisma client singleton + `getActivePrisma()` dev-reload helper
│   ├── activity-helpers.ts               # Pure helpers shared by client & server (pricing, countdowns, slugify)
│   └── activities.ts                     # Server-only MongoDB queries (`getActivitiesFromDb`, etc.)
│
├── app/
│   ├── activities/
│   │   ├── page.tsx                      # Public activities listing (Server Component, force-dynamic)
│   │   └── [slug]/
│   │       └── page.tsx                  # Public activity detail page + dynamic metadata
│   ├── flash-deals/
│   │   └── page.tsx                      # Public active flash deals page (Server Component, force-dynamic)
│   ├── admin/
│   │   └── activities/
│   │       └── page.tsx                  # Admin activities management page
│   ├── api/
│   │   └── activities/
│   │       └── route.ts                  # GET / POST / PUT / DELETE handlers
│   └── sitemap.ts                        # Includes `/activities`, `/flash-deals`, and `/activities/[slug]`
│
└── components/
    ├── activities/
    │   ├── ActivitiesClient.tsx          # Search, filters, card grid, and SEO FAQs
    │   ├── ActivityCard.tsx              # Activity preview card + live flash deal badge/timer
    │   ├── ActivityDetails.tsx           # Tabbed detail view (Overview, Itinerary, Included, FAQs)
    │   ├── ActivityFilters.tsx           # Category, max price, duration, and free-cancellation filters
    │   ├── ActivitySearchBar.tsx         # Live dropdown search (falls back to `/api/activities` if no prop)
    │   ├── BookingActivityForm.tsx       # Tiered or per-person price calculator & booking preparation form
    │   ├── FlashDealCard.tsx             # Flash deal card with live countdown and spots left
    │   └── FlashDealsClient.tsx          # Hero countdown + active flash deal filtering
    └── admin/
        ├── AdminLayout.tsx               # Admin sidebar navigation (includes "Activities & Flash Deals")
        └── AddActivity.tsx               # Full Admin CRUD form + existing DB activities list
```

---

## 3. Database Model (`prisma/schema.prisma`)

The `Activity` collection uses MongoDB embedded composite types:

| Field | Type | Purpose |
| --- | --- | --- |
| `id` | `ObjectId` | Primary key (`_id`) |
| `slug` | `String @unique` | URL slug for `/activities/[slug]` |
| `title`, `category`, `locationLabel`, `duration` | `String` | Core display & filter fields |
| `imageUrl` | `String` | Cover image (Cloudinary URL or direct URL) |
| `freeCancellation`, `cancellationNote` | `Boolean`, `String?` | Cancellation policy badge & note |
| `pricePerPerson`, `currency` | `Float`, `String` | Base display price per person |
| `pricing` | `ActivityPricing` | `mode`: `"per-person"` or `"tiered"` (`adultPrice`, `childPrice`, `infantPrice`, `minimumTotal`) |
| `flashDeal` | `ActivityFlashDeal?` | `enabled`, `endsAt` (ISO string), `discountPercent`, `flashPricePerPerson`, `spotsLeft`, `badgeLabel` |
| `overview`, `highlights`, `included`, `notIncluded`, `notSuitableFor`, `knowBeforeYouGo` | `String[]` | Multi-item lists & overview paragraphs |
| `itinerary` | `ActivityItineraryStep[]` | `{ step, title, duration, description? }` |
| `faqs` | `ActivityFaq[]` | `{ question, answer }` |
| `bookingConfig` | `ActivityBookingConfig?` | Optional overrides for guest defaults, limits, labels, and placeholders |
| `ticketType`, `pickupNote` | `String` | Ticket delivery info & pickup instructions |

---

## 4. API Reference (`/api/activities`)

Implemented in `src/app/api/activities/route.ts`:

- **`GET /api/activities`**: Returns all activities ordered by `createdAt` descending.
  - `?id=<objectId>` — Fetch single activity by ID.
  - `?slug=<slug>` — Fetch single activity by slug (with normalized fallback).
  - `?flashDeals=true` — Returns only activities with `flashDeal.enabled === true` and `endsAt > now`.
- **`POST /api/activities`** *(Admin JWT required via `admin_token` cookie or `Authorization: Bearer` header)*:
  - Accepts `multipart/form-data` (supports uploading `image` file to Cloudinary folder `activities` or passing `imageUrl`) or `application/json`.
  - Validates required fields and unique `slug`.
- **`PUT /api/activities?id=<objectId>`** *(Admin JWT required)*:
  - Updates an existing activity and revalidates `/activities`, `/flash-deals`, and old/new `/activities/[slug]` paths.
- **`DELETE /api/activities?id=<objectId>`** *(Admin JWT required)*:
  - Deletes an activity and revalidates public pages.

---

## 5. How Flash Deals Work

1. In `/admin/activities`, enable **Enable Flash Deal** on an activity and set:
   - **Deal Ends At** (converted to an ISO 8601 UTC timestamp on save)
   - **Discount (%)** (auto-calculates a suggested **Flash Price / Person**, still editable)
   - **Spots Left** and **Flash Badge Label**
2. Any activity with `flashDeal.enabled === true` and an `endsAt` timestamp in the future:
   - Appears automatically on **`/flash-deals`** with a live countdown (`FlashDealsClient` & `FlashDealCard`).
   - Shows the discounted flash price, `%` savings badge, and live timer on **`/activities`** (`ActivityCard`) and **`/activities/[slug]`** (`ActivityDetails` & `BookingActivityForm`).
3. Once `endsAt` passes, the countdown expires live in the browser, the item drops out of `/flash-deals`, and pricing falls back to the standard rate.

---

## 6. Common Commands

```bash
# Sync Prisma schema changes to MongoDB & regenerate Prisma Client
npx prisma generate
npx prisma db push

# Run TypeScript check and ESLint
npx tsc --noEmit
npm run lint

# Build for production
npm run build
```

> **Note during local dev (`npm run dev`)**: If you edit `prisma/schema.prisma` and run `npx prisma generate` while the Next.js dev server is already running, restart `npm run dev` if the running process still holds an older Prisma Client instance in memory.

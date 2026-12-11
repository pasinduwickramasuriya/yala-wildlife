"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  Plus,
  Trash2,
  Edit3,
  X,
  Compass,
  Check,
  Info,
  Flame,
  ExternalLink,
  ChevronDown,
} from "lucide-react";
import type {
  ActivityData,
  ActivityFaq,
  ActivityItineraryStep,
  ActivityPricingMode,
} from "@/types/activity";

function slugify(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function isoToLocalDatetime(iso?: string): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

function localDatetimeToIso(localVal: string): string {
  if (!localVal) return "";
  const d = new Date(localVal);
  if (Number.isNaN(d.getTime())) return localVal;
  return d.toISOString();
}

const INITIAL_FORM_STATE = {
  title: "",
  slug: "",
  category: "Wildlife & Safari",
  locationLabel: "",
  duration: "",
  imageUrl: "",
  freeCancellation: true,
  cancellationNote: "Free cancellation up to 24h before",
  ticketType: "Mobile ticket — Show your phone — no printing needed",
  pickupNote: "Hotel pickup is available in select areas — check your address below.",
  currency: "$",
  pricePerPerson: "",
  pricingMode: "per-person" as ActivityPricingMode,
  perPersonPrice: "",
  adultPrice: "",
  childPrice: "",
  childAgeLabel: "3 yo to 11 yo",
  infantPrice: "0",
  infantAgeLabel: "Under 3 yo",
  minimumTotal: "",
  flashEnabled: false,
  flashEndsAt: "",
  flashDiscountPercent: "",
  flashPricePerPerson: "",
  flashSpotsLeft: "4",
  flashBadgeLabel: "Flash Deal",
  overview: "",
  highlights: "",
  included: "",
  notIncluded: "",
  notSuitableFor: "",
  knowBeforeYouGo: "",
  // Optional booking form overrides
  dateLabel: "",
  defaultGuests: "",
  defaultAdults: "",
  defaultChildren: "",
  defaultInfants: "",
  minAdults: "",
  minGuests: "",
  maxGuests: "",
  instantConfirmationText: "",
  submitLabel: "",
  namePlaceholder: "",
  emailPlaceholder: "",
  phonePlaceholder: "",
  pickupPlaceholder: "",
};

export default function AddActivity() {
  const [activities, setActivities] = useState<ActivityData[]>([]);
  const [formData, setFormData] = useState(INITIAL_FORM_STATE);
  const [itinerary, setItinerary] = useState<ActivityItineraryStep[]>([]);
  const [faqs, setFaqs] = useState<ActivityFaq[]>([]);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [editId, setEditId] = useState<string | null>(null);
  const [showBookingConfig, setShowBookingConfig] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const fetchActivities = useCallback(async () => {
    try {
      const res = await fetch("/api/activities", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) {
        setError(data.details || data.error || "Failed to fetch activities");
        return;
      }
      setActivities(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to fetch activities");
    }
  }, []);

  useEffect(() => {
    fetchActivities();
  }, [fetchActivities]);

  const resetForm = () => {
    setFormData(INITIAL_FORM_STATE);
    setItinerary([]);
    setFaqs([]);
    setImageFile(null);
    setEditId(null);
  };

  const handleTitleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const title = e.target.value;
    setFormData((prev) => ({
      ...prev,
      title,
      slug: editId ? prev.slug : slugify(title),
    }));
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    setImageFile(file);
    if (file) {
      setFormData((prev) => ({ ...prev, imageUrl: "" }));
    }
  };

  const handleDiscountChange = (discountVal: string) => {
    const base = parseFloat(formData.pricePerPerson);
    const pct = parseFloat(discountVal);
    let computedFlashPrice = formData.flashPricePerPerson;
    if (!Number.isNaN(base) && base > 0 && !Number.isNaN(pct) && pct >= 0 && pct <= 100) {
      computedFlashPrice = (base * (1 - pct / 100)).toFixed(2);
    }
    setFormData((prev) => ({
      ...prev,
      flashDiscountPercent: discountVal,
      flashPricePerPerson: computedFlashPrice,
    }));
  };

  const addItineraryStep = () => {
    setItinerary((prev) => [
      ...prev,
      { step: prev.length + 1, title: "", duration: "", description: "" },
    ]);
  };

  const removeItineraryStep = (index: number) => {
    setItinerary((prev) =>
      prev
        .filter((_, i) => i !== index)
        .map((item, idx) => ({ ...item, step: idx + 1 }))
    );
  };

  const handleItineraryChange = (
    index: number,
    field: keyof ActivityItineraryStep,
    value: string
  ) => {
    setItinerary((prev) => {
      const copy = [...prev];
      copy[index] = {
        ...copy[index],
        [field]: field === "step" ? parseInt(value, 10) || index + 1 : value,
      };
      return copy;
    });
  };

  const addFaq = () => {
    setFaqs((prev) => [...prev, { question: "", answer: "" }]);
  };

  const removeFaq = (index: number) => {
    setFaqs((prev) => prev.filter((_, i) => i !== index));
  };

  const handleFaqChange = (index: number, field: keyof ActivityFaq, value: string) => {
    setFaqs((prev) => {
      const copy = [...prev];
      copy[index] = { ...copy[index], [field]: value };
      return copy;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setLoading(true);

    try {
      const basePrice = parseFloat(formData.pricePerPerson || "0");
      if (Number.isNaN(basePrice) || basePrice < 0) {
        throw new Error("Please enter a valid starting price per person.");
      }

      if (!imageFile && !formData.imageUrl.trim() && !editId) {
        throw new Error("Please choose a cover image file or provide an image URL.");
      }

      if (formData.flashEnabled && !formData.flashEndsAt) {
        throw new Error("Please set an expiration date & time for the flash deal.");
      }

      const pricing =
        formData.pricingMode === "tiered"
          ? {
              mode: "tiered",
              currency: formData.currency || "$",
              adultPrice: parseFloat(formData.adultPrice || formData.pricePerPerson || "0"),
              childPrice: parseFloat(formData.childPrice || "0"),
              childAgeLabel: formData.childAgeLabel || "3 yo to 11 yo",
              infantPrice: parseFloat(formData.infantPrice || "0"),
              infantAgeLabel: formData.infantAgeLabel || "Under 3 yo",
              minimumTotal: formData.minimumTotal ? parseFloat(formData.minimumTotal) : undefined,
            }
          : {
              mode: "per-person",
              currency: formData.currency || "$",
              perPersonPrice: parseFloat(
                formData.perPersonPrice || formData.pricePerPerson || "0"
              ),
              minimumTotal: formData.minimumTotal ? parseFloat(formData.minimumTotal) : undefined,
            };

      const flashDeal = formData.flashEnabled
        ? {
            enabled: true,
            endsAt: localDatetimeToIso(formData.flashEndsAt),
            discountPercent: parseFloat(formData.flashDiscountPercent || "0"),
            flashPricePerPerson: parseFloat(
              formData.flashPricePerPerson || formData.pricePerPerson || "0"
            ),
            spotsLeft: parseInt(formData.flashSpotsLeft || "1", 10),
            badgeLabel: formData.flashBadgeLabel || "Flash Deal",
          }
        : {
            enabled: false,
            endsAt: formData.flashEndsAt ? localDatetimeToIso(formData.flashEndsAt) : "",
            discountPercent: parseFloat(formData.flashDiscountPercent || "0"),
            flashPricePerPerson: parseFloat(
              formData.flashPricePerPerson || formData.pricePerPerson || "0"
            ),
            spotsLeft: parseInt(formData.flashSpotsLeft || "0", 10),
            badgeLabel: formData.flashBadgeLabel || "Flash Deal",
          };

      const bookingConfig = {
        defaultGuests: formData.defaultGuests ? parseInt(formData.defaultGuests, 10) : undefined,
        defaultAdults: formData.defaultAdults ? parseInt(formData.defaultAdults, 10) : undefined,
        defaultChildren: formData.defaultChildren
          ? parseInt(formData.defaultChildren, 10)
          : undefined,
        defaultInfants: formData.defaultInfants ? parseInt(formData.defaultInfants, 10) : undefined,
        minAdults: formData.minAdults ? parseInt(formData.minAdults, 10) : undefined,
        minGuests: formData.minGuests ? parseInt(formData.minGuests, 10) : undefined,
        maxGuests: formData.maxGuests ? parseInt(formData.maxGuests, 10) : undefined,
        dateLabel: formData.dateLabel.trim() || undefined,
        namePlaceholder: formData.namePlaceholder.trim() || undefined,
        emailPlaceholder: formData.emailPlaceholder.trim() || undefined,
        phonePlaceholder: formData.phonePlaceholder.trim() || undefined,
        pickupPlaceholder: formData.pickupPlaceholder.trim() || undefined,
        instantConfirmationText: formData.instantConfirmationText.trim() || undefined,
        submitLabel: formData.submitLabel.trim() || undefined,
      };

      const bodyData = new FormData();
      bodyData.append("title", formData.title);
      bodyData.append("slug", formData.slug);
      bodyData.append("category", formData.category);
      bodyData.append("locationLabel", formData.locationLabel);
      bodyData.append("duration", formData.duration);
      bodyData.append("freeCancellation", String(formData.freeCancellation));
      bodyData.append("cancellationNote", formData.cancellationNote);
      bodyData.append("ticketType", formData.ticketType);
      bodyData.append("pickupNote", formData.pickupNote);
      bodyData.append("currency", formData.currency || "$");
      bodyData.append("pricePerPerson", String(basePrice));
      bodyData.append("pricing", JSON.stringify(pricing));
      bodyData.append("flashDeal", JSON.stringify(flashDeal));
      bodyData.append("overview", formData.overview);
      bodyData.append("highlights", formData.highlights);
      bodyData.append("included", formData.included);
      bodyData.append("notIncluded", formData.notIncluded);
      bodyData.append("notSuitableFor", formData.notSuitableFor);
      bodyData.append("knowBeforeYouGo", formData.knowBeforeYouGo);
      bodyData.append("itinerary", JSON.stringify(itinerary));
      bodyData.append("faqs", JSON.stringify(faqs));
      bodyData.append("bookingConfig", JSON.stringify(bookingConfig));

      if (imageFile) {
        bodyData.append("image", imageFile);
      } else if (formData.imageUrl.trim()) {
        bodyData.append("imageUrl", formData.imageUrl.trim());
      }

      const url = editId ? `/api/activities?id=${editId}` : "/api/activities";
      const method = editId ? "PUT" : "POST";

      const res = await fetch(url, { method, body: bodyData });
      const text = await res.text();
      const data = text ? JSON.parse(text) : {};

      if (!res.ok) {
        throw new Error(data.details || data.error || `Request failed with code ${res.status}`);
      }

      setSuccess(`Activity ${editId ? "updated" : "created"} successfully!`);
      resetForm();
      await fetchActivities();
    } catch (err) {
      console.error(err);
      setError(err instanceof Error ? err.message : "An error occurred while saving activity");
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (activity: ActivityData) => {
    if (!activity.id) return;
    setError(null);
    setSuccess(null);
    setEditId(activity.id);

    const isTiered = activity.pricing?.mode === "tiered";
    const bc = activity.bookingConfig || {};

    setFormData({
      title: activity.title || "",
      slug: activity.slug || "",
      category: activity.category || "Wildlife & Safari",
      locationLabel: activity.locationLabel || "",
      duration: activity.duration || "",
      imageUrl: activity.imageUrl || "",
      freeCancellation: Boolean(activity.freeCancellation),
      cancellationNote: activity.cancellationNote || "Free cancellation up to 24h before",
      ticketType:
        activity.ticketType || "Mobile ticket — Show your phone — no printing needed",
      pickupNote: activity.pickupNote || "",
      currency: activity.currency || "$",
      pricePerPerson: String(activity.pricePerPerson ?? ""),
      pricingMode: isTiered ? "tiered" : "per-person",
      perPersonPrice:
        activity.pricing?.mode === "per-person"
          ? String(activity.pricing.perPersonPrice ?? activity.pricePerPerson ?? "")
          : String(activity.pricePerPerson ?? ""),
      adultPrice:
        activity.pricing?.mode === "tiered"
          ? String(activity.pricing.adultPrice ?? activity.pricePerPerson ?? "")
          : "",
      childPrice:
        activity.pricing?.mode === "tiered" ? String(activity.pricing.childPrice ?? 0) : "",
      childAgeLabel:
        activity.pricing?.mode === "tiered"
          ? activity.pricing.childAgeLabel || "3 yo to 11 yo"
          : "3 yo to 11 yo",
      infantPrice:
        activity.pricing?.mode === "tiered" ? String(activity.pricing.infantPrice ?? 0) : "0",
      infantAgeLabel:
        activity.pricing?.mode === "tiered"
          ? activity.pricing.infantAgeLabel || "Under 3 yo"
          : "Under 3 yo",
      minimumTotal:
        activity.pricing?.minimumTotal !== undefined
          ? String(activity.pricing.minimumTotal)
          : "",
      flashEnabled: Boolean(activity.flashDeal?.enabled),
      flashEndsAt: isoToLocalDatetime(activity.flashDeal?.endsAt),
      flashDiscountPercent:
        activity.flashDeal?.discountPercent !== undefined
          ? String(activity.flashDeal.discountPercent)
          : "",
      flashPricePerPerson:
        activity.flashDeal?.flashPricePerPerson !== undefined
          ? String(activity.flashDeal.flashPricePerPerson)
          : "",
      flashSpotsLeft:
        activity.flashDeal?.spotsLeft !== undefined ? String(activity.flashDeal.spotsLeft) : "4",
      flashBadgeLabel: activity.flashDeal?.badgeLabel || "Flash Deal",
      overview: (activity.overview || []).join("\n"),
      highlights: (activity.highlights || []).join("\n"),
      included: (activity.included || []).join("\n"),
      notIncluded: (activity.notIncluded || []).join("\n"),
      notSuitableFor: (activity.notSuitableFor || []).join("\n"),
      knowBeforeYouGo: (activity.knowBeforeYouGo || []).join("\n"),
      dateLabel: bc.dateLabel || "",
      defaultGuests: bc.defaultGuests !== undefined ? String(bc.defaultGuests) : "",
      defaultAdults: bc.defaultAdults !== undefined ? String(bc.defaultAdults) : "",
      defaultChildren: bc.defaultChildren !== undefined ? String(bc.defaultChildren) : "",
      defaultInfants: bc.defaultInfants !== undefined ? String(bc.defaultInfants) : "",
      minAdults: bc.minAdults !== undefined ? String(bc.minAdults) : "",
      minGuests: bc.minGuests !== undefined ? String(bc.minGuests) : "",
      maxGuests: bc.maxGuests !== undefined ? String(bc.maxGuests) : "",
      instantConfirmationText: bc.instantConfirmationText || "",
      submitLabel: bc.submitLabel || "",
      namePlaceholder: bc.namePlaceholder || "",
      emailPlaceholder: bc.emailPlaceholder || "",
      phonePlaceholder: bc.phonePlaceholder || "",
      pickupPlaceholder: bc.pickupPlaceholder || "",
    });

    setItinerary(activity.itinerary || []);
    setFaqs(activity.faqs || []);
    setImageFile(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDelete = async (id?: string) => {
    if (!id) return;
    if (!confirm("Are you sure you want to delete this activity?")) return;
    setError(null);
    setSuccess(null);

    try {
      const res = await fetch(`/api/activities?id=${id}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.details || data.error || "Delete failed");

      setSuccess("Activity deleted successfully!");
      setActivities((prev) => prev.filter((item) => item.id !== id));
      if (editId === id) {
        resetForm();
      }
    } catch (err) {
      console.error(err);
      setError(err instanceof Error ? err.message : "Delete failed");
    }
  };

  return (
    <div className="p-2 md:p-6 max-w-6xl mx-auto space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between border-b border-border pb-6 gap-4">
        <div>
          <h1 className="text-3xl font-black uppercase text-white tracking-tighter flex items-center gap-2">
            <Compass className="w-8 h-8 text-[#00ff00]" />
            Manage Activities &amp; Flash Deals
          </h1>
          <p className="text-sm text-muted-foreground uppercase tracking-widest font-semibold mt-1">
            Dynamic Database Control for /activities and /flash-deals
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {editId && (
            <button
              type="button"
              onClick={() => {
                resetForm();
                setSuccess(null);
              }}
              className="flex items-center gap-2 bg-destructive/15 text-destructive border border-destructive/20 px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider hover:bg-destructive/20 transition-all"
            >
              <X className="w-4 h-4" /> Cancel Edit Mode
            </button>
          )}
        </div>
      </div>

      {/* Feedback */}
      {error && (
        <div className="bg-rose-500/10 border border-rose-500/20 text-rose-500 p-4 rounded-2xl text-xs font-bold uppercase tracking-wider flex items-center gap-2">
          <Info className="w-5 h-5 flex-shrink-0" /> {error}
        </div>
      )}
      {success && (
        <div className="bg-[#00ff00]/10 border border-[#00ff00]/20 text-[#00ff00] p-4 rounded-2xl text-xs font-bold uppercase tracking-wider flex items-center gap-2">
          <Check className="w-5 h-5 flex-shrink-0" /> {success}
        </div>
      )}

      {/* Main Form */}
      <form
        onSubmit={handleSubmit}
        className="grid grid-cols-1 lg:grid-cols-3 gap-8"
        encType="multipart/form-data"
      >
        {/* LEFT 2 COLUMNS */}
        <div className="lg:col-span-2 space-y-6">
          {/* 1. Core Details */}
          <div className="bg-card border border-border p-6 rounded-3xl space-y-4 shadow-xl">
            <h2 className="text-lg font-black uppercase tracking-tight text-white pb-3 border-b border-border">
              1. Activity Specifications
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-1">
                  Activity Title *
                </label>
                <input
                  type="text"
                  required
                  value={formData.title}
                  onChange={handleTitleChange}
                  className="w-full bg-background border border-border rounded-xl p-3 text-sm text-white focus:outline-none focus:border-[#00ff00]/50"
                  placeholder="e.g., From Mirissa: Yala Safari & Drop to Ella"
                />
              </div>

              <div>
                <label className="block text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-1">
                  URL Slug *
                </label>
                <input
                  type="text"
                  required
                  value={formData.slug}
                  onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
                  className="w-full bg-background border border-border rounded-xl p-3 text-sm text-white focus:outline-none focus:border-[#00ff00]/50"
                  placeholder="e.g., yala-safari-drop-ella"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-1">
                  Category *
                </label>
                <input
                  type="text"
                  required
                  value={formData.category}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  className="w-full bg-background border border-border rounded-xl p-3 text-sm text-white focus:outline-none focus:border-[#00ff00]/50"
                  placeholder="Wildlife & Safari"
                />
              </div>

              <div>
                <label className="block text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-1">
                  Location Label *
                </label>
                <input
                  type="text"
                  required
                  value={formData.locationLabel}
                  onChange={(e) => setFormData({ ...formData, locationLabel: e.target.value })}
                  className="w-full bg-background border border-border rounded-xl p-3 text-sm text-white focus:outline-none focus:border-[#00ff00]/50"
                  placeholder="e.g., Tissamaharama, Sri Lanka"
                />
              </div>

              <div>
                <label className="block text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-1">
                  Duration Label *
                </label>
                <input
                  type="text"
                  required
                  value={formData.duration}
                  onChange={(e) => setFormData({ ...formData, duration: e.target.value })}
                  className="w-full bg-background border border-border rounded-xl p-3 text-sm text-white focus:outline-none focus:border-[#00ff00]/50"
                  placeholder="e.g., 4–5 hours or 8–11 hours"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-1">
                  Ticket Type
                </label>
                <input
                  type="text"
                  value={formData.ticketType}
                  onChange={(e) => setFormData({ ...formData, ticketType: e.target.value })}
                  className="w-full bg-background border border-border rounded-xl p-3 text-sm text-white focus:outline-none focus:border-[#00ff00]/50"
                  placeholder="Mobile ticket — Show your phone"
                />
              </div>

              <div>
                <label className="block text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-1">
                  Pickup Note
                </label>
                <input
                  type="text"
                  value={formData.pickupNote}
                  onChange={(e) => setFormData({ ...formData, pickupNote: e.target.value })}
                  className="w-full bg-background border border-border rounded-xl p-3 text-sm text-white focus:outline-none focus:border-[#00ff00]/50"
                  placeholder="Hotel pickup details..."
                />
              </div>
            </div>

            <div className="flex flex-col md:flex-row md:items-center gap-4 pt-2 bg-background/35 p-4 rounded-2xl border border-border/50">
              <div className="flex items-center gap-3">
                <input
                  id="freeCancellation"
                  type="checkbox"
                  checked={formData.freeCancellation}
                  onChange={(e) =>
                    setFormData({ ...formData, freeCancellation: e.target.checked })
                  }
                  className="w-4 h-4 text-[#00ff00] bg-background border-border rounded"
                />
                <label
                  htmlFor="freeCancellation"
                  className="text-xs font-black uppercase tracking-widest text-white cursor-pointer select-none"
                >
                  Free Cancellation Available
                </label>
              </div>
              {formData.freeCancellation && (
                <input
                  type="text"
                  value={formData.cancellationNote}
                  onChange={(e) =>
                    setFormData({ ...formData, cancellationNote: e.target.value })
                  }
                  className="flex-1 bg-background border border-border rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#00ff00]/50"
                  placeholder="Cancellation note (e.g., Free cancellation up to 24h before)"
                />
              )}
            </div>

            <div>
              <label className="block text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-1">
                Overview Paragraphs (One paragraph per line)
              </label>
              <textarea
                rows={5}
                value={formData.overview}
                onChange={(e) => setFormData({ ...formData, overview: e.target.value })}
                className="w-full bg-background border border-border rounded-xl p-3 text-sm text-white focus:outline-none focus:border-[#00ff00]/50"
                placeholder="Write each overview paragraph on a new line..."
              />
            </div>
          </div>

          {/* 2. Pricing & Flash Deal */}
          <div className="bg-card border border-border p-6 rounded-3xl space-y-5 shadow-xl">
            <h2 className="text-lg font-black uppercase tracking-tight text-white pb-3 border-b border-border">
              2. Pricing &amp; Flash Deal
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-1">
                  Currency Symbol
                </label>
                <input
                  type="text"
                  value={formData.currency}
                  onChange={(e) => setFormData({ ...formData, currency: e.target.value })}
                  className="w-full bg-background border border-border rounded-xl p-3 text-sm text-white focus:outline-none focus:border-[#00ff00]/50"
                  placeholder="$"
                />
              </div>

              <div>
                <label className="block text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-1">
                  Display Starting Price / Person *
                </label>
                <input
                  type="number"
                  required
                  min="0"
                  step="0.01"
                  value={formData.pricePerPerson}
                  onChange={(e) => setFormData({ ...formData, pricePerPerson: e.target.value })}
                  className="w-full bg-background border border-border rounded-xl p-3 text-sm text-white focus:outline-none focus:border-[#00ff00]/50"
                  placeholder="45.00"
                />
              </div>

              <div>
                <label className="block text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-1">
                  Pricing Mode
                </label>
                <select
                  value={formData.pricingMode}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      pricingMode: e.target.value as ActivityPricingMode,
                    })
                  }
                  className="w-full bg-background border border-border rounded-xl p-3 text-sm text-white focus:outline-none focus:border-[#00ff00]/50"
                >
                  <option value="per-person">Per Person (Flat Rate)</option>
                  <option value="tiered">Tiered (Adult / Child / Infant)</option>
                </select>
              </div>
            </div>

            {formData.pricingMode === "per-person" ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-background/40 p-4 rounded-2xl border border-border/50">
                <div>
                  <label className="block text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-1">
                    Per-Person Rate
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={formData.perPersonPrice}
                    onChange={(e) => setFormData({ ...formData, perPersonPrice: e.target.value })}
                    className="w-full bg-background border border-border rounded-xl p-2.5 text-sm text-white focus:outline-none focus:border-[#00ff00]/50"
                    placeholder="Defaults to starting price if blank"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-1">
                    Minimum Total (Optional)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={formData.minimumTotal}
                    onChange={(e) => setFormData({ ...formData, minimumTotal: e.target.value })}
                    className="w-full bg-background border border-border rounded-xl p-2.5 text-sm text-white focus:outline-none focus:border-[#00ff00]/50"
                    placeholder="Optional minimum order total"
                  />
                </div>
              </div>
            ) : (
              <div className="space-y-4 bg-background/40 p-4 rounded-2xl border border-border/50">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-1">
                      Adult Price
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={formData.adultPrice}
                      onChange={(e) => setFormData({ ...formData, adultPrice: e.target.value })}
                      className="w-full bg-background border border-border rounded-xl p-2.5 text-sm text-white"
                      placeholder="33.61"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-1">
                      Child Price
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={formData.childPrice}
                      onChange={(e) => setFormData({ ...formData, childPrice: e.target.value })}
                      className="w-full bg-background border border-border rounded-xl p-2.5 text-sm text-white"
                      placeholder="22.00"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-1">
                      Infant Price
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={formData.infantPrice}
                      onChange={(e) => setFormData({ ...formData, infantPrice: e.target.value })}
                      className="w-full bg-background border border-border rounded-xl p-2.5 text-sm text-white"
                      placeholder="0"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-1">
                      Child Age Label
                    </label>
                    <input
                      type="text"
                      value={formData.childAgeLabel}
                      onChange={(e) => setFormData({ ...formData, childAgeLabel: e.target.value })}
                      className="w-full bg-background border border-border rounded-xl p-2.5 text-xs text-white"
                      placeholder="3 yo to 11 yo"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-1">
                      Infant Age Label
                    </label>
                    <input
                      type="text"
                      value={formData.infantAgeLabel}
                      onChange={(e) => setFormData({ ...formData, infantAgeLabel: e.target.value })}
                      className="w-full bg-background border border-border rounded-xl p-2.5 text-xs text-white"
                      placeholder="Under 3 yo"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-1">
                      Minimum Total (Optional)
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={formData.minimumTotal}
                      onChange={(e) => setFormData({ ...formData, minimumTotal: e.target.value })}
                      className="w-full bg-background border border-border rounded-xl p-2.5 text-xs text-white"
                      placeholder="Optional"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Flash Deal Config */}
            <div className="bg-background/40 p-4 rounded-2xl border border-[#00ff00]/20 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <label
                  htmlFor="flashEnabled"
                  className="flex items-center gap-2 text-xs font-black uppercase tracking-widest text-[#00ff00] cursor-pointer select-none"
                >
                  <input
                    id="flashEnabled"
                    type="checkbox"
                    checked={formData.flashEnabled}
                    onChange={(e) =>
                      setFormData({ ...formData, flashEnabled: e.target.checked })
                    }
                    className="w-4 h-4 accent-[#00ff00]"
                  />
                  <Flame className="w-4 h-4" />
                  Enable Flash Deal (Show on /flash-deals with countdown)
                </label>
              </div>

              {formData.flashEnabled && (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 pt-2">
                  <div>
                    <label className="block text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-1">
                      Deal Ends At *
                    </label>
                    <input
                      type="datetime-local"
                      required={formData.flashEnabled}
                      value={formData.flashEndsAt}
                      onChange={(e) =>
                        setFormData({ ...formData, flashEndsAt: e.target.value })
                      }
                      className="w-full bg-background border border-border rounded-xl p-2.5 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-1">
                      Discount (%)
                    </label>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="1"
                      value={formData.flashDiscountPercent}
                      onChange={(e) => handleDiscountChange(e.target.value)}
                      className="w-full bg-background border border-border rounded-xl p-2.5 text-xs text-white"
                      placeholder="20"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-1">
                      Flash Price / Person
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={formData.flashPricePerPerson}
                      onChange={(e) =>
                        setFormData({ ...formData, flashPricePerPerson: e.target.value })
                      }
                      className="w-full bg-background border border-border rounded-xl p-2.5 text-xs text-white"
                      placeholder="26.89"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-1">
                      Spots Left
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={formData.flashSpotsLeft}
                      onChange={(e) =>
                        setFormData({ ...formData, flashSpotsLeft: e.target.value })
                      }
                      className="w-full bg-background border border-border rounded-xl p-2.5 text-xs text-white"
                      placeholder="3"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-1">
                      Flash Badge Label
                    </label>
                    <input
                      type="text"
                      value={formData.flashBadgeLabel}
                      onChange={(e) =>
                        setFormData({ ...formData, flashBadgeLabel: e.target.value })
                      }
                      className="w-full bg-background border border-border rounded-xl p-2.5 text-xs text-white"
                      placeholder="e.g., Sunrise Flash Deal"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* 3. Dynamic Itinerary Builder */}
          <div className="bg-card border border-border p-6 rounded-3xl space-y-5 shadow-xl">
            <div className="flex justify-between items-center pb-3 border-b border-border">
              <h2 className="text-lg font-black uppercase tracking-tight text-white">
                3. Activity Itinerary Steps
              </h2>
              <button
                type="button"
                onClick={addItineraryStep}
                className="flex items-center gap-1 bg-[#00ff00]/10 hover:bg-[#00ff00]/20 text-[#00ff00] border border-[#00ff00]/30 px-3.5 py-2 rounded-xl text-xs font-black uppercase tracking-wider"
              >
                <Plus className="w-4 h-4" /> Add Step
              </button>
            </div>

            {itinerary.length === 0 ? (
              <div className="text-center py-8 bg-background/20 rounded-2xl border border-dashed border-border space-y-2">
                <p className="text-xs uppercase tracking-widest font-black text-neutral-500">
                  No itinerary steps added yet.
                </p>
                <button
                  type="button"
                  onClick={addItineraryStep}
                  className="text-xs font-black uppercase tracking-widest text-[#00ff00] hover:underline"
                >
                  Click here to add Step 1
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {itinerary.map((stepItem, index) => (
                  <div
                    key={index}
                    className="bg-background/40 border border-border rounded-2xl p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2 flex-1">
                        <span className="flex items-center justify-center w-8 h-8 rounded-xl bg-[#00ff00]/15 text-[#00ff00] text-xs font-black">
                          #{stepItem.step}
                        </span>
                        <input
                          type="text"
                          required
                          value={stepItem.title}
                          onChange={(e) => handleItineraryChange(index, "title", e.target.value)}
                          className="flex-1 bg-background border border-border rounded-xl px-3 py-2 text-xs font-bold text-white"
                          placeholder="Step title (e.g., Pickup from your Hotel)"
                        />
                        <input
                          type="text"
                          required
                          value={stepItem.duration}
                          onChange={(e) =>
                            handleItineraryChange(index, "duration", e.target.value)
                          }
                          className="w-36 bg-background border border-border rounded-xl px-3 py-2 text-xs text-white"
                          placeholder="e.g., 2 - 3 Hour"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => removeItineraryStep(index)}
                        className="text-rose-500 hover:text-rose-400 p-2 bg-rose-500/10 border border-rose-500/20 rounded-xl"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <textarea
                      rows={2}
                      value={stepItem.description || ""}
                      onChange={(e) =>
                        handleItineraryChange(index, "description", e.target.value)
                      }
                      className="w-full bg-background border border-border rounded-xl p-2.5 text-xs text-white"
                      placeholder="Step description..."
                    />
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* 4. Dynamic FAQs Builder */}
          <div className="bg-card border border-border p-6 rounded-3xl space-y-5 shadow-xl">
            <div className="flex justify-between items-center pb-3 border-b border-border">
              <h2 className="text-lg font-black uppercase tracking-tight text-white">
                4. Activity FAQs
              </h2>
              <button
                type="button"
                onClick={addFaq}
                className="flex items-center gap-1 bg-[#00ff00]/10 hover:bg-[#00ff00]/20 text-[#00ff00] border border-[#00ff00]/30 px-3.5 py-2 rounded-xl text-xs font-black uppercase tracking-wider"
              >
                <Plus className="w-4 h-4" /> Add FAQ
              </button>
            </div>

            {faqs.length === 0 ? (
              <div className="text-center py-8 bg-background/20 rounded-2xl border border-dashed border-border space-y-2">
                <p className="text-xs uppercase tracking-widest font-black text-neutral-500">
                  No FAQs added yet.
                </p>
                <button
                  type="button"
                  onClick={addFaq}
                  className="text-xs font-black uppercase tracking-widest text-[#00ff00] hover:underline"
                >
                  Click here to add a FAQ
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {faqs.map((faq, index) => (
                  <div
                    key={index}
                    className="bg-background/40 border border-border rounded-2xl p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <input
                        type="text"
                        required
                        value={faq.question}
                        onChange={(e) => handleFaqChange(index, "question", e.target.value)}
                        className="flex-1 bg-background border border-border rounded-xl px-3 py-2 text-xs font-bold text-white"
                        placeholder="Question (e.g., Is hotel pickup included?)"
                      />
                      <button
                        type="button"
                        onClick={() => removeFaq(index)}
                        className="text-rose-500 hover:text-rose-400 p-2 bg-rose-500/10 border border-rose-500/20 rounded-xl"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <textarea
                      rows={2}
                      required
                      value={faq.answer}
                      onChange={(e) => handleFaqChange(index, "answer", e.target.value)}
                      className="w-full bg-background border border-border rounded-xl p-2.5 text-xs text-white"
                      placeholder="Answer..."
                    />
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* 5. Optional Booking Form Config */}
          <div className="bg-card border border-border rounded-3xl overflow-hidden shadow-xl">
            <button
              type="button"
              onClick={() => setShowBookingConfig((prev) => !prev)}
              className="w-full p-6 flex items-center justify-between text-left"
            >
              <span className="text-sm font-black uppercase tracking-tight text-white">
                5. Booking Widget Settings (Optional)
              </span>
              <ChevronDown
                className={`w-4 h-4 text-[#00ff00] transition-transform ${
                  showBookingConfig ? "rotate-180" : ""
                }`}
              />
            </button>
            {showBookingConfig && (
              <div className="px-6 pb-6 space-y-4 border-t border-border pt-4">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-[10px] font-black uppercase text-muted-foreground mb-1">
                      Default Guests
                    </label>
                    <input
                      type="number"
                      min="1"
                      value={formData.defaultGuests}
                      onChange={(e) =>
                        setFormData({ ...formData, defaultGuests: e.target.value })
                      }
                      className="w-full bg-background border border-border rounded-xl p-2 text-xs text-white"
                      placeholder="1"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-black uppercase text-muted-foreground mb-1">
                      Default Adults
                    </label>
                    <input
                      type="number"
                      min="1"
                      value={formData.defaultAdults}
                      onChange={(e) =>
                        setFormData({ ...formData, defaultAdults: e.target.value })
                      }
                      className="w-full bg-background border border-border rounded-xl p-2 text-xs text-white"
                      placeholder="2"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-black uppercase text-muted-foreground mb-1">
                      Min Guests
                    </label>
                    <input
                      type="number"
                      min="1"
                      value={formData.minGuests}
                      onChange={(e) => setFormData({ ...formData, minGuests: e.target.value })}
                      className="w-full bg-background border border-border rounded-xl p-2 text-xs text-white"
                      placeholder="1"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-black uppercase text-muted-foreground mb-1">
                      Max Guests
                    </label>
                    <input
                      type="number"
                      min="1"
                      value={formData.maxGuests}
                      onChange={(e) => setFormData({ ...formData, maxGuests: e.target.value })}
                      className="w-full bg-background border border-border rounded-xl p-2 text-xs text-white"
                      placeholder="15"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <input
                    type="text"
                    value={formData.dateLabel}
                    onChange={(e) => setFormData({ ...formData, dateLabel: e.target.value })}
                    className="bg-background border border-border rounded-xl p-2.5 text-xs text-white"
                    placeholder="Date Label (e.g., Select Date)"
                  />
                  <input
                    type="text"
                    value={formData.instantConfirmationText}
                    onChange={(e) =>
                      setFormData({ ...formData, instantConfirmationText: e.target.value })
                    }
                    className="bg-background border border-border rounded-xl p-2.5 text-xs text-white"
                    placeholder="Confirmation note (e.g., Instant confirmation)"
                  />
                  <input
                    type="text"
                    value={formData.submitLabel}
                    onChange={(e) => setFormData({ ...formData, submitLabel: e.target.value })}
                    className="bg-background border border-border rounded-xl p-2.5 text-xs text-white"
                    placeholder="Submit button text (e.g., Reserve Now)"
                  />
                </div>
              </div>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN */}
        <div className="space-y-6">
          {/* Media Cover */}
          <div className="bg-card border border-border p-6 rounded-3xl space-y-4 shadow-xl">
            <h2 className="text-lg font-black uppercase tracking-tight text-white pb-3 border-b border-border">
              Cover Media *
            </h2>

            <div>
              <label className="block text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-1">
                Upload Image File
              </label>
              <input
                type="file"
                name="image"
                accept="image/*"
                onChange={handleFileChange}
                className="w-full text-xs text-neutral-400 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-black file:uppercase file:bg-[#00ff00]/10 file:text-[#00ff00] hover:file:bg-[#00ff00]/20"
              />
            </div>

            <div className="text-center py-1 text-[10px] text-neutral-500 font-bold uppercase tracking-widest">
              --- OR ---
            </div>

            <div>
              <label className="block text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-1">
                Image URL
              </label>
              <input
                type="url"
                value={formData.imageUrl}
                disabled={!!imageFile}
                onChange={(e) => setFormData({ ...formData, imageUrl: e.target.value })}
                className="w-full bg-background border border-border rounded-xl p-3 text-xs text-white focus:outline-none focus:border-[#00ff00]/50"
                placeholder="https://res.cloudinary.com/..."
              />
            </div>

            {(imageFile || formData.imageUrl) && (
              <div className="relative w-full h-40 rounded-2xl overflow-hidden border border-border bg-neutral-900 mt-2">
                <img
                  src={imageFile ? URL.createObjectURL(imageFile) : formData.imageUrl}
                  alt="Activity preview"
                  className="w-full h-full object-cover"
                />
              </div>
            )}
          </div>

          {/* Lists */}
          <div className="bg-card border border-border p-6 rounded-3xl space-y-4 shadow-xl">
            <h2 className="text-lg font-black uppercase tracking-tight text-white pb-3 border-b border-border">
              Lists (One item per line)
            </h2>

            <div>
              <label className="block text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-1">
                Highlights
              </label>
              <textarea
                rows={3}
                value={formData.highlights}
                onChange={(e) => setFormData({ ...formData, highlights: e.target.value })}
                className="w-full bg-background border border-border rounded-xl p-3 text-xs text-white"
                placeholder={"4x4 Safari Jeep\nExperienced Local Guide"}
              />
            </div>

            <div>
              <label className="block text-[10px] font-black uppercase tracking-widest text-[#00ff00] mb-1">
                Included
              </label>
              <textarea
                rows={3}
                value={formData.included}
                onChange={(e) => setFormData({ ...formData, included: e.target.value })}
                className="w-full bg-background border border-[#00ff00]/15 rounded-xl p-3 text-xs text-white"
                placeholder={"Complimentary Hotel Pickup\n4x4 Safari Jeep"}
              />
            </div>

            <div>
              <label className="block text-[10px] font-black uppercase tracking-widest text-rose-500 mb-1">
                Not Included
              </label>
              <textarea
                rows={3}
                value={formData.notIncluded}
                onChange={(e) => setFormData({ ...formData, notIncluded: e.target.value })}
                className="w-full bg-background border border-rose-500/15 rounded-xl p-3 text-xs text-white"
                placeholder={"National Park Entrance Ticket\nFood & Drinks"}
              />
            </div>

            <div>
              <label className="block text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-1">
                Not Suitable For
              </label>
              <textarea
                rows={2}
                value={formData.notSuitableFor}
                onChange={(e) => setFormData({ ...formData, notSuitableFor: e.target.value })}
                className="w-full bg-background border border-border rounded-xl p-3 text-xs text-white"
                placeholder={"Pregnant women\nPeople with back problems"}
              />
            </div>

            <div>
              <label className="block text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-1">
                Know Before You Go
              </label>
              <textarea
                rows={3}
                value={formData.knowBeforeYouGo}
                onChange={(e) => setFormData({ ...formData, knowBeforeYouGo: e.target.value })}
                className="w-full bg-background border border-border rounded-xl p-3 text-xs text-white"
                placeholder={"Bring camera and sunglasses\nBe ready at hotel lobby"}
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-[#00ff00] hover:bg-[#00ff00]/95 text-black font-black uppercase tracking-widest p-4 rounded-2xl shadow-[0_0_30px_rgba(0,255,0,0.2)] transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
          >
            {loading ? "Saving Activity..." : `${editId ? "Update" : "Add"} Activity`}
          </button>
        </div>
      </form>

      {/* EXISTING ACTIVITIES */}
      <div className="bg-card border border-border p-6 rounded-3xl space-y-4 shadow-xl">
        <h2 className="text-xl font-black uppercase tracking-tight text-white pb-3 border-b border-border">
          Existing Activities in Database ({activities.length})
        </h2>

        {activities.length === 0 ? (
          <p className="text-sm text-neutral-500 uppercase tracking-wider font-semibold py-8 text-center">
            No activities found in database yet. Use the form above to add your first activity.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {activities.map((activity) => {
              const dealActive =
                activity.flashDeal?.enabled &&
                new Date(activity.flashDeal.endsAt).getTime() > Date.now();

              return (
                <div
                  key={activity.id || activity.slug}
                  className="flex flex-col bg-background/50 border border-border rounded-2xl overflow-hidden hover:border-[#00ff00]/30 transition-all"
                >
                  <div className="relative w-full h-36 bg-neutral-900">
                    <img
                      src={activity.imageUrl}
                      alt={activity.title}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute top-2 right-2 flex flex-col items-end gap-1">
                      <span className="bg-black/85 border border-white/15 text-white text-[10px] font-bold px-2 py-0.5 rounded">
                        {activity.category}
                      </span>
                      {activity.flashDeal?.enabled && (
                        <span
                          className={`text-[10px] font-black uppercase px-2 py-0.5 rounded ${
                            dealActive
                              ? "bg-[#00ff00] text-black"
                              : "bg-amber-500/20 text-amber-300 border border-amber-500/40"
                          }`}
                        >
                          {dealActive
                            ? `Flash -${activity.flashDeal.discountPercent}%`
                            : "Flash Expired"}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="p-4 flex-1 flex flex-col justify-between gap-4">
                    <div className="space-y-1">
                      <h3 className="text-sm font-black text-white line-clamp-2">
                        {activity.title}
                      </h3>
                      <p className="text-xs text-neutral-400">
                        {activity.locationLabel} • {activity.duration}
                      </p>
                      <p className="text-xs font-bold text-[#00ff00]">
                        {activity.currency}
                        {activity.pricePerPerson} ({activity.pricing?.mode || "per-person"})
                      </p>
                    </div>

                    <div className="flex gap-2 pt-3 border-t border-border/40">
                      <Link
                        href={`/activities/${activity.slug}`}
                        target="_blank"
                        className="flex items-center justify-center gap-1 bg-white/5 hover:bg-white/10 text-white border border-border px-2.5 py-2 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all"
                        title="View public page"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </Link>
                      <button
                        type="button"
                        onClick={() => handleEdit(activity)}
                        className="flex-1 flex items-center justify-center gap-1 bg-yellow-500/10 hover:bg-yellow-500/20 text-yellow-500 border border-yellow-500/20 py-2 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" /> Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(activity.id)}
                        className="flex-1 flex items-center justify-center gap-1 bg-rose-500/10 hover:bg-rose-500/20 text-rose-500 border border-rose-500/20 py-2 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Delete
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

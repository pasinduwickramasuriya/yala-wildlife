"use client";

import { useState } from "react";
import { SlidersHorizontal, ChevronDown } from "lucide-react";

export type DurationFilter = "all" | "short" | "half-day" | "full-day";

interface ActivityFiltersProps {
  categories: string[];
  selectedCategory: string;
  onSelectCategory: (category: string) => void;
  maxPrice: number;
  maxAvailablePrice: number;
  currency?: string;
  onMaxPriceChange: (price: number) => void;
  durationFilter: DurationFilter;
  onDurationFilterChange: (duration: DurationFilter) => void;
  freeCancellationOnly: boolean;
  onToggleFreeCancellation: () => void;
  onResetFilters: () => void;
  activeFilterCount?: number;
}

export default function ActivityFilters({
  categories,
  selectedCategory,
  onSelectCategory,
  maxPrice,
  maxAvailablePrice,
  currency = "$",
  onMaxPriceChange,
  durationFilter,
  onDurationFilterChange,
  freeCancellationOnly,
  onToggleFreeCancellation,
  onResetFilters,
}: ActivityFiltersProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const minPrice = Math.min(20, maxAvailablePrice);
  const clampedMaxPrice = Math.min(Math.max(maxPrice, minPrice), maxAvailablePrice);

  return (
    <aside
      aria-label="Activity filters"
      className={`bg-black transition-all lg:w-full lg:rounded-[2rem] lg:p-5 lg:sticky lg:top-6 ${
        mobileOpen
          ? "w-full rounded-[2rem] p-4 sm:p-5"
          : "w-fit rounded-full px-4 py-2.5"
      }`}
    >
      {/* Compact Mobile Pill Toggle Button (< lg screens) */}
      <button
        type="button"
        onClick={() => setMobileOpen((prev) => !prev)}
        aria-expanded={mobileOpen}
        aria-controls="activity-filter-panel"
        className={`flex items-center gap-2.5 lg:hidden cursor-pointer ${
          mobileOpen ? "w-full justify-between py-0.5" : "w-auto"
        }`}
      >
        <span className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-white">
          <SlidersHorizontal className="w-3.5 h-3.5 text-[#00ff00]" />
          <span>Filters</span>
        </span>
        <ChevronDown
          className={`w-3.5 h-3.5 text-[#00ff00] transition-transform duration-200 ${
            mobileOpen ? "rotate-180" : ""
          }`}
        />
      </button>

      {/* Desktop Header (always visible on lg+) */}
      <div className="hidden lg:flex items-center justify-between pb-2">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="w-4 h-4 text-[#00ff00]" />
          <h2 className="text-sm font-extrabold uppercase tracking-wider text-white">
            Filters
          </h2>
        </div>
        <button
          type="button"
          onClick={onResetFilters}
          className="text-xs font-semibold text-white hover:text-[#00ff00] transition-colors cursor-pointer"
        >
          Clear
        </button>
      </div>

      {/* Filter Options Panel */}
      <div
        id="activity-filter-panel"
        className={`${
          mobileOpen ? "block mt-4 pt-2" : "hidden"
        } lg:block space-y-5 sm:space-y-6`}
      >
        <div className="flex items-center justify-between lg:hidden">
          <span className="text-xs text-white/80">Refine your results</span>
          <button
            type="button"
            onClick={onResetFilters}
            className="text-xs font-bold text-[#00ff00] hover:underline cursor-pointer"
          >
            Clear all
          </button>
        </div>

        {/* Category Filter */}
        <div className="space-y-2.5">
          <label className="block text-xs font-bold uppercase tracking-wider text-white">
            Category
          </label>
          <div className="flex flex-wrap gap-2">
            {categories.map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => onSelectCategory(cat)}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                    active
                      ? "bg-[#00ff00] text-black font-bold"
                      : "bg-[#050505] text-white hover:text-[#00ff00]"
                  }`}
                >
                  {cat === "all" ? "All Categories" : cat}
                </button>
              );
            })}
          </div>
        </div>

        {/* Price Per Person Range Filter */}
        <div className="space-y-2.5 pt-1">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="price-per-person-range"
              className="text-xs font-bold uppercase tracking-wider text-white"
            >
              Price per person
            </label>
            <span className="text-xs font-extrabold text-[#00ff00] shrink-0">
              Up to {currency}
              {clampedMaxPrice}
            </span>
          </div>
          <input
            id="price-per-person-range"
            type="range"
            min={minPrice}
            max={maxAvailablePrice}
            step={1}
            value={clampedMaxPrice}
            onChange={(e) => onMaxPriceChange(Number(e.target.value))}
            className="w-full accent-[#00ff00] cursor-pointer"
          />
          <div className="flex justify-between text-[11px] text-white">
            <span>
              {currency}
              {minPrice}
            </span>
            <span>
              {currency}
              {maxAvailablePrice}
            </span>
          </div>
        </div>

        {/* Duration Filter */}
        <div className="space-y-2.5 pt-1">
          <span className="block text-xs font-bold uppercase tracking-wider text-white">
            Duration
          </span>
          <div className="space-y-1.5">
            {[
              { id: "all", label: "Any duration" },
              { id: "short", label: "Up to 5 hours" },
              { id: "half-day", label: "5 – 8 hours" },
              { id: "full-day", label: "8+ hours" },
            ].map((option) => (
              <label
                key={option.id}
                className="flex items-center justify-between px-3 py-2.5 sm:py-2 rounded-xl bg-[#050505] hover:text-[#00ff00] cursor-pointer text-xs text-white"
              >
                <span>{option.label}</span>
                <input
                  type="radio"
                  name="duration"
                  checked={durationFilter === option.id}
                  onChange={() => onDurationFilterChange(option.id as DurationFilter)}
                  className="accent-[#00ff00] cursor-pointer"
                />
              </label>
            ))}
          </div>
        </div>

        {/* Free Cancellation Toggle */}
        <div className="pt-1">
          <div className="flex items-center justify-between gap-3">
            <div>
              <span className="block text-xs font-bold uppercase tracking-wider text-white">
                Features
              </span>
              <span className="text-xs text-white font-semibold">Free cancellation</span>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={freeCancellationOnly}
              aria-label="Free cancellation"
              onClick={onToggleFreeCancellation}
              className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                freeCancellationOnly ? "bg-[#00ff00]" : "bg-[#050505]"
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full transition-transform ${
                  freeCancellationOnly ? "translate-x-6 bg-black" : "translate-x-1 bg-white"
                }`}
              />
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
}

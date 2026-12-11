"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Search, X, MapPin } from "lucide-react";

export interface SearchableActivity {
  slug: string;
  title: string;
  locationLabel: string;
  category?: string;
  duration?: string;
  pricePerPerson?: number;
  currency?: string;
  imageUrl?: string;
  overview?: string[];
  highlights?: string[];
}

interface IndexedActivity {
  item: SearchableActivity;
  corpus: string;
  words: string[];
  titleLower: string;
  locationLower: string;
  cityLabel: string;
}

interface ActivitySearchBarProps {
  value?: string;
  onChange?: (value: string) => void;
  activities?: SearchableActivity[];
  placeholder?: string;
  className?: string;
}

function buildSearchIndex(items: SearchableActivity[]): IndexedActivity[] {
  return items.map((item) => {
    const corpus = [
      item.title,
      item.locationLabel,
      item.category,
      ...(item.overview ?? []),
      ...(item.highlights ?? []),
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();

    const words = corpus.split(/[^a-z0-9]+/).filter(Boolean);
    const titleLower = (item.title ?? "").toLowerCase();
    const locationLower = (item.locationLabel ?? "").toLowerCase();
    const cityLabel = item.locationLabel?.split(",")[0]?.trim() || item.locationLabel;

    return {
      item,
      corpus,
      words,
      titleLower,
      locationLower,
      cityLabel,
    };
  });
}

function matchesIndexedItem(entry: IndexedActivity, q: string): boolean {
  if (!q) return false;
  if (entry.corpus.includes(q)) return true;

  const stem = q.length >= 4 ? q.slice(0, q.length - 1) : q;
  const checkStem = stem.length >= 2;

  for (let i = 0; i < entry.words.length; i += 1) {
    const w = entry.words[i];
    if (w.startsWith(q) || (checkStem && w.startsWith(stem))) {
      return true;
    }
  }

  return false;
}

export default function ActivitySearchBar({
  value,
  onChange,
  activities,
  placeholder = "Search activities or destinations (e.g. ya, Yala, Mirissa)...",
  className = "",
}: ActivitySearchBarProps) {
  const [internalValue, setInternalValue] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [fetchedActivities, setFetchedActivities] = useState<SearchableActivity[]>([]);
  const containerRef = useRef<HTMLDivElement>(null);

  const currentValue = value !== undefined ? value : internalValue;

  const handleValueChange = useCallback(
    (next: string) => {
      if (onChange) {
        onChange(next);
      } else {
        setInternalValue(next);
      }
    },
    [onChange]
  );

  useEffect(() => {
    if (activities !== undefined) return;
    let cancelled = false;
    fetch("/api/activities")
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        if (!cancelled && Array.isArray(data)) {
          setFetchedActivities(data);
        }
      })
      .catch(() => {
        // ignore network errors in search bar fallback
      });
    return () => {
      cancelled = true;
    };
  }, [activities]);

  const sourceActivities = useMemo(() => {
    if (activities !== undefined) return Array.isArray(activities) ? activities : [];
    return fetchedActivities;
  }, [activities, fetchedActivities]);

  // Precompute lowercase strings and word tokens once per dataset change
  const indexedActivities = useMemo(
    () => buildSearchIndex(sourceActivities),
    [sourceActivities]
  );

  // Only attach outside click/touch listeners while the dropdown is open
  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (e: MouseEvent | TouchEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside, { passive: true });
    document.addEventListener("touchstart", handleClickOutside, { passive: true });

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("touchstart", handleClickOutside);
    };
  }, [isOpen]);

  const trimmedValue = currentValue.trim();
  const query = trimmedValue.toLowerCase();

  const dropdownItems = useMemo(() => {
    if (!query || !isOpen) return [];

    const matched: {
      item: SearchableActivity;
      cityLabel: string;
      showAlsoAvailable: boolean;
    }[] = [];

    for (let i = 0; i < indexedActivities.length; i += 1) {
      const entry = indexedActivities[i];
      if (matchesIndexedItem(entry, query)) {
        const directInTitleOrLoc =
          entry.titleLower.includes(query) || entry.locationLower.includes(query);
        matched.push({
          item: entry.item,
          cityLabel: entry.cityLabel,
          showAlsoAvailable: !directInTitleOrLoc,
        });
        if (matched.length === 6) break;
      }
    }

    if (matched.length > 0) {
      return matched;
    }

    const fallbackCount = Math.min(6, indexedActivities.length);
    const fallback = [];
    for (let i = 0; i < fallbackCount; i += 1) {
      const entry = indexedActivities[i];
      fallback.push({
        item: entry.item,
        cityLabel: entry.cityLabel,
        showAlsoAvailable: true,
      });
    }
    return fallback;
  }, [indexedActivities, query, isOpen]);

  const showDropdown = isOpen && trimmedValue.length > 0 && dropdownItems.length > 0;

  return (
    <div ref={containerRef} className={`relative w-full z-40 ${className}`}>
      <div className="relative flex items-center">
        <Search
          className="w-4 h-4 text-[#00ff00] absolute left-4 pointer-events-none"
          aria-hidden="true"
        />
        {/* text-[16px] prevents iOS Safari auto-zoom on input focus */}
        <input
          type="text"
          value={currentValue}
          onFocus={() => {
            if (currentValue.trim().length > 0) setIsOpen(true);
          }}
          onChange={(e) => {
            const next = e.target.value;
            handleValueChange(next);
            setIsOpen(next.trim().length > 0);
          }}
          onKeyDown={(e) => {
            if (e.key === "Escape") setIsOpen(false);
          }}
          placeholder={placeholder}
          aria-label="Search activities and destinations"
          aria-expanded={showDropdown}
          className="w-full bg-[#000] border border-black focus:border-[#000] rounded-full pl-11 pr-10 py-3 text-[16px] text-white placeholder:text-white focus:outline-none transition-colors"
        />
        {trimmedValue.length > 0 && (
          <button
            type="button"
            onClick={() => {
              handleValueChange("");
              setIsOpen(false);
            }}
            aria-label="Clear search"
            className="absolute right-3.5 text-neutral-300 hover:text-white p-1 rounded-full cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {showDropdown && (
        <div
          role="listbox"
          className="absolute left-0 right-0 mt-2 bg-[#0c0e0c] border border-black/15 rounded-3xl shadow-2xl overflow-hidden z-50"
        >
          <div className="divide-y divide-white/10 max-h-96 overflow-y-auto overscroll-contain">
            {dropdownItems.map(({ item, cityLabel, showAlsoAvailable }) => {
              return (
                <Link
                  key={item.slug}
                  href={`/activities/${item.slug}`}
                  onClick={() => setIsOpen(false)}
                  className="flex items-start gap-3.5 px-4 py-3.5 hover:bg-[#151815] transition-colors group"
                >
                  <MapPin
                    className="w-4 h-4 text-[#00ff00] shrink-0 mt-1"
                    aria-hidden="true"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-[15px] font-medium text-white group-hover:text-[#00ff00] truncate leading-snug transition-colors">
                      {item.title}
                    </p>
                    <p className="text-[12px] text-neutral-300 truncate mt-0.5">
                      {cityLabel}
                    </p>
                    {showAlsoAvailable && (
                      <p className="text-[11px] text-[#00ff00] truncate mt-0.5">
                        Available for &ldquo;{trimmedValue}&rdquo;
                      </p>
                    )}
                  </div>
                </Link>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setIsOpen(false)}
            className="w-full px-4 py-3.5 border-t border-white/10 bg-[#101310] hover:bg-[#151815] flex items-center gap-3.5 text-left text-[15px] text-white transition-colors cursor-pointer"
          >
            <Search className="w-4 h-4 text-[#00ff00] shrink-0" aria-hidden="true" />
            <span className="truncate">
              Search for &ldquo;<strong className="font-bold text-white">{trimmedValue}</strong>&rdquo;
            </span>
          </button>
        </div>
      )}
    </div>
  );
}






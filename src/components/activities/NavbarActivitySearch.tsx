"use client";

import {
    memo,
    useCallback,
    useDeferredValue,
    useEffect,
    useMemo,
    useRef,
    useState,
    useTransition,
} from "react";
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

interface DropdownMatch {
    item: SearchableActivity;
    cityLabel: string;
    showAlsoAvailable: boolean;
}

interface NavbarActivitySearchProps {
    activities?: SearchableActivity[];
    placeholder?: string;
    className?: string;
}

const TOKEN_SPLIT_REGEX = /[^a-z0-9]+/;

// Module-level cache & in-flight deduplication so navbar remounts never re-fetch or re-parse
let cachedActivities: SearchableActivity[] | null = null;
let cachedIndex: IndexedActivity[] | null = null;
let inFlightFetch: Promise<SearchableActivity[]> | null = null;

function buildSearchIndex(items: SearchableActivity[]): IndexedActivity[] {
    if (items === cachedActivities && cachedIndex) {
        return cachedIndex;
    }

    const index = new Array<IndexedActivity>(items.length);
    for (let i = 0; i < items.length; i += 1) {
        const item = items[i];
        const title = item.title ?? "";
        const location = item.locationLabel ?? "";
        const category = item.category ?? "";
        const overviewStr = item.overview?.length ? item.overview.join(" ") : "";
        const highlightsStr = item.highlights?.length ? item.highlights.join(" ") : "";

        const corpus = `${title} ${location} ${category} ${overviewStr} ${highlightsStr}`.toLowerCase();
        const rawWords = corpus.split(TOKEN_SPLIT_REGEX);
        const words: string[] = [];
        for (let j = 0; j < rawWords.length; j += 1) {
            if (rawWords[j]) words.push(rawWords[j]);
        }

        const commaIdx = location.indexOf(",");
        const cityLabel =
            commaIdx !== -1 ? location.slice(0, commaIdx).trim() || location : location;

        index[i] = {
            item,
            corpus,
            words,
            titleLower: title.toLowerCase(),
            locationLower: location.toLowerCase(),
            cityLabel,
        };
    }

    cachedActivities = items;
    cachedIndex = index;
    return index;
}

function matchesIndexedItem(
    entry: IndexedActivity,
    q: string,
    stem: string,
    checkStem: boolean
): boolean {
    if (entry.corpus.indexOf(q) !== -1) return true;

    const words = entry.words;
    for (let i = 0; i < words.length; i += 1) {
        const w = words[i];
        if (w.startsWith(q) || (checkStem && w.startsWith(stem))) {
            return true;
        }
    }

    return false;
}

const SearchResultsDropdown = memo(function SearchResultsDropdown({
    dropdownItems,
    trimmedValue,
    onSelect,
}: {
    dropdownItems: DropdownMatch[];
    trimmedValue: string;
    onSelect: () => void;
}) {
    return (
        <>
            <div
                className="divide-y divide-white/10 max-h-80 overflow-y-auto overscroll-contain"
                style={{ contain: "content" }}
            >
                {dropdownItems.map(({ item, cityLabel, showAlsoAvailable }) => (
                    <Link
                        key={item.slug}
                        href={`/activities/${item.slug}`}
                        prefetch={false}
                        onClick={onSelect}
                        className="flex items-start gap-3 px-3.5 py-2.5 hover:bg-[#151815] transition-colors group"
                    >
                        <MapPin
                            className="w-3.5 h-3.5 text-[#00ff00] shrink-0 mt-1"
                            aria-hidden="true"
                        />
                        <div className="min-w-0 flex-1">
                            <p className="text-[14px] font-medium text-white group-hover:text-[#00ff00] whitespace-normal break-words leading-snug transition-colors">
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
                ))}
            </div>

            <Link
                href={`/activities?q=${encodeURIComponent(trimmedValue)}`}
                prefetch={false}
                onClick={onSelect}
                className="w-full px-3.5 py-2.5 border-t border-white/10 bg-[#101310] hover:bg-[#151815] flex items-center gap-2.5 text-left text-[13px] text-white transition-colors"
            >
                <Search
                    className="w-3.5 h-3.5 text-[#00ff00] shrink-0"
                    aria-hidden="true"
                />
                <span className="truncate">
                    Search for &ldquo;
                    <strong className="font-bold text-white">{trimmedValue}</strong>
                    &rdquo;
                </span>
            </Link>
        </>
    );
});

function NavbarActivitySearch({
    activities,
    placeholder = "Search Yala,Ella...",
    className = "",
}: NavbarActivitySearchProps) {
    const [queryText, setQueryText] = useState("");
    const deferredQueryText = useDeferredValue(queryText);
    const [isDesktopOpen, setIsDesktopOpen] = useState(false);
    const [isMobileExpanded, setIsMobileExpanded] = useState(false);
    const [fetchedActivities, setFetchedActivities] = useState<SearchableActivity[]>(
        () => cachedActivities ?? []
    );
    const [, startTransition] = useTransition();

    const desktopContainerRef = useRef<HTMLDivElement>(null);
    const mobileContainerRef = useRef<HTMLDivElement>(null);
    const mobileInputRef = useRef<HTMLInputElement>(null);
    const hasRequestedFetchRef = useRef(false);

    // Lazy, deduplicated fetch triggered only on user intent (hover/focus/tap) or idle fallback
    const ensureActivitiesLoaded = useCallback(() => {
        if (activities !== undefined || cachedActivities || hasRequestedFetchRef.current) {
            return;
        }
        hasRequestedFetchRef.current = true;

        if (!inFlightFetch) {
            inFlightFetch = fetch("/api/activities")
                .then((res) => (res.ok ? res.json() : []))
                .then((data) => {
                    const list = Array.isArray(data) ? data : [];
                    cachedActivities = list;
                    return list;
                })
                .catch(() => {
                    hasRequestedFetchRef.current = false;
                    return [];
                })
                .finally(() => {
                    inFlightFetch = null;
                });
        }

        inFlightFetch.then((list) => {
            if (list.length > 0) {
                startTransition(() => {
                    setFetchedActivities(list);
                });
            }
        });
    }, [activities]);

    // Idle background warm-up so first keystroke is instant without blocking initial page load
    useEffect(() => {
        if (activities !== undefined || cachedActivities) return;

        let cancelled = false;
        const win = window as Window & {
            requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
            cancelIdleCallback?: (id: number) => void;
        };

        if (typeof win.requestIdleCallback === "function") {
            const idleId = win.requestIdleCallback(
                () => {
                    if (!cancelled) ensureActivitiesLoaded();
                },
                { timeout: 2500 }
            );
            return () => {
                cancelled = true;
                win.cancelIdleCallback?.(idleId);
            };
        }

        const timer = setTimeout(() => {
            if (!cancelled) ensureActivitiesLoaded();
        }, 1500);
        return () => {
            cancelled = true;
            clearTimeout(timer);
        };
    }, [activities, ensureActivitiesLoaded]);

    const sourceActivities = useMemo(() => {
        if (activities !== undefined)
            return Array.isArray(activities) ? activities : [];
        return fetchedActivities;
    }, [activities, fetchedActivities]);

    // Build index only once the user opens/interacts with search to save CPU/heat on mount
    const hasInteracted = isDesktopOpen || isMobileExpanded || queryText.length > 0;
    const indexedActivities = useMemo(() => {
        if (!hasInteracted || sourceActivities.length === 0) return [];
        return buildSearchIndex(sourceActivities);
    }, [hasInteracted, sourceActivities]);

    useEffect(() => {
        if (!isDesktopOpen) return;

        const handleClickOutside = (e: MouseEvent | TouchEvent) => {
            if (
                desktopContainerRef.current &&
                !desktopContainerRef.current.contains(e.target as Node)
            ) {
                setIsDesktopOpen(false);
            }
        };

        document.addEventListener("mousedown", handleClickOutside, { passive: true });
        document.addEventListener("touchstart", handleClickOutside, {
            passive: true,
        });

        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
            document.removeEventListener("touchstart", handleClickOutside);
        };
    }, [isDesktopOpen]);

    useEffect(() => {
        if (!isMobileExpanded) return;

        const rafId = requestAnimationFrame(() => {
            mobileInputRef.current?.focus();
        });

        const handleClickOutside = (e: MouseEvent | TouchEvent) => {
            if (
                mobileContainerRef.current &&
                !mobileContainerRef.current.contains(e.target as Node)
            ) {
                setIsMobileExpanded(false);
            }
        };

        document.addEventListener("mousedown", handleClickOutside, { passive: true });
        document.addEventListener("touchstart", handleClickOutside, {
            passive: true,
        });

        return () => {
            cancelAnimationFrame(rafId);
            document.removeEventListener("mousedown", handleClickOutside);
            document.removeEventListener("touchstart", handleClickOutside);
        };
    }, [isMobileExpanded]);

    const trimmedValue = queryText.trim();
    const deferredTrimmed = deferredQueryText.trim();
    const query = deferredTrimmed.toLowerCase();

    const dropdownItems = useMemo(() => {
        if (!query || indexedActivities.length === 0) return [];

        const stem = query.length >= 4 ? query.slice(0, query.length - 1) : query;
        const checkStem = stem.length >= 2;
        const matched: DropdownMatch[] = [];

        for (let i = 0; i < indexedActivities.length; i += 1) {
            const entry = indexedActivities[i];
            if (matchesIndexedItem(entry, query, stem, checkStem)) {
                const directInTitleOrLoc =
                    entry.titleLower.indexOf(query) !== -1 ||
                    entry.locationLower.indexOf(query) !== -1;
                matched.push({
                    item: entry.item,
                    cityLabel: entry.cityLabel,
                    showAlsoAvailable: !directInTitleOrLoc,
                });
                if (matched.length === 5) break;
            }
        }

        if (matched.length > 0) {
            return matched;
        }

        const fallbackCount = Math.min(5, indexedActivities.length);
        const fallback = new Array<DropdownMatch>(fallbackCount);
        for (let i = 0; i < fallbackCount; i += 1) {
            const entry = indexedActivities[i];
            fallback[i] = {
                item: entry.item,
                cityLabel: entry.cityLabel,
                showAlsoAvailable: true,
            };
        }
        return fallback;
    }, [indexedActivities, query]);

    const closeAll = useCallback(() => {
        setIsDesktopOpen(false);
        setIsMobileExpanded(false);
    }, []);

    const handleInputChange = useCallback(
        (next: string, openDesktop: boolean) => {
            ensureActivitiesLoaded();
            setQueryText(next);
            if (openDesktop) {
                setIsDesktopOpen(next.trim().length > 0);
            }
        },
        [ensureActivitiesLoaded]
    );

    const hasResults = trimmedValue.length > 0 && dropdownItems.length > 0;

    return (
        <div className={`flex items-center justify-end ${className}`}>
            {/* MOBILE: Neon Green Search Icon Pill + Lowered Floating Rounded Search Bar */}
            <div ref={mobileContainerRef} className="sm:hidden">
                <button
                    type="button"
                    onPointerDown={ensureActivitiesLoaded}
                    onClick={() => setIsMobileExpanded((prev) => !prev)}
                    aria-label="Open search"
                    aria-expanded={isMobileExpanded}
                    className="w-10 h-10 rounded-full bg-[#00ff00] text-black hover:opacity-90 active:scale-95 flex items-center justify-center shadow-lg transition-all duration-150 touch-manipulation cursor-pointer"
                >
                    <Search
                        className="w-[18px] h-[18px] text-black"
                        strokeWidth={3.5}
                        aria-hidden="true"
                    />
                </button>

                {isMobileExpanded && (
                    <div
                        className="fixed inset-x-3 top-20 z-50"
                        style={{ contain: "layout style" }}
                    >
                        <div className="flex items-center gap-2 bg-[#0a0c0a] border border-[#000]/40 rounded-full px-2 py-1.5 shadow-2xl">
                            <div className="relative flex-1 flex items-center">
                                <Search
                                    className="w-4 h-4 text-[#00ff00] absolute left-3 pointer-events-none"
                                    strokeWidth={2.75}
                                    aria-hidden="true"
                                />
                                {/* text-base (16px) prevents iOS Safari auto-zoom on tap */}
                                <input
                                    ref={mobileInputRef}
                                    type="text"
                                    inputMode="search"
                                    enterKeyHint="search"
                                    autoComplete="off"
                                    autoCorrect="off"
                                    spellCheck={false}
                                    value={queryText}
                                    onChange={(e) => handleInputChange(e.target.value, false)}
                                    onKeyDown={(e) => {
                                        if (e.key === "Escape") setIsMobileExpanded(false);
                                    }}
                                    placeholder={placeholder}
                                    aria-label="Search activities and destinations"
                                    style={{ fontSize: "16px" }}
                                    className="w-full h-9 bg-transparent rounded-full pl-9 pr-8 text-base text-white placeholder:text-white focus:outline-none touch-manipulation"
                                />
                                {trimmedValue.length > 0 && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setQueryText("");
                                            mobileInputRef.current?.focus();
                                        }}
                                        aria-label="Clear search"
                                        className="absolute right-1.5 text-neutral-300 hover:text-white p-1 rounded-full touch-manipulation cursor-pointer"
                                    >
                                        <X className="w-4 h-4" />
                                    </button>
                                )}
                            </div>

                            <button
                                type="button"
                                onClick={() => setIsMobileExpanded(false)}
                                aria-label="Close search"
                                className="px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/15 text-[12px] font-semibold text-white shrink-0 touch-manipulation cursor-pointer"
                            >
                                Close
                            </button>
                        </div>

                        {hasResults && (
                            <div
                                role="listbox"
                                className="mt-2 bg-[#0c0e0c] border border-white/15 rounded-3xl shadow-2xl overflow-hidden"
                            >
                                <SearchResultsDropdown
                                    dropdownItems={dropdownItems}
                                    trimmedValue={deferredTrimmed || trimmedValue}
                                    onSelect={closeAll}
                                />
                            </div>
                        )}
                    </div>
                )}
            </div>

            {/* DESKTOP: Right-Corner Compact Search Box */}
            <div
                ref={desktopContainerRef}
                className="hidden sm:block relative w-36 md:w-40 lg:w-44 z-40"
            >
                <div className="relative flex items-center">
                    <Search
                        className="w-3.5 h-3.5 text-[#00ff00] absolute left-3.5 pointer-events-none"
                        strokeWidth={2.5}
                        aria-hidden="true"
                    />
                    <input
                        type="text"
                        inputMode="search"
                        enterKeyHint="search"
                        autoComplete="off"
                        autoCorrect="off"
                        spellCheck={false}
                        value={queryText}
                        onPointerEnter={ensureActivitiesLoaded}
                        onFocus={() => {
                            ensureActivitiesLoaded();
                            if (queryText.trim().length > 0) setIsDesktopOpen(true);
                        }}
                        onChange={(e) => handleInputChange(e.target.value, true)}
                        onKeyDown={(e) => {
                            if (e.key === "Escape") setIsDesktopOpen(false);
                        }}
                        placeholder={placeholder}
                        aria-label="Search activities and destinations"
                        aria-expanded={isDesktopOpen && trimmedValue.length > 0}
                        className="w-full h-9 bg-[#000] border border-black/15 focus:border-[#000]/60 rounded-full pl-9 pr-8 text-[13px] text-white placeholder:text-white focus:outline-none transition-colors"
                    />
                    {trimmedValue.length > 0 && (
                        <button
                            type="button"
                            onClick={() => {
                                setQueryText("");
                                setIsDesktopOpen(false);
                            }}
                            aria-label="Clear search"
                            className="absolute right-2.5 text-neutral-300 hover:text-white p-0.5 rounded-full cursor-pointer"
                        >
                            <X className="w-3.5 h-3.5" />
                        </button>
                    )}
                </div>

                {isDesktopOpen && hasResults && (
                    <div
                        role="listbox"
                        className="absolute right-0 w-[340px] mt-2 bg-[#0c0e0c] border border-white/15 rounded-2xl shadow-2xl overflow-hidden z-50"
                    >
                        <SearchResultsDropdown
                            dropdownItems={dropdownItems}
                            trimmedValue={deferredTrimmed || trimmedValue}
                            onSelect={closeAll}
                        />
                    </div>
                )}
            </div>
        </div>
    );
}

export default memo(NavbarActivitySearch);
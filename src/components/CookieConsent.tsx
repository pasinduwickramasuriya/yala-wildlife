"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { Cookie, Check, X, Settings, ChevronDown, ChevronUp } from "lucide-react";

interface CookiePreferences {
  essential: boolean;
  analytics: boolean;
  functional: boolean;
}

const STORAGE_KEY = "yala_cookie_consent_v1";
const ONE_YEAR_SECONDS = 365 * 24 * 60 * 60;

const DEFAULT_PREFERENCES: CookiePreferences = {
  essential: true,
  analytics: true,
  functional: true,
};

const ESSENTIAL_ONLY_PREFERENCES: CookiePreferences = {
  essential: true,
  analytics: false,
  functional: false,
};

function readStoredPreferences(): {
  hasSaved: boolean;
  prefs: CookiePreferences;
} {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { hasSaved: false, prefs: DEFAULT_PREFERENCES };

    const parsed = JSON.parse(raw) as Partial<CookiePreferences> | null;
    if (!parsed || typeof parsed !== "object") {
      return { hasSaved: false, prefs: DEFAULT_PREFERENCES };
    }

    return {
      hasSaved: true,
      prefs: {
        essential: true,
        analytics: Boolean(parsed.analytics),
        functional: Boolean(parsed.functional),
      },
    };
  } catch {
    return { hasSaved: false, prefs: DEFAULT_PREFERENCES };
  }
}

export default function CookieConsent() {
  const [isVisible, setIsVisible] = useState(false);
  const [showPreferences, setShowPreferences] = useState(false);
  const [preferences, setPreferences] = useState<CookiePreferences>(DEFAULT_PREFERENCES);

  useEffect(() => {
    const { hasSaved, prefs } = readStoredPreferences();
    setPreferences(prefs);
    if (!hasSaved) {
      setIsVisible(true);
    }
  }, []);

  useEffect(() => {
    const handleOpenSettings = () => {
      setIsVisible(true);
      setShowPreferences(true);
    };

    window.addEventListener("open-cookie-settings", handleOpenSettings, { passive: true });
    return () => window.removeEventListener("open-cookie-settings", handleOpenSettings);
  }, []);

  const savePreferences = useCallback((prefs: CookiePreferences, label: string) => {
    const normalized: CookiePreferences = {
      essential: true,
      analytics: Boolean(prefs.analytics),
      functional: Boolean(prefs.functional),
    };

    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized));
      document.cookie = `cookie_consent=${encodeURIComponent(label)}; max-age=${ONE_YEAR_SECONDS}; path=/; SameSite=Lax`;
    } catch {
      // Ignore storage errors on restricted/private mobile browsers
    }

    setPreferences(normalized);
    setIsVisible(false);
    setShowPreferences(false);
  }, []);

  const handleAcceptAll = useCallback(() => {
    savePreferences(DEFAULT_PREFERENCES, "accepted_all");
  }, [savePreferences]);

  const handleRejectNonEssential = useCallback(() => {
    savePreferences(ESSENTIAL_ONLY_PREFERENCES, "essential_only");
  }, [savePreferences]);

  const handleSaveCustom = useCallback(() => {
    savePreferences(preferences, "custom");
  }, [preferences, savePreferences]);

  const togglePreferences = useCallback(() => {
    setShowPreferences((prev) => !prev);
  }, []);

  const toggleAnalytics = useCallback(() => {
    setPreferences((prev) => ({ ...prev, analytics: !prev.analytics }));
  }, []);

  const toggleFunctional = useCallback(() => {
    setPreferences((prev) => ({ ...prev, functional: !prev.functional }));
  }, []);

  if (!isVisible) return null;

  return (
    <aside
      aria-label="Cookie Consent Dialog"
      className="fixed top-[120px] left-1/2 -translate-x-1/2 w-[calc(100%-1.5rem)] sm:top-auto sm:bottom-4 sm:w-full sm:max-w-[340px] z-[100] selection:bg-[#00ff00] selection:text-black"
    >
      <div className="bg-zinc-950 rounded-3xl p-4 text-white flex flex-col gap-3 mx-4 sm:mx-0 shadow-xl">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-full bg-amber-500/15 text-amber-400 shrink-0">
              <Cookie className="w-4 h-4" aria-hidden="true" />
            </div>
            <h3 className="text-xs font-bold text-white tracking-tight">
              Cookie Preferences
            </h3>
          </div>
          <button
            type="button"
            onClick={handleRejectNonEssential}
            className="text-zinc-400 hover:text-white p-1 rounded-full hover:bg-white/10 cursor-pointer"
            aria-label="Close"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>

        <p className="text-[11px] text-zinc-300 leading-relaxed font-normal">
          We use cookies to improve your experience. You can say no—everything works the same either way. We&apos;ll only ask once.
        </p>

        {showPreferences && (
          <div className="flex flex-col gap-2 py-1">
            <div className="flex items-center justify-between gap-2 p-2 rounded-2xl bg-white/[0.06]">
              <div className="flex flex-col">
                <span className="text-[11px] font-medium text-zinc-200 flex items-center gap-1">
                  Essential
                  <span className="text-[9px] bg-white/10 text-[#00ff00] px-1.5 py-0.5 rounded-full font-mono">
                    Required
                  </span>
                </span>
                <span className="text-[10px] text-zinc-400">Core site functionality</span>
              </div>
              <input
                type="checkbox"
                checked
                disabled
                aria-label="Essential cookies required"
                className="w-3.5 h-3.5 rounded-full accent-[#00ff00] cursor-not-allowed opacity-60"
              />
            </div>

            <label
              htmlFor="cookie-analytics"
              className="flex items-center justify-between gap-2 p-2 rounded-2xl bg-white/[0.06] hover:bg-white/[0.09] cursor-pointer"
            >
              <div className="flex flex-col">
                <span className="text-[11px] font-medium text-zinc-200">Analytics</span>
                <span className="text-[10px] text-zinc-400">Performance &amp; traffic</span>
              </div>
              <input
                type="checkbox"
                id="cookie-analytics"
                checked={preferences.analytics}
                onChange={toggleAnalytics}
                className="w-3.5 h-3.5 rounded-full accent-[#00ff00] cursor-pointer"
              />
            </label>

            <label
              htmlFor="cookie-functional"
              className="flex items-center justify-between gap-2 p-2 rounded-2xl bg-white/[0.06] hover:bg-white/[0.09] cursor-pointer"
            >
              <div className="flex flex-col">
                <span className="text-[11px] font-medium text-zinc-200">Functional</span>
                <span className="text-[10px] text-zinc-400">Settings &amp; options</span>
              </div>
              <input
                type="checkbox"
                id="cookie-functional"
                checked={preferences.functional}
                onChange={toggleFunctional}
                className="w-3.5 h-3.5 rounded-full accent-[#00ff00] cursor-pointer"
              />
            </label>
          </div>
        )}

        <div className="flex flex-col gap-2 pt-0.5">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handleAcceptAll}
              className="flex items-center justify-center gap-1 px-3 py-1.5 rounded-full bg-[#00ff00] text-black font-bold text-[11px] hover:bg-[#00e600] cursor-pointer"
            >
              <Check className="w-3 h-3 stroke-[3]" aria-hidden="true" />
              Accept All
            </button>
            <button
              type="button"
              onClick={handleRejectNonEssential}
              className="flex items-center justify-center gap-1 px-3 py-1.5 rounded-full bg-white/10 text-zinc-200 font-semibold text-[11px] hover:bg-white/15 cursor-pointer"
            >
              Essential Only
            </button>
          </div>

          <div className="flex items-center justify-between px-0.5 pt-0.5">
            <button
              type="button"
              onClick={togglePreferences}
              aria-expanded={showPreferences}
              className="text-[10px] font-medium text-zinc-400 hover:text-white flex items-center gap-1 cursor-pointer"
            >
              <Settings className="w-2.5 h-2.5 text-[#00ff00]" aria-hidden="true" />
              {showPreferences ? "Hide Options" : "Customize"}
              {showPreferences ? (
                <ChevronUp className="w-2.5 h-2.5" aria-hidden="true" />
              ) : (
                <ChevronDown className="w-2.5 h-2.5" aria-hidden="true" />
              )}
            </button>

            {showPreferences && (
              <button
                type="button"
                onClick={handleSaveCustom}
                className="text-[10px] font-bold text-[#00ff00] hover:underline cursor-pointer"
              >
                Save Choice
              </button>
            )}

            <Link
              href="/legal#privacy"
              prefetch={false}
              className="text-[10px] font-normal text-zinc-400 hover:text-white underline underline-offset-2 ml-auto"
            >
              Privacy Policy
            </Link>
          </div>
        </div>
      </div>
    </aside>
  );
}
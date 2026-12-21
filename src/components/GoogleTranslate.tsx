"use client";

import { useEffect, useRef, useState, useCallback, useMemo, memo } from "react";

declare global {
  interface Window {
    google?: {
      translate?: {
        TranslateElement: new (
          options: { pageLanguage: string; autoDisplay: boolean },
          elementId: string
        ) => void;
      };
    };
    googleTranslateElementInit?: () => void;
  }
}

type LanguageOption = {
  code: string;
  label: string;
  flag: string;
};

const LANGUAGES: LanguageOption[] = [
  { code: "", label: "Select Language", flag: "🇬🇧" },
  { code: "af", label: "Afrikaans", flag: "🇿🇦" },
  { code: "sq", label: "Albanian", flag: "🇦🇱" },
  { code: "am", label: "Amharic", flag: "🇪🇹" },
  { code: "ar", label: "Arabic", flag: "🇸🇦" },
  { code: "hy", label: "Armenian", flag: "🇦🇲" },
  { code: "az", label: "Azerbaijani", flag: "🇦🇿" },
  { code: "eu", label: "Basque", flag: "🇪🇸" },
  { code: "be", label: "Belarusian", flag: "🇧🇾" },
  { code: "bn", label: "Bengali", flag: "🇧🇩" },
  { code: "bs", label: "Bosnian", flag: "🇧🇦" },
  { code: "bg", label: "Bulgarian", flag: "🇧🇬" },
  { code: "ca", label: "Catalan", flag: "🇪🇸" },
  { code: "ceb", label: "Cebuano", flag: "🇵🇭" },
  { code: "ny", label: "Chichewa", flag: "🇲🇼" },
  { code: "zh-CN", label: "Chinese (Simplified)", flag: "🇨🇳" },
  { code: "zh-TW", label: "Chinese (Traditional)", flag: "🇹🇼" },
  { code: "hr", label: "Croatian", flag: "🇭🇷" },
  { code: "cs", label: "Czech", flag: "🇨🇿" },
  { code: "da", label: "Danish", flag: "🇩🇰" },
  { code: "nl", label: "Dutch", flag: "🇳🇱" },
  { code: "en", label: "English", flag: "🇬🇧" },
  { code: "eo", label: "Esperanto", flag: "🌍" },
  { code: "et", label: "Estonian", flag: "🇪🇪" },
  { code: "tl", label: "Filipino", flag: "🇵🇭" },
  { code: "fi", label: "Finnish", flag: "🇫🇮" },
  { code: "fr", label: "French", flag: "🇫🇷" },
  { code: "fy", label: "Frisian", flag: "🇳🇱" },
  { code: "gl", label: "Galician", flag: "🇪🇸" },
  { code: "ka", label: "Georgian", flag: "🇬🇪" },
  { code: "de", label: "German", flag: "🇩🇪" },
  { code: "el", label: "Greek", flag: "🇬🇷" },
  { code: "gu", label: "Gujarati", flag: "🇮🇳" },
  { code: "ht", label: "Haitian Creole", flag: "🇭🇹" },
  { code: "ha", label: "Hausa", flag: "🇳🇬" },
  { code: "haw", label: "Hawaiian", flag: "🇺🇸" },
  { code: "he", label: "Hebrew", flag: "🇮🇱" },
  { code: "hi", label: "Hindi", flag: "🇮🇳" },
  { code: "hmn", label: "Hmong", flag: "🌏" },
  { code: "hu", label: "Hungarian", flag: "🇭🇺" },
  { code: "is", label: "Icelandic", flag: "🇮🇸" },
  { code: "ig", label: "Igbo", flag: "🇳🇬" },
  { code: "id", label: "Indonesian", flag: "🇮🇩" },
  { code: "ga", label: "Irish", flag: "🇮🇪" },
  { code: "it", label: "Italian", flag: "🇮🇹" },
  { code: "ja", label: "Japanese", flag: "🇯🇵" },
  { code: "jw", label: "Javanese", flag: "🇮🇩" },
  { code: "kn", label: "Kannada", flag: "🇮🇳" },
  { code: "kk", label: "Kazakh", flag: "🇰🇿" },
  { code: "km", label: "Khmer", flag: "🇰🇭" },
  { code: "ko", label: "Korean", flag: "🇰🇷" },
  { code: "ku", label: "Kurdish", flag: "🇹🇷" },
  { code: "ky", label: "Kyrgyz", flag: "🇰🇬" },
  { code: "lo", label: "Lao", flag: "🇱🇦" },
  { code: "la", label: "Latin", flag: "🏛️" },
  { code: "lv", label: "Latvian", flag: "🇱🇻" },
  { code: "lt", label: "Lithuanian", flag: "🇱🇹" },
  { code: "lb", label: "Luxembourgish", flag: "🇱🇺" },
  { code: "mk", label: "Macedonian", flag: "🇲🇰" },
  { code: "mg", label: "Malagasy", flag: "🇲🇬" },
  { code: "ms", label: "Malay", flag: "🇲🇾" },
  { code: "ml", label: "Malayalam", flag: "🇮🇳" },
  { code: "mt", label: "Maltese", flag: "🇲🇹" },
  { code: "mi", label: "Maori", flag: "🇳🇿" },
  { code: "mr", label: "Marathi", flag: "🇮🇳" },
  { code: "mn", label: "Mongolian", flag: "🇲🇳" },
  { code: "my", label: "Myanmar (Burmese)", flag: "🇲🇲" },
  { code: "ne", label: "Nepali", flag: "🇳🇵" },
  { code: "no", label: "Norwegian", flag: "🇳🇴" },
  { code: "pa", label: "Punjabi", flag: "🇵🇰" },
  { code: "fa", label: "Persian", flag: "🇮🇷" },
  { code: "pl", label: "Polish", flag: "🇵🇱" },
  { code: "pt", label: "Portuguese", flag: "🇵🇹" },
  { code: "ro", label: "Romanian", flag: "🇷🇴" },
  { code: "ru", label: "Russian", flag: "🇷🇺" },
  { code: "sm", label: "Samoan", flag: "🇼🇸" },
  { code: "gd", label: "Scots Gaelic", flag: "🏴󠁧󠁢󠁳󠁣󠁴󠁿" },
  { code: "sr", label: "Serbian", flag: "🇷🇸" },
  { code: "st", label: "Sesotho", flag: "🇱🇸" },
  { code: "sn", label: "Shona", flag: "🇿🇼" },
  { code: "sd", label: "Sindhi", flag: "🇵🇰" },
  { code: "si", label: "Sinhala", flag: "🇱🇰" },
  { code: "sk", label: "Slovak", flag: "🇸🇰" },
  { code: "sl", label: "Slovenian", flag: "🇸🇮" },
  { code: "so", label: "Somali", flag: "🇸🇴" },
  { code: "es", label: "Spanish", flag: "🇪🇸" },
  { code: "su", label: "Sundanese", flag: "🇮🇩" },
  { code: "sw", label: "Swahili", flag: "🇰🇪" },
  { code: "sv", label: "Swedish", flag: "🇸🇪" },
  { code: "tg", label: "Tajik", flag: "🇹🇯" },
  { code: "ta", label: "Tamil", flag: "🇱🇰" },
  { code: "te", label: "Telugu", flag: "🇮🇳" },
  { code: "th", label: "Thai", flag: "🇹🇭" },
  { code: "tr", label: "Turkish", flag: "🇹🇷" },
  { code: "tk", label: "Turkmen", flag: "🇹🇲" },
  { code: "uk", label: "Ukrainian", flag: "🇺🇦" },
  { code: "ur", label: "Urdu", flag: "🇵🇰" },
  { code: "uz", label: "Uzbek", flag: "🇺🇿" },
  { code: "vi", label: "Vietnamese", flag: "🇻🇳" },
  { code: "cy", label: "Welsh", flag: "🏴󠁧󠁢󠁷󠁬󠁳󠁿" },
  { code: "xh", label: "Xhosa", flag: "🇿🇦" },
  { code: "yi", label: "Yiddish", flag: "🌍" },
  { code: "yo", label: "Yoruba", flag: "🇳🇬" },
  { code: "zu", label: "Zulu", flag: "🇿🇦" },
];

const SEARCHABLE_LANGUAGES = LANGUAGES.slice(1).map((lang) => ({
  ...lang,
  lowerLabel: lang.label.toLowerCase(),
}));

const GT_SCRIPT_URL =
  "https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit";

function triggerTranslate(langCode: string) {
  const select = document.querySelector<HTMLSelectElement>(".goog-te-combo");
  if (!select) return;
  select.value = langCode;
  select.dispatchEvent(new Event("change", { bubbles: true }));
}

const LanguageRow = memo(function LanguageRow({
  lang,
  isSelected,
  onSelect,
}: {
  lang: LanguageOption;
  isSelected: boolean;
  onSelect: (lang: LanguageOption) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onSelect(lang)}
      className="w-full flex items-center gap-2.5 px-3 py-2 text-left rounded-xl hover:bg-white/10 cursor-pointer"
    >
      <span className="text-sm">{lang.flag}</span>
      <span
        className={`text-[11px] font-medium ${isSelected ? "text-[#00ff00]" : "text-white/85"
          }`}
      >
        {lang.label}
      </span>
    </button>
  );
});

export default function GoogleTranslate() {
  const [isOpen, setIsOpen] = useState(false);
  const [selected, setSelected] = useState<LanguageOption>(LANGUAGES[0]);
  const [search, setSearch] = useState("");
  const dropdownRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const scriptLoadedRef = useRef(false);

  const loadTranslateScript = useCallback(() => {
    if (scriptLoadedRef.current || document.getElementById("gt-script")) {
      scriptLoadedRef.current = true;
      return;
    }
    scriptLoadedRef.current = true;

    window.googleTranslateElementInit = () => {
      const TranslateElement = window.google?.translate?.TranslateElement;
      if (!TranslateElement) return;
      new TranslateElement(
        { pageLanguage: "en", autoDisplay: false },
        "gt-hidden-element"
      );
    };

    const s = document.createElement("script");
    s.id = "gt-script";
    s.src = GT_SCRIPT_URL;
    s.async = true;
    document.head.appendChild(s);
  }, []);

  useEffect(() => {
    let idleId: number | null = null;
    let timerId: ReturnType<typeof setTimeout> | null = null;

    const w = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };

    const cleanupTriggers = () => {
      if (idleId !== null && w.cancelIdleCallback) {
        w.cancelIdleCallback(idleId);
        idleId = null;
      }
      if (timerId !== null) {
        clearTimeout(timerId);
        timerId = null;
      }
      document.removeEventListener("pointerdown", onFirstInteraction);
    };

    const onFirstInteraction = () => {
      cleanupTriggers();
      loadTranslateScript();
    };

    if (w.requestIdleCallback) {
      idleId = w.requestIdleCallback(loadTranslateScript, { timeout: 8000 });
    } else {
      timerId = setTimeout(loadTranslateScript, 5000);
    }

    document.addEventListener("pointerdown", onFirstInteraction, {
      passive: true,
      once: true,
    });

    return cleanupTriggers;
  }, [loadTranslateScript]);

  useEffect(() => {
    if (!isOpen) return;

    const handler = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handler, { passive: true });
    return () => document.removeEventListener("mousedown", handler);
  }, [isOpen]);

  const handleToggle = useCallback(() => {
    loadTranslateScript();
    setIsOpen((prev) => {
      const next = !prev;
      if (next) {
        window.requestAnimationFrame(() => searchInputRef.current?.focus());
      }
      return next;
    });
  }, [loadTranslateScript]);

  const handleSelect = useCallback((lang: LanguageOption) => {
    setSelected(lang);
    setIsOpen(false);
    setSearch("");
    triggerTranslate(lang.code);
  }, []);

  const filteredLanguages = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return SEARCHABLE_LANGUAGES;
    return SEARCHABLE_LANGUAGES.filter((l) => l.lowerLabel.includes(q));
  }, [search]);

  return (
    <>
      <style>{`
        .goog-te-banner-frame, iframe.goog-te-banner-frame { display:none!important; }
        body { top:0!important; position: static !important; }
        #goog-gt-tt, .goog-tooltip, .goog-te-balloon-frame { display:none!important; }
        #gt-hidden-element { display:none!important; }

        @media screen and (max-width: 768px) {
          .no-zoom-search {
            font-size: 16px !important;
            transform: scale(0.75);
            transform-origin: left center;
            width: 133.33% !important;
          }
        }
      `}</style>

      <div id="gt-hidden-element" aria-hidden="true" />

      <div
        ref={dropdownRef}
        className="fixed"
        style={{
          bottom: "180px",
          right: "20px",
          zIndex: 2147483647,
          isolation: "isolate",
        }}
      >
        {isOpen && (
          <div
            className="absolute bottom-full right-0 mb-3 w-44 rounded-2xl overflow-hidden shadow-2xl border border-white/10 bg-black"
            style={{
              maxHeight: "260px",
              overflowY: "auto",
            }}
          >
            <div className="p-2 sticky top-0 bg-black z-10">
              <input
                ref={searchInputRef}
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search..."
                className="no-zoom-search w-full bg-white/5 rounded-xl px-3 py-1.5 text-[11px] text-white placeholder-white/40 outline-none border border-transparent focus:border-[#00ff00]"
              />
            </div>

            <div className="px-1 pb-1">
              {filteredLanguages.map((lang) => (
                <LanguageRow
                  key={lang.code}
                  lang={lang}
                  isSelected={selected.code === lang.code}
                  onSelect={handleSelect}
                />
              ))}
              {filteredLanguages.length === 0 && (
                <div className="text-[10px] text-white/40 text-center py-4">
                  No results
                </div>
              )}
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={handleToggle}
          aria-expanded={isOpen}
          aria-label="Translate page language"
          className="flex items-center gap-2 rounded-full px-4 py-2.5 shadow-xl bg-black cursor-pointer"
        >
          <span className="text-base leading-none">{selected.flag}</span>
          <svg
            width="10"
            height="6"
            viewBox="0 0 12 8"
            fill="none"
            aria-hidden="true"
            style={{
              transform: isOpen ? "rotate(180deg)" : "rotate(0deg)",
            }}
          >
            <path
              d="M1 1.5L6 6.5L11 1.5"
              stroke="white"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
      </div>
    </>
  );
}
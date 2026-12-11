"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Flame, CheckCircle2, X, ChevronDown, Search } from "lucide-react";
import type { ActivityData } from "@/types/activity";
import { calculateActivityTotal, getCountdownParts } from "@/lib/activity-helpers";

export interface BookingActivityFormProps {
  activity: ActivityData;
}

interface ConfirmedBookingSummary {
  email: string;
  date: string;
  guests: number;
  total: string;
  message: string;
}

interface CountryCodeOption {
  code: string;
  name: string;
  flag: string;
}

const COUNTRY_CODES: CountryCodeOption[] = [
  { code: "+94", name: "Sri Lanka", flag: "🇱🇰" },
  { code: "+44", name: "United Kingdom", flag: "🇬🇧" },
  { code: "+1", name: "United States / Canada", flag: "🇺🇸" },
  { code: "+49", name: "Germany", flag: "🇩🇪" },
  { code: "+33", name: "France", flag: "🇫🇷" },
  { code: "+61", name: "Australia", flag: "🇦🇺" },
  { code: "+31", name: "Netherlands", flag: "🇳🇱" },
  { code: "+41", name: "Switzerland", flag: "🇨🇭" },
  { code: "+39", name: "Italy", flag: "🇮🇹" },
  { code: "+34", name: "Spain", flag: "🇪🇸" },
  { code: "+46", name: "Sweden", flag: "🇸🇪" },
  { code: "+47", name: "Norway", flag: "🇳🇴" },
  { code: "+45", name: "Denmark", flag: "🇩🇰" },
  { code: "+32", name: "Belgium", flag: "🇧🇪" },
  { code: "+43", name: "Austria", flag: "🇦🇹" },
  { code: "+48", name: "Poland", flag: "🇵🇱" },
  { code: "+91", name: "India", flag: "🇮🇳" },
  { code: "+971", name: "United Arab Emirates", flag: "🇦🇪" },
  { code: "+65", name: "Singapore", flag: "🇸🇬" },
  { code: "+60", name: "Malaysia", flag: "🇲🇾" },
  { code: "+81", name: "Japan", flag: "🇯🇵" },
  { code: "+82", name: "South Korea", flag: "🇰🇷" },
  { code: "+86", name: "China", flag: "🇨🇳" },
  { code: "+64", name: "New Zealand", flag: "🇳🇿" },
  { code: "+27", name: "South Africa", flag: "🇿🇦" },
  { code: "+92", name: "Pakistan", flag: "🇵🇰" },
  { code: "+880", name: "Bangladesh", flag: "🇧🇩" },
  { code: "+66", name: "Thailand", flag: "🇹🇭" },
  { code: "+62", name: "Indonesia", flag: "🇮🇩" },
  { code: "+63", name: "Philippines", flag: "🇵🇭" },

  // Europe
  { code: "+353", name: "Ireland", flag: "🇮🇪" },
  { code: "+351", name: "Portugal", flag: "🇵🇹" },
  { code: "+30", name: "Greece", flag: "🇬🇷" },
  { code: "+358", name: "Finland", flag: "🇫🇮" },
  { code: "+354", name: "Iceland", flag: "🇮🇸" },
  { code: "+420", name: "Czech Republic", flag: "🇨🇿" },
  { code: "+421", name: "Slovakia", flag: "🇸🇰" },
  { code: "+36", name: "Hungary", flag: "🇭🇺" },
  { code: "+40", name: "Romania", flag: "🇷🇴" },
  { code: "+359", name: "Bulgaria", flag: "🇧🇬" },
  { code: "+385", name: "Croatia", flag: "🇭🇷" },
  { code: "+386", name: "Slovenia", flag: "🇸🇮" },
  { code: "+381", name: "Serbia", flag: "🇷🇸" },
  { code: "+382", name: "Montenegro", flag: "🇲🇪" },
  { code: "+387", name: "Bosnia and Herzegovina", flag: "🇧🇦" },
  { code: "+389", name: "North Macedonia", flag: "🇲🇰" },
  { code: "+355", name: "Albania", flag: "🇦🇱" },
  { code: "+383", name: "Kosovo", flag: "🇽🇰" },
  { code: "+370", name: "Lithuania", flag: "🇱🇹" },
  { code: "+371", name: "Latvia", flag: "🇱🇻" },
  { code: "+372", name: "Estonia", flag: "🇪🇪" },
  { code: "+7", name: "Russia / Kazakhstan", flag: "🇷🇺" },
  { code: "+380", name: "Ukraine", flag: "🇺🇦" },
  { code: "+375", name: "Belarus", flag: "🇧🇾" },
  { code: "+373", name: "Moldova", flag: "🇲🇩" },
  { code: "+995", name: "Georgia", flag: "🇬🇪" },
  { code: "+374", name: "Armenia", flag: "🇦🇲" },
  { code: "+994", name: "Azerbaijan", flag: "🇦🇿" },
  { code: "+90", name: "Turkey", flag: "🇹🇷" },

  // Middle East
  { code: "+966", name: "Saudi Arabia", flag: "🇸🇦" },
  { code: "+974", name: "Qatar", flag: "🇶🇦" },
  { code: "+965", name: "Kuwait", flag: "🇰🇼" },
  { code: "+973", name: "Bahrain", flag: "🇧🇭" },
  { code: "+968", name: "Oman", flag: "🇴🇲" },
  { code: "+972", name: "Israel", flag: "🇮🇱" },
  { code: "+962", name: "Jordan", flag: "🇯🇴" },
  { code: "+961", name: "Lebanon", flag: "🇱🇧" },
  { code: "+964", name: "Iraq", flag: "🇮🇶" },
  { code: "+98", name: "Iran", flag: "🇮🇷" },
  { code: "+967", name: "Yemen", flag: "🇾🇪" },

  // Asia
  { code: "+93", name: "Afghanistan", flag: "🇦🇫" },
  { code: "+975", name: "Bhutan", flag: "🇧🇹" },
  { code: "+960", name: "Maldives", flag: "🇲🇻" },
  { code: "+977", name: "Nepal", flag: "🇳🇵" },
  { code: "+95", name: "Myanmar", flag: "🇲🇲" },
  { code: "+84", name: "Vietnam", flag: "🇻🇳" },
  { code: "+855", name: "Cambodia", flag: "🇰🇭" },
  { code: "+856", name: "Laos", flag: "🇱🇦" },
  { code: "+673", name: "Brunei", flag: "🇧🇳" },
  { code: "+976", name: "Mongolia", flag: "🇲🇳" },
  { code: "+850", name: "North Korea", flag: "🇰🇵" },
  { code: "+886", name: "Taiwan", flag: "🇹🇼" },
  { code: "+852", name: "Hong Kong", flag: "🇭🇰" },
  { code: "+853", name: "Macau", flag: "🇲🇴" },
  { code: "+670", name: "Timor-Leste", flag: "🇹🇱" },

  // North America and Caribbean
  { code: "+52", name: "Mexico", flag: "🇲🇽" },
  { code: "+501", name: "Belize", flag: "🇧🇿" },
  { code: "+502", name: "Guatemala", flag: "🇬🇹" },
  { code: "+503", name: "El Salvador", flag: "🇸🇻" },
  { code: "+504", name: "Honduras", flag: "🇭🇳" },
  { code: "+505", name: "Nicaragua", flag: "🇳🇮" },
  { code: "+506", name: "Costa Rica", flag: "🇨🇷" },
  { code: "+507", name: "Panama", flag: "🇵🇦" },
  { code: "+53", name: "Cuba", flag: "🇨🇺" },
  { code: "+1-876", name: "Jamaica", flag: "🇯🇲" },
  { code: "+1-868", name: "Trinidad and Tobago", flag: "🇹🇹" },
  { code: "+1-242", name: "Bahamas", flag: "🇧🇸" },
  { code: "+1-246", name: "Barbados", flag: "🇧🇧" },
  { code: "+1-809", name: "Dominican Republic", flag: "🇩🇴" },
  { code: "+1-787", name: "Puerto Rico", flag: "🇵🇷" },
  { code: "+1-758", name: "Saint Lucia", flag: "🇱🇨" },
  { code: "+1-473", name: "Grenada", flag: "🇬🇩" },
  { code: "+1-268", name: "Antigua and Barbuda", flag: "🇦🇬" },
  { code: "+1-784", name: "Saint Vincent and the Grenadines", flag: "🇻🇨" },
  { code: "+1-869", name: "Saint Kitts and Nevis", flag: "🇰🇳" },
  { code: "+1-767", name: "Dominica", flag: "🇩🇲" },

  // South America
  { code: "+54", name: "Argentina", flag: "🇦🇷" },
  { code: "+55", name: "Brazil", flag: "🇧🇷" },
  { code: "+56", name: "Chile", flag: "🇨🇱" },
  { code: "+57", name: "Colombia", flag: "🇨🇴" },
  { code: "+58", name: "Venezuela", flag: "🇻🇪" },
  { code: "+51", name: "Peru", flag: "🇵🇪" },
  { code: "+593", name: "Ecuador", flag: "🇪🇨" },
  { code: "+591", name: "Bolivia", flag: "🇧🇴" },
  { code: "+595", name: "Paraguay", flag: "🇵🇾" },
  { code: "+598", name: "Uruguay", flag: "🇺🇾" },
  { code: "+592", name: "Guyana", flag: "🇬🇾" },
  { code: "+597", name: "Suriname", flag: "🇸🇷" },

  // Africa
  { code: "+20", name: "Egypt", flag: "🇪🇬" },
  { code: "+212", name: "Morocco", flag: "🇲🇦" },
  { code: "+216", name: "Tunisia", flag: "🇹🇳" },
  { code: "+213", name: "Algeria", flag: "🇩🇿" },
  { code: "+218", name: "Libya", flag: "🇱🇾" },
  { code: "+251", name: "Ethiopia", flag: "🇪🇹" },
  { code: "+254", name: "Kenya", flag: "🇰🇪" },
  { code: "+255", name: "Tanzania", flag: "🇹🇿" },
  { code: "+256", name: "Uganda", flag: "🇺🇬" },
  { code: "+250", name: "Rwanda", flag: "🇷🇼" },
  { code: "+257", name: "Burundi", flag: "🇧🇮" },
  { code: "+252", name: "Somalia", flag: "🇸🇴" },
  { code: "+263", name: "Zimbabwe", flag: "🇿🇼" },
  { code: "+260", name: "Zambia", flag: "🇿🇲" },
  { code: "+267", name: "Botswana", flag: "🇧🇼" },
  { code: "+264", name: "Namibia", flag: "🇳🇦" },
  { code: "+258", name: "Mozambique", flag: "🇲🇿" },
  { code: "+265", name: "Malawi", flag: "🇲🇼" },
  { code: "+233", name: "Ghana", flag: "🇬🇭" },
  { code: "+234", name: "Nigeria", flag: "🇳🇬" },
  { code: "+225", name: "Ivory Coast", flag: "🇨🇮" },
  { code: "+221", name: "Senegal", flag: "🇸🇳" },
  { code: "+237", name: "Cameroon", flag: "🇨🇲" },
  { code: "+243", name: "DR Congo", flag: "🇨🇩" },
  { code: "+242", name: "Republic of the Congo", flag: "🇨🇬" },
  { code: "+244", name: "Angola", flag: "🇦🇴" },
  { code: "+220", name: "Gambia", flag: "🇬🇲" },
  { code: "+224", name: "Guinea", flag: "🇬🇳" },
  { code: "+223", name: "Mali", flag: "🇲🇱" },
  { code: "+227", name: "Niger", flag: "🇳🇪" },
  { code: "+226", name: "Burkina Faso", flag: "🇧🇫" },
  { code: "+228", name: "Togo", flag: "🇹🇬" },
  { code: "+229", name: "Benin", flag: "🇧🇯" },
  { code: "+231", name: "Liberia", flag: "🇱🇷" },
  { code: "+232", name: "Sierra Leone", flag: "🇸🇱" },
  { code: "+235", name: "Chad", flag: "🇹🇩" },
  { code: "+236", name: "Central African Republic", flag: "🇨🇫" },
  { code: "+238", name: "Cape Verde", flag: "🇨🇻" },
  { code: "+239", name: "São Tomé and Príncipe", flag: "🇸🇹" },
  { code: "+240", name: "Equatorial Guinea", flag: "🇬🇶" },
  { code: "+241", name: "Gabon", flag: "🇬🇦" },
  { code: "+245", name: "Guinea-Bissau", flag: "🇬🇼" },
  { code: "+249", name: "Sudan", flag: "🇸🇩" },
  { code: "+211", name: "South Sudan", flag: "🇸🇸" },
  { code: "+253", name: "Djibouti", flag: "🇩🇯" },
  { code: "+269", name: "Comoros", flag: "🇰🇲" },
  { code: "+230", name: "Mauritius", flag: "🇲🇺" },
  { code: "+261", name: "Madagascar", flag: "🇲🇬" },
  { code: "+262", name: "Réunion", flag: "🇷🇪" },
  { code: "+268", name: "Eswatini", flag: "🇸🇿" },
  { code: "+266", name: "Lesotho", flag: "🇱🇸" },
  { code: "+290", name: "Saint Helena", flag: "🇸🇭" },
  { code: "+291", name: "Eritrea", flag: "🇪🇷" },

  // Oceania
  { code: "+679", name: "Fiji", flag: "🇫🇯" },
  { code: "+675", name: "Papua New Guinea", flag: "🇵🇬" },
  { code: "+677", name: "Solomon Islands", flag: "🇸🇧" },
  { code: "+678", name: "Vanuatu", flag: "🇻🇺" },
  { code: "+685", name: "Samoa", flag: "🇼🇸" },
  { code: "+676", name: "Tonga", flag: "🇹🇴" },
  { code: "+686", name: "Kiribati", flag: "🇰🇮" },
  { code: "+688", name: "Tuvalu", flag: "🇹🇻" },
  { code: "+674", name: "Nauru", flag: "🇳🇷" },
  { code: "+680", name: "Palau", flag: "🇵🇼" },
  { code: "+691", name: "Micronesia", flag: "🇫🇲" },
  { code: "+692", name: "Marshall Islands", flag: "🇲🇭" },
  { code: "+682", name: "Cook Islands", flag: "🇨🇰" },
  { code: "+683", name: "Niue", flag: "🇳🇺" },
  { code: "+690", name: "Tokelau", flag: "🇹🇰" },
  { code: "+672", name: "Norfolk Island", flag: "🇳🇫" },
];

const SORTED_COUNTRY_CODES = [...COUNTRY_CODES].sort(
  (a, b) => b.code.length - a.code.length
);

function formatMoney(currency: string, amount: number): string {
  return `${currency}${amount.toLocaleString(undefined, {
    minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

export default function BookingActivityForm({ activity }: BookingActivityFormProps) {
  const booking = activity.bookingConfig;
  const deal = activity.flashDeal?.enabled ? activity.flashDeal : undefined;
  const dealEndsAt = deal?.endsAt;
  const [dealCountdown, setDealCountdown] = useState(() => getCountdownParts(dealEndsAt));
  const [mounted, setMounted] = useState(false);
  const dateInputRef = useRef<HTMLInputElement | null>(null);
  const phoneBoxRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!dealEndsAt) return;

    let intervalId: ReturnType<typeof setInterval> | null = null;
    let timeoutId: ReturnType<typeof setTimeout> | null = null;

    const syncCountdown = () => {
      const next = getCountdownParts(dealEndsAt);
      setDealCountdown(next);
      if (!next.active && intervalId) {
        clearInterval(intervalId);
        intervalId = null;
      }
    };

    syncCountdown();

    // Align ticks to the next whole second and pause while tab is hidden to save CPU/battery
    const startInterval = () => {
      if (intervalId) return;
      intervalId = setInterval(() => {
        if (typeof document !== "undefined" && document.hidden) return;
        syncCountdown();
      }, 1000);
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        if (intervalId) {
          clearInterval(intervalId);
          intervalId = null;
        }
        if (timeoutId) {
          clearTimeout(timeoutId);
          timeoutId = null;
        }
      } else {
        syncCountdown();
        const msToNextSecond = 1000 - (Date.now() % 1000);
        timeoutId = setTimeout(() => {
          syncCountdown();
          startInterval();
        }, msToNextSecond);
      }
    };

    const msToNextSecond = 1000 - (Date.now() % 1000);
    timeoutId = setTimeout(() => {
      syncCountdown();
      startInterval();
    }, msToNextSecond);

    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      if (timeoutId) clearTimeout(timeoutId);
      if (intervalId) clearInterval(intervalId);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [dealEndsAt]);

  const hasActiveDeal = Boolean(deal && dealCountdown.active);

  const [date, setDate] = useState("");
  const [guests, setGuests] = useState(booking?.defaultGuests ?? 1);
  const [adults, setAdults] = useState(booking?.defaultAdults ?? 2);
  const [childrenCount, setChildrenCount] = useState(booking?.defaultChildren ?? 0);
  const [infants, setInfants] = useState(booking?.defaultInfants ?? 0);
  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [selectedCountry, setSelectedCountry] = useState<CountryCodeOption>(
    COUNTRY_CODES[0]
  );
  const [phoneDropdownOpen, setPhoneDropdownOpen] = useState(false);
  const [countryQuery, setCountryQuery] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [pickupLocation, setPickupLocation] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [confirmedSummary, setConfirmedSummary] = useState<ConfirmedBookingSummary | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!phoneDropdownOpen) return;

    const handleOutside = (event: MouseEvent | TouchEvent) => {
      if (phoneBoxRef.current && !phoneBoxRef.current.contains(event.target as Node)) {
        setPhoneDropdownOpen(false);
      }
    };

    document.addEventListener("mousedown", handleOutside, { passive: true });
    document.addEventListener("touchstart", handleOutside, { passive: true });

    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("touchstart", handleOutside);
    };
  }, [phoneDropdownOpen]);

  const filteredCountries = useMemo(() => {
    const q = countryQuery.trim().toLowerCase();
    if (!q) return COUNTRY_CODES;
    return COUNTRY_CODES.filter(
      (c) => c.name.toLowerCase().includes(q) || c.code.toLowerCase().includes(q)
    );
  }, [countryQuery]);

  const isTiered = activity.pricing?.mode === "tiered";
  const currency = activity.pricing?.currency || activity.currency || "$";

  const baseTotalPrice = useMemo(
    () =>
      calculateActivityTotal(activity, {
        adults,
        children: childrenCount,
        infants,
        guests,
      }),
    [activity, adults, childrenCount, infants, guests]
  );

  const totalHeadcount = isTiered ? adults + childrenCount + infants : guests;

  const discountedTotalPrice =
    hasActiveDeal && deal
      ? Number((baseTotalPrice * (1 - deal.discountPercent / 100)).toFixed(2))
      : baseTotalPrice;

  const displayUnitPrice =
    hasActiveDeal && deal ? deal.flashPricePerPerson : activity.pricePerPerson;

  const perPersonUnitRate =
    activity.pricing?.mode === "per-person"
      ? activity.pricing.perPersonPrice ?? activity.pricePerPerson
      : activity.pricePerPerson;

  const openDatePicker = useCallback(() => {
    const input = dateInputRef.current;
    if (!input) return;
    input.focus();
    if (typeof input.showPicker === "function") {
      try {
        input.showPicker();
      } catch {
        // Fallback to native browser focus/click behavior
      }
    }
  }, []);

  const scrollToBookingForm = useCallback(() => {
    const el = document.getElementById("booking-form-section");
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, []);

  const handlePhoneChange = useCallback((value: string) => {
    const compact = value.replace(/[\s()-]/g, "");
    if (compact.startsWith("+") || compact.startsWith("00")) {
      const normalized = compact.startsWith("00") ? `+${compact.slice(2)}` : compact;
      const match = SORTED_COUNTRY_CODES.find((c) => normalized.startsWith(c.code));
      if (match) {
        setSelectedCountry(match);
        setCustomerPhone(normalized.slice(match.code.length));
        return;
      }
    }
    setCustomerPhone(value);
  }, []);

  const handleBookingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setConfirmedSummary(null);

    if (!date) {
      setErrorMessage("Please select a tour date.");
      return;
    }
    if (!customerName.trim() || !customerEmail.trim() || !customerPhone.trim()) {
      setErrorMessage("Please complete your name, email, and phone/WhatsApp.");
      return;
    }

    const cleanedDigits = customerPhone.trim().replace(/^0+/, "");
    const phoneWithCountryCode = cleanedDigits.startsWith("+")
      ? cleanedDigits
      : `${selectedCountry.code} ${cleanedDigits}`;

    setSubmitting(true);

    try {
      const res = await fetch("/api/activities/confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          activityTitle: activity.title,
          activitySlug: activity.slug,
          date,
          guests: {
            adults: isTiered ? adults : totalHeadcount,
            children: isTiered ? childrenCount : 0,
            infants: isTiered ? infants : 0,
            total: totalHeadcount,
          },
          currency,
          totalAmount: discountedTotalPrice,
          discountPercent: hasActiveDeal && deal ? deal.discountPercent : null,
          customer: {
            name: customerName.trim(),
            email: customerEmail.trim(),
            phone: phoneWithCountryCode,
            pickupLocation: pickupLocation.trim(),
          },
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMessage(data.error || "Could not send confirmation email.");
        return;
      }

      const formattedTotal = formatMoney(currency, discountedTotalPrice);
      setConfirmedSummary({
        email: customerEmail.trim(),
        date,
        guests: totalHeadcount,
        total: formattedTotal,
        message: data.message || `Confirmation email sent to ${customerEmail.trim()}.`,
      });
    } catch {
      setErrorMessage("Network error while sending confirmation email. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };


  const mobileBottomBar = (
    <div
      className="fixed bottom-0 inset-x-0 z-50 lg:hidden bg-black rounded-t-[5rem] border-t border-black px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] flex flex-col items-center justify-center gap-3 text-center"
      style={{
        transform: "translate3d(0, 0, 0)",
        fontFamily:
          '"Google Sans", "Open Sans", Roboto, -apple-system, BlinkMacSystemFont, Arial, sans-serif',
      }}
    >
      <div className="w-full leading-tight text-center">
        <div className="flex items-baseline justify-center gap-1.5 flex-wrap">
          <span className="text-[12px] text-white font-semibold">From</span>

          <span className="text-[20px] font-bold text-[#00ff00] tabular-nums">
            {formatMoney(currency, displayUnitPrice)}
          </span>

          <span className="text-[12px] text-white">/ person</span>
        </div>

        <div className="text-[12px] text-white text-center">
          {/* Total:{" "}
          <span className="text-[#00ff00] font-bold tabular-nums">
            {formatMoney(currency, discountedTotalPrice)}
          </span> */}

          {activity.freeCancellation && (
            <span className="text-[#00ff00] font-semibold">
              {" "}
              ✓ {activity.cancellationNote ?? "Free cancellation"}
            </span>
          )}
        </div>
      </div>

      <button
        type="button"
        onClick={scrollToBookingForm}
        className="shrink-0 rounded-full bg-[#00ff00] text-black px-8 py-3 text-[13px] font-bold tracking-wide hover:brightness-110 transition-all cursor-pointer"
      >
        {booking?.submitLabel ?? "Reserve Now"}
      </button>
    </div>
  );


  return (
    <>
      {mounted && typeof document !== "undefined"
        ? createPortal(mobileBottomBar, document.body)
        : mobileBottomBar}

      {/* Main Booking Card (positioned at bottom on mobile, right column on desktop) */}
      <aside
        id="booking-form-section"
        className="order-last lg:order-none bg-black rounded-[2rem] p-6 pb-28 sm:p-7 lg:pb-7 space-y-5 text-white border border-white/10"
        style={{
          fontFamily:
            '"Google Sans", "Open Sans", Roboto, -apple-system, BlinkMacSystemFont, Arial, sans-serif',
        }}
      >
        {hasActiveDeal && deal && (
          <div className="bg-[#0c0e0c] rounded-2xl p-3.5 flex flex-col items-center text-center lg:flex-row lg:items-center lg:justify-between lg:text-left gap-2 text-[12px]">
            <span className="inline-flex items-center gap-1.5 font-bold text-[#00ff00]">
              <Flame className="w-4 h-4 shrink-0" />
              {deal.discountPercent}% OFF Flash Offer
            </span>
            <span className="font-bold text-white tabular-nums">
              Ends {dealCountdown.hours}:{dealCountdown.minutes}:{dealCountdown.seconds}
            </span>
          </div>
        )}

        <div className="space-y-1">
          <div className="flex flex-col items-center text-center lg:flex-row lg:items-baseline lg:justify-between lg:text-left gap-2">
            <div className="flex flex-col items-center lg:items-start">
              <span className="text-[12px] uppercase tracking-wider text-white font-bold block">
                {hasActiveDeal ? "Flash Deal From" : "From"}
              </span>
              <div className="flex items-baseline justify-center lg:justify-start gap-2">
                <span className="text-[26px] font-bold text-[#00ff00]">
                  {formatMoney(currency, displayUnitPrice)}
                </span>
                {hasActiveDeal && (
                  <span className="text-[14px] line-through text-white/70">
                    {formatMoney(currency, activity.pricePerPerson)}
                  </span>
                )}
                <span className="text-[14px] text-white">/ person</span>
              </div>
            </div>
            <span className="text-[12px] font-semibold text-white bg-[#0c0e0c] px-3 py-1 rounded-full">
              {activity.duration}
            </span>
          </div>
        </div>

        <form onSubmit={handleBookingSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="booking-date-input"
              onClick={openDatePicker}
              className="block text-center lg:text-left text-[12px] font-bold uppercase tracking-wider text-white mb-1.5 cursor-pointer"
            >
              {booking?.dateLabel ?? "Select Date"}
            </label>
            <input
              id="booking-date-input"
              ref={dateInputRef}
              type="date"
              value={date}
              onClick={openDatePicker}
              onChange={(e) => setDate(e.target.value)}
              required
              className="w-full bg-[#0c0e0c] rounded-xl px-4 py-2.5 text-[16px] text-white focus:outline-none focus:ring-2 focus:ring-[#00ff00] cursor-pointer"
            />
          </div>

          {isTiered && activity.pricing.mode === "tiered" ? (
            <div className="bg-[#0c0e0c] rounded-2xl p-4 space-y-3">
              <span className="block text-[12px] font-bold uppercase tracking-wider text-white">
                Guests by Age
              </span>

              <div className="flex items-center justify-between gap-3">
                <div>
                  <span className="text-[14px] font-bold text-white block">Adult</span>
                  <span className="text-[12px] text-white">
                    {formatMoney(currency, activity.pricing.adultPrice)} / person
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setAdults((n: number) => Math.max(booking?.minAdults ?? 1, n - 1))}
                    className="w-8 h-8 rounded-full bg-black text-white font-bold cursor-pointer"
                  >
                    -
                  </button>
                  <span className="w-6 text-center text-[14px] font-bold">{adults}</span>
                  <button
                    type="button"
                    onClick={() => setAdults((n: number) => Math.min(booking?.maxGuests ?? 15, n + 1))}
                    className="w-8 h-8 rounded-full bg-black text-white font-bold cursor-pointer"
                  >
                    +
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between gap-3">
                <div>
                  <span className="text-[14px] font-bold text-white block">
                    Child ({activity.pricing.childAgeLabel ?? "3 yo to 11 yo"})
                  </span>
                  <span className="text-[12px] text-white">
                    {formatMoney(currency, activity.pricing.childPrice)} / person
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setChildrenCount((n: number) => Math.max(0, n - 1))}
                    className="w-8 h-8 rounded-full bg-black text-white font-bold cursor-pointer"
                  >
                    -
                  </button>
                  <span className="w-6 text-center text-[14px] font-bold">{childrenCount}</span>
                  <button
                    type="button"
                    onClick={() =>
                      setChildrenCount((n: number) => Math.min(booking?.maxGuests ?? 15, n + 1))
                    }
                    className="w-8 h-8 rounded-full bg-black text-white font-bold cursor-pointer"
                  >
                    +
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between gap-3">
                <div>
                  <span className="text-[14px] font-bold text-white block">
                    Infant ({activity.pricing.infantAgeLabel ?? "Under 3 yo"})
                  </span>
                  <span className="text-[12px] text-white">
                    {activity.pricing.infantPrice === 0
                      ? "Free"
                      : `${formatMoney(currency, activity.pricing.infantPrice)} / person`}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setInfants((n: number) => Math.max(0, n - 1))}
                    className="w-8 h-8 rounded-full bg-black text-white font-bold cursor-pointer"
                  >
                    -
                  </button>
                  <span className="w-6 text-center text-[14px] font-bold">{infants}</span>
                  <button
                    type="button"
                    onClick={() => setInfants((n: number) => Math.min(booking?.maxGuests ?? 15, n + 1))}
                    className="w-8 h-8 rounded-full bg-black text-white font-bold cursor-pointer"
                  >
                    +
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-[#0c0e0c] rounded-2xl p-4 flex items-center justify-between gap-3">
              <div>
                <span className="text-[14px] font-bold text-white block">Guests</span>
                <span className="text-[12px] text-white">
                  {formatMoney(currency, perPersonUnitRate)} / person
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setGuests((n: number) => Math.max(booking?.minGuests ?? 1, n - 1))}
                  className="w-8 h-8 rounded-full bg-black text-white font-bold cursor-pointer"
                >
                  -
                </button>
                <span className="w-6 text-center text-[14px] font-bold">{guests}</span>
                <button
                  type="button"
                  onClick={() => setGuests((n: number) => Math.min(booking?.maxGuests ?? 15, n + 1))}
                  className="w-8 h-8 rounded-full bg-black text-white font-bold cursor-pointer"
                >
                  +
                </button>
              </div>
            </div>
          )}

          <div className="space-y-3 pt-1">
            <input
              type="text"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder={booking?.namePlaceholder ?? "Full Name"}
              required
              className="w-full bg-[#0c0e0c] rounded-xl px-4 py-2.5 text-[16px] text-white placeholder:text-white/80 focus:outline-none focus:ring-2 focus:ring-[#00ff00]"
            />
            <input
              type="email"
              value={customerEmail}
              onChange={(e) => setCustomerEmail(e.target.value)}
              placeholder={booking?.emailPlaceholder ?? "Email Address"}
              required
              className="w-full bg-[#0c0e0c] rounded-xl px-4 py-2.5 text-[16px] text-white placeholder:text-white/80 focus:outline-none focus:ring-2 focus:ring-[#00ff00]"
            />

            <div ref={phoneBoxRef} className="relative">
              <div className="flex items-center bg-[#0c0e0c] rounded-xl focus-within:ring-2 focus-within:ring-[#00ff00]">
                <button
                  type="button"
                  onClick={() => {
                    setPhoneDropdownOpen((prev) => !prev);
                    setCountryQuery("");
                  }}
                  aria-label="Select country code"
                  aria-expanded={phoneDropdownOpen}
                  className="shrink-0 flex items-center gap-1.5 pl-3.5 pr-2.5 py-2.5 border-r border-white/15 text-[16px] font-bold text-white hover:text-[#00ff00] cursor-pointer"
                >
                  <span>{selectedCountry.flag}</span>
                  <span className="tabular-nums">{selectedCountry.code}</span>
                  <ChevronDown
                    className={`w-4 h-4 text-[#00ff00] transition-transform ${phoneDropdownOpen ? "rotate-180" : ""
                      }`}
                  />
                </button>

                <input
                  type="tel"
                  value={customerPhone}
                  onFocus={() => setPhoneDropdownOpen(true)}
                  onClick={() => setPhoneDropdownOpen(true)}
                  onChange={(e) => handlePhoneChange(e.target.value)}
                  placeholder={booking?.phonePlaceholder ?? "whatsapp Number"}
                  required
                  className="w-full min-w-0 bg-transparent px-3.5 py-2.5 text-[16px] text-white placeholder:text-white/80 focus:outline-none"
                />
              </div>

              {phoneDropdownOpen && (
                <div className="absolute left-0 right-0 mt-1.5 z-40 bg-black border border-white/15 rounded-2xl p-2.5 shadow-2xl space-y-2">
                  <div className="relative">
                    <Search className="w-4 h-4 text-[#00ff00] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={countryQuery}
                      onChange={(e) => setCountryQuery(e.target.value)}
                      placeholder="Search country or code..."
                      className="w-full bg-[#0c0e0c] rounded-xl pl-9 pr-3 py-2 text-[16px] text-white placeholder:text-white/70 focus:outline-none focus:ring-1 focus:ring-[#00ff00]"
                    />
                  </div>

                  <div className="max-h-48 overflow-y-auto space-y-0.5">
                    {filteredCountries.length === 0 ? (
                      <p className="text-[14px] text-white/70 px-3 py-2">No country found</p>
                    ) : (
                      filteredCountries.map((option) => {
                        const isSelected =
                          option.name === selectedCountry.name &&
                          option.code === selectedCountry.code;
                        return (
                          <button
                            key={`${option.name}-${option.code}`}
                            type="button"
                            onClick={() => {
                              setSelectedCountry(option);
                              setPhoneDropdownOpen(false);
                              setCountryQuery("");
                            }}
                            className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-left text-[15px] transition-colors cursor-pointer ${isSelected
                              ? "bg-[#00ff00] text-black font-bold"
                              : "text-white hover:bg-[#0c0e0c] hover:text-[#00ff00]"
                              }`}
                          >
                            <span className="flex items-center gap-2 truncate">
                              <span>{option.flag}</span>
                              <span className="truncate">{option.name}</span>
                            </span>
                            <span className="font-bold tabular-nums shrink-0">{option.code}</span>
                          </button>
                        );
                      })
                    )}
                  </div>
                </div>
              )}
            </div>

            <input
              type="text"
              value={pickupLocation}
              onChange={(e) => setPickupLocation(e.target.value)}
              placeholder={booking?.pickupPlaceholder ?? "Hotel / Pickup & Dropoff Location"}
              className="w-full bg-[#0c0e0c] rounded-xl px-4 py-2.5 text-[16px] text-white placeholder:text-white/80 focus:outline-none focus:ring-2 focus:ring-[#00ff00]"
            />
          </div>

          <div className="bg-[#0c0e0c] rounded-2xl p-4 space-y-1.5">
            <div className="flex items-center justify-between text-[14px] text-white">
              <span>
                Total ({totalHeadcount} {totalHeadcount === 1 ? "guest" : "guests"})
              </span>
              <div className="flex items-baseline gap-2">
                {hasActiveDeal && (
                  <span className="text-[13px] line-through text-white/70">
                    {formatMoney(currency, baseTotalPrice)}
                  </span>
                )}
                <span className="text-[20px] font-bold text-[#00ff00]">
                  {formatMoney(currency, discountedTotalPrice)}
                </span>
              </div>
            </div>
            {activity.freeCancellation && (
              <p className="text-[12px] text-white">
                ✓ {activity.cancellationNote ?? "Free cancellation up to 24h before"}
              </p>
            )}
            <p className="text-[12px] text-white">
              ⚡ {booking?.instantConfirmationText ?? "Instant confirmation"}
            </p>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3.5 px-5 rounded-xl bg-[#00ff00] text-black text-[14px] font-bold uppercase tracking-wider hover:brightness-110 disabled:opacity-60 transition-all cursor-pointer"
          >
            {submitting ? "Sending Confirmation..." : booking?.submitLabel ?? "Reserve Now"}
          </button>

          {errorMessage && (
            <div
              role="alert"
              className="bg-black border border-[#00ff00]/40 rounded-2xl p-4 text-[14px] font-semibold text-white"
            >
              {errorMessage}
            </div>
          )}

          {confirmedSummary && (
            <div
              role="status"
              aria-live="polite"
              className="bg-black border border-[#000]/50 rounded-2xl p-4 sm:p-5 space-y-3 text-white"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-5 h-5 text-[#00ff00] shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <p className="text-[15px] font-bold text-white leading-snug">
                      {confirmedSummary.message}
                    </p>
                    <p className="text-[14px] text-white leading-relaxed">
                      Confirmation sent to{" "}
                      <span className="font-bold text-[#00ff00]">{confirmedSummary.email}</span>
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setConfirmedSummary(null)}
                  aria-label="Dismiss confirmation message"
                  className="p-1 rounded-full text-white hover:text-[#00ff00] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="bg-[#0c0e0c] rounded-xl px-4 py-3 text-[14px] text-white flex flex-wrap items-center justify-between gap-2">
                <span>
                  Date: <strong className="text-white">{confirmedSummary.date}</strong>
                </span>
                <span>
                  Guests: <strong className="text-white">{confirmedSummary.guests}</strong>
                </span>
                <span>
                  Total: <strong className="text-[#00ff00]">{confirmedSummary.total}</strong>
                </span>
              </div>
            </div>
          )}
        </form>
      </aside>
    </>
  );
}




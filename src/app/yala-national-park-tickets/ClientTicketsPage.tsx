"use client";

import { useState, useMemo, useEffect, useCallback, memo } from "react";
import Image from "next/image";
import Link from "next/link";
import { countries } from "countries-list";
import { AutoSEOWrapper } from "@/components/AutoSEOWrapper";
import {
  Calendar,
  Globe,
  Mail,
  MessageSquare,
  User,
  Ticket,
  Send,
  Plus,
  Minus,
  Loader2,
  ShieldCheck,
  Phone,
  Car,
  Users,
  Info,
  ArrowRight,
  ArrowUpRight,
} from "lucide-react";
import { cn } from "@/lib/utils";
import TicketsFAQSection from "@/components/TicketsFAQSection";

// Pricing Constants in LKR (Locals & Vehicles only)
const RATES = {
  LOCAL_ADULT: 150,
  LOCAL_CHILD: 100,
  INFANT: 0,

  VEHICLE_JEEP: 300,
  VEHICLE_CAR: 150,
  VEHICLE_BUS: 500,

  SERVICE_LOCAL: 400,
  VAT_RATE: 0.18,
};

const FALLBACK_RATE = 327;
const DEFAULT_RATE = 330;

export default function ClientTicketsPage() {
  const [exchangeRate, setExchangeRate] = useState(DEFAULT_RATE);
  const [isLiveRate, setIsLiveRate] = useState(false);

  // --- 1. VISITOR COUNTS STATE ---
  const [foreignAdults, setForeignAdults] = useState(1);
  const [foreignChildren, setForeignChildren] = useState(0);
  const [saarcAdults, setSaarcAdults] = useState(0);
  const [saarcChildren, setSaarcChildren] = useState(0);
  const [localAdults, setLocalAdults] = useState(0);
  const [localChildren, setLocalChildren] = useState(0);
  const [infants, setInfants] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    fetch("https://open.er-api.com/v6/latest/USD", { signal: controller.signal })
      .then((res) => {
        if (!res.ok) throw new Error("Rate fetch failed");
        return res.json();
      })
      .then((data) => {
        if (data?.rates?.LKR) {
          setExchangeRate(data.rates.LKR);
          setIsLiveRate(true);
        }
      })
      .catch((err) => {
        if (err?.name === "AbortError") return;
        setExchangeRate(FALLBACK_RATE);
        setIsLiveRate(false);
      });

    return () => controller.abort();
  }, []);

  // --- 2. VEHICLE COUNTS STATE ---
  const [jeeps, setJeeps] = useState(1);
  const [cars, setCars] = useState(0);
  const [buses, setBuses] = useState(0);

  const totalPassengersCount =
    foreignAdults +
    foreignChildren +
    saarcAdults +
    saarcChildren +
    localAdults +
    localChildren +
    infants;

  const minJeepsRequired =
    totalPassengersCount > 0 ? Math.max(1, Math.ceil(totalPassengersCount / 8)) : 0;

  useEffect(() => {
    setJeeps(minJeepsRequired);
  }, [minJeepsRequired]);

  // --- 3. GUEST INFO FORM STATE ---
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phoneCode, setPhoneCode] = useState("+94");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [country, setCountry] = useState("");
  const [date, setDate] = useState("");
  const [message, setMessage] = useState("");

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [notification, setNotification] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  // --- 4. COUNTRIES LIST ---
  const countryList = useMemo(() => {
    return Object.entries(countries)
      .map(([code, data]) => ({
        code,
        name: data.name,
        phoneCode: `+${data.phone}`,
      }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, []);

  const handleCountryChange = useCallback(
    (nextCountry: string) => {
      setCountry(nextCountry);
      const matched = countryList.find((c) => c.name === nextCountry);
      if (matched) setPhoneCode(matched.phoneCode);
    },
    [countryList]
  );

  // --- 5. DWC FEE PRICING CALCULATION ---
  const pricing = useMemo(() => {
    const foreignAdultRateLKR = 25 * exchangeRate;
    const foreignChildRateLKR = 15 * exchangeRate;
    const saarcAdultRateLKR = 20 * exchangeRate;
    const saarcChildRateLKR = 10 * exchangeRate;

    const entryFeesLKR =
      foreignAdults * foreignAdultRateLKR +
      foreignChildren * foreignChildRateLKR +
      saarcAdults * saarcAdultRateLKR +
      saarcChildren * saarcChildRateLKR +
      localAdults * RATES.LOCAL_ADULT +
      localChildren * RATES.LOCAL_CHILD;

    const vehicleFeesLKR =
      jeeps * RATES.VEHICLE_JEEP +
      cars * RATES.VEHICLE_CAR +
      buses * RATES.VEHICLE_BUS;

    const hasForeigners =
      foreignAdults + foreignChildren + saarcAdults + saarcChildren > 0;

    const serviceFeeLKR =
      totalPassengersCount > 0
        ? (hasForeigners ? 10 * exchangeRate : RATES.SERVICE_LOCAL) *
        (jeeps + cars + buses)
        : 0;

    const subtotalLKR = entryFeesLKR + vehicleFeesLKR + serviceFeeLKR;
    const vatLKR = subtotalLKR * RATES.VAT_RATE;
    const convenienceFeeLKR = (subtotalLKR + vatLKR) * 0.1;
    const totalLKR = subtotalLKR + vatLKR + convenienceFeeLKR;

    return {
      entryFeesLKR,
      entryFeesUSD: entryFeesLKR / exchangeRate,
      vehicleFeesLKR,
      vehicleFeesUSD: vehicleFeesLKR / exchangeRate,
      serviceFeeLKR,
      serviceFeeUSD: serviceFeeLKR / exchangeRate,
      subtotalLKR,
      subtotalUSD: subtotalLKR / exchangeRate,
      vatLKR,
      vatUSD: vatLKR / exchangeRate,
      convenienceFeeLKR,
      convenienceFeeUSD: convenienceFeeLKR / exchangeRate,
      totalLKR,
      totalUSD: totalLKR / exchangeRate,
    };
  }, [
    foreignAdults,
    foreignChildren,
    saarcAdults,
    saarcChildren,
    localAdults,
    localChildren,
    jeeps,
    cars,
    buses,
    exchangeRate,
    totalPassengersCount,
  ]);

  // --- 6. SUBMIT PERMIT RESERVATION ---
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setNotification(null);

    const payload = {
      name,
      phone: `${phoneCode}${phoneNumber}`,
      email,
      date,
      country,
      message,
      foreignAdults,
      foreignChildren,
      saarcAdults,
      saarcChildren,
      localAdults,
      localChildren,
      infants,
      jeeps,
      cars,
      buses,
      pricing,
    };

    try {
      const res = await fetch("/api/book-tickets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) throw new Error("API responded with an error");

      setNotification({
        type: "success",
        message:
          "Permit inquiry submitted successfully! Our agent will contact you shortly.",
      });
      setName("");
      setEmail("");
      setPhoneNumber("");
      setMessage("");
    } catch {
      setNotification({
        type: "error",
        message:
          "Failed to submit booking request. Please check your connection and try again.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const today = useMemo(() => new Date().toLocaleDateString("en-ca"), []);

  const foreignAdultFormatted = (25 * exchangeRate).toLocaleString("en-US", {
    maximumFractionDigits: 0,
  });
  const foreignChildFormatted = (15 * exchangeRate).toLocaleString("en-US", {
    maximumFractionDigits: 0,
  });
  const saarcAdultFormatted = (20 * exchangeRate).toLocaleString("en-US", {
    maximumFractionDigits: 0,
  });
  const saarcChildFormatted = (10 * exchangeRate).toLocaleString("en-US", {
    maximumFractionDigits: 0,
  });

  return (
    <>
      <main className="relative min-h-screen text-white bg-transparent selection:bg-[#00ff00] selection:text-black font-sans pb-16">
        {/* ================= BACKGROUND INTERCEPT (NO BLUR, NO NOISE SVG) ================= */}
        <div className="fixed inset-0 z-0 pointer-events-none">
          <Image
            src="/uploads/1748935199061-20250603_1239_Leopard%20Emerges%20from%20Darkness_simple_compose_01jwt9yv7qect8krxy794bcr23.webp"
            alt="Yala Leopard Emerging from Darkness"
            fill
            priority
            sizes="100vw"
            className="object-cover"
            quality={70}
          />
          <div className="absolute inset-0 bg-gradient-to-b from-black/90 via-black/5 to-black/90" />
          <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-transparent to-black/80" />
        </div>

        {/* ================= CONTENT BODY ================= */}
        <div className="relative z-10 pt-32 px-4 md:px-8 max-w-7xl mx-auto">
          {/* Header Banner */}
          <div className="relative z-10 flex flex-col items-center gap-2 text-center mb-16 px-4">
            <div className="inline-block bg-black/80 px-8 py-3.5 rounded-full shadow-2xl border border-white/5">
              <h1 className="text-[15px] font-black text-white tracking-[0.2em]">
                Permit Calculator
              </h1>
            </div>

            <div className="inline-block bg-black/80 px-8 py-5 rounded-[2rem] max-w-[850px] mx-auto shadow-2xl border border-white/5">
              <p className="text-[15px] text-white/80 font-medium leading-relaxed italic">
                &ldquo;Plan your park entry costs instantly. Replicating the Department of Wildlife Conservation (DWC) formulas with real-time tax breakdown.&rdquo;
              </p>
            </div>

            <div className="inline-block">
              <Link
                href="/safari-packages"
                className="group flex items-center gap-2 bg-white text-black px-5 py-2 rounded-full shadow-lg hover:bg-[#00ff00]"
              >
                <span className="text-[10px] font-black uppercase tracking-widest">
                  Book Packages
                </span>
                <ArrowUpRight className="w-3 h-3" />
              </Link>
            </div>
          </div>

          {/* Grid Layout */}
          <div
            id="ticket-calculator"
            className="scroll-mt-32 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
          >
            {/* ================= LEFT COLUMN ================= */}
            <div className="lg:col-span-7 space-y-8">
              {/* Visitor Tiered Section */}
              <div className="bg-black/80 rounded-[2.5rem] p-6 md:p-8 shadow-2xl relative overflow-hidden">
                <h2 className="text-[15px] font-black text-white tracking-[0.2em] mb-6 flex items-center gap-3">
                  <Users className="text-[#00ff00] w-5 h-5 shrink-0" />
                  <span>1. Select Visitor Group Details</span>
                </h2>

                <p className="text-[13px] text-white/80 font-medium leading-relaxed italic mb-6">
                  - Note: If you are going on a Yala safari with a private 4x4 jeep and driver-guide, it is mandatory to select at least 1 Local Adult (representing the driver-guide&apos;s entry ticket) and 1 Jeep.
                </p>

                <div className="space-y-6">
                  <div className="space-y-4">
                    <span className="text-[10px] font-black tracking-widest text-[#00ff00] block border-b border-white/5 pb-2">
                      Foreign Visitors (Non-SAARC)
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <CounterCard
                        id="cnt-foreign-adult"
                        title="Foreign Adults"
                        subtitle={`$25.00 / LKR ${foreignAdultFormatted}`}
                        count={foreignAdults}
                        onInc={() => setForeignAdults((p) => p + 1)}
                        onDec={() => setForeignAdults((p) => Math.max(0, p - 1))}
                      />
                      <CounterCard
                        id="cnt-foreign-child"
                        title="Foreign Children"
                        subtitle={`6-12 yrs • $15.00 / LKR ${foreignChildFormatted}`}
                        count={foreignChildren}
                        onInc={() => setForeignChildren((p) => p + 1)}
                        onDec={() => setForeignChildren((p) => Math.max(0, p - 1))}
                      />
                    </div>
                  </div>

                  <div className="space-y-4 pt-2">
                    <span className="text-[10px] font-black tracking-widest text-[#00ff00] block border-b border-white/5 pb-2">
                      SAARC Nationals
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <CounterCard
                        id="cnt-saarc-adult"
                        title="SAARC Adults"
                        subtitle={`$20.00 / LKR ${saarcAdultFormatted}`}
                        count={saarcAdults}
                        onInc={() => setSaarcAdults((p) => p + 1)}
                        onDec={() => setSaarcAdults((p) => Math.max(0, p - 1))}
                      />
                      <CounterCard
                        id="cnt-saarc-child"
                        title="SAARC Children"
                        subtitle={`6-12 yrs • $10.00 / LKR ${saarcChildFormatted}`}
                        count={saarcChildren}
                        onInc={() => setSaarcChildren((p) => p + 1)}
                        onDec={() => setSaarcChildren((p) => Math.max(0, p - 1))}
                      />
                    </div>
                  </div>

                  <div className="space-y-4 pt-2">
                    <span className="text-[10px] font-black tracking-widest text-[#00ff00] block border-b border-white/5 pb-2">
                      Local Residents & Infants
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <CounterCard
                        id="cnt-local-adult"
                        title="Local Adults"
                        subtitle="LKR 150.00"
                        count={localAdults}
                        onInc={() => setLocalAdults((p) => p + 1)}
                        onDec={() => setLocalAdults((p) => Math.max(0, p - 1))}
                      />
                      <CounterCard
                        id="cnt-local-child"
                        title="Local Children"
                        subtitle="6-12 yrs • LKR 100.00"
                        count={localChildren}
                        onInc={() => setLocalChildren((p) => p + 1)}
                        onDec={() => setLocalChildren((p) => Math.max(0, p - 1))}
                      />
                      <CounterCard
                        id="cnt-infants"
                        title="Infants"
                        subtitle="Under 6 yrs • FREE"
                        count={infants}
                        onInc={() => setInfants((p) => p + 1)}
                        onDec={() => setInfants((p) => Math.max(0, p - 1))}
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Vehicle Registration Section */}
              <div className="bg-black/80 rounded-[2.5rem] p-6 md:p-8 shadow-2xl relative overflow-hidden">
                <h2 className="text-[15px] font-black text-white tracking-[0.2em] mb-6 flex items-center gap-3">
                  <Car className="text-[#00ff00] w-5 h-5 shrink-0" />
                  <span>2. Register Park Entry Vehicles</span>
                </h2>

                <p className="text-[15px] text-white/80 font-medium leading-relaxed italic mb-6">
                  Vehicles entering Yala National Park must pay a fixed trail admission charge.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <CounterCard
                    id="cnt-vehicle-jeep"
                    title="Jeeps / Vans"
                    subtitle="LKR 300.00"
                    count={jeeps}
                    onInc={() => setJeeps((p) => p + 1)}
                    onDec={() => setJeeps((p) => Math.max(minJeepsRequired, p - 1))}
                  />
                  <CounterCard
                    id="cnt-vehicle-car"
                    title="Cars / SUVs"
                    subtitle="LKR 150.00"
                    count={cars}
                    onInc={() => setCars((p) => p + 1)}
                    onDec={() => setCars((p) => Math.max(0, p - 1))}
                  />
                  <CounterCard
                    id="cnt-vehicle-bus"
                    title="Buses / Lorries"
                    subtitle="LKR 500.00"
                    count={buses}
                    onInc={() => setBuses((p) => p + 1)}
                    onDec={() => setBuses((p) => Math.max(0, p - 1))}
                  />
                </div>
              </div>

              {/* Explicit Fee Formula Explanation */}
              <div className="bg-black/80 rounded-[2.5rem] p-6 md:p-8 space-y-4 shadow-2xl">
                <div className="flex gap-3">
                  <Info className="text-[#00ff00] w-5 h-5 shrink-0 mt-0.5" />
                  <div>
                    <h3 className="text-[15px] font-black text-white tracking-[0.2em] leading-snug">
                      The Official DWC Calculation Formula
                    </h3>
                    <p className="text-[15px] text-white/80 font-medium leading-relaxed italic mt-1">
                      Permits are billed across four strict categories set by the Department of Wildlife Conservation (DWC):
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-2">
                  <div className="bg-white/5 p-4 rounded-[1.5rem] space-y-1.5">
                    <span className="text-[10px] font-black tracking-widest text-[#00ff00] block">
                      1. Entrance Fees
                    </span>
                    <p className="text-[13px] text-white/80 font-medium leading-relaxed italic">
                      Determined strictly by age and nationality. Infants under 6 enter for free. SAARC nationals receive a moderate discount, and locals are heavily subsidized.
                    </p>
                  </div>
                  <div className="bg-white/5 p-4 rounded-[1.5rem] space-y-1.5">
                    <span className="text-[10px] font-black tracking-widest text-[#00ff00] block">
                      2. Vehicle Fees
                    </span>
                    <p className="text-[13px] text-white/80 font-medium leading-relaxed italic">
                      Added for every vehicle entering the park boundary to maintain trails. Large tour buses/lorries pay a slightly higher charge.
                    </p>
                  </div>
                  <div className="bg-white/5 p-4 rounded-[1.5rem] space-y-1.5">
                    <span className="text-[10px] font-black tracking-widest text-[#00ff00] block">
                      3. Service Charge
                    </span>
                    <p className="text-[13px] text-white/80 font-medium leading-relaxed italic">
                      Flat fee applied per group. Billed at <strong className="text-white">$10 USD</strong> if any foreigner is present, or <strong className="text-white">LKR 400</strong> for local-only groups.
                    </p>
                  </div>
                  <div className="bg-white/5 p-4 rounded-[1.5rem] space-y-1.5">
                    <span className="text-[10px] font-black tracking-widest text-[#00ff00] block">
                      4. 18% VAT
                    </span>
                    <p className="text-[13px] text-white/80 font-medium leading-relaxed italic">
                      Sri Lankan VAT tax (18%) is applied directly on the combined subtotal of entry fees, vehicle admission charges, and the group service fee.
                    </p>
                  </div>
                </div>

                <div className="bg-[#00ff00]/10 p-4 rounded-[1.5rem] text-center">
                  <span className="font-mono text-[10px] text-[#00ff00] font-black tracking-widest block">
                    Subtotal = Passengers + Vehicle + Service Charge
                  </span>
                  <div className="h-px bg-[#00ff00]/10 my-2" />
                  <span className="font-mono text-[10px] text-[#00ff00] font-black tracking-widest block">
                    Permit Cost = Subtotal + 18% VAT + 2% Gateway Fee
                  </span>
                </div>
              </div>
            </div>

            {/* ================= RIGHT COLUMN ================= */}
            <div className="lg:col-span-5 space-y-8">
              {/* LIVE INVOICE RECEIPT */}
              <div className="bg-black/90 rounded-[2.5rem] p-8 text-white shadow-2xl relative overflow-hidden">
                <div className="flex justify-between items-start mb-8">
                  <div>
                    <span className="text-[10px] font-black tracking-widest text-[#00ff00] block">
                      Permit Invoice Cost
                    </span>
                    <h2 className="text-3xl md:text-4xl font-black tracking-widest text-white mt-1 tabular-nums">
                      {pricing.totalLKR.toLocaleString("en-US", {
                        minimumFractionDigits: 0,
                        maximumFractionDigits: 0,
                      })}{" "}
                      <span className="text-sm font-bold text-white/60">LKR</span>
                    </h2>
                    <span className="text-[13px] text-white/60 font-medium leading-relaxed italic block mt-1 tabular-nums">
                      ~ $
                      {pricing.totalUSD.toLocaleString("en-US", {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}{" "}
                      USD
                    </span>
                    <div className="mt-3 flex items-center gap-1.5 bg-white/5 w-fit px-3 py-1 rounded-full text-[10px] font-black tracking-widest text-white/80 leading-none">
                      <span
                        className={cn(
                          "w-1.5 h-1.5 rounded-full shrink-0",
                          isLiveRate ? "bg-emerald-400" : "bg-neutral-600"
                        )}
                      />
                      <span>
                        {isLiveRate
                          ? `Live Rate: 1 USD = ${exchangeRate.toFixed(2)} LKR`
                          : "Rate: 1 USD = 327 LKR"}
                      </span>
                    </div>
                  </div>
                  <ShieldCheck size={48} className="text-[#00ff00] opacity-20 shrink-0" />
                </div>

                <div className="space-y-4 font-medium uppercase tracking-tight text-xs border-b border-white/10 pb-6 mb-6">
                  <InvoiceLine
                    label="Entry Fees Subtotal"
                    lkr={pricing.entryFeesLKR}
                    usd={pricing.entryFeesUSD}
                  />
                  <InvoiceLine
                    label="Vehicle Fees Subtotal"
                    lkr={pricing.vehicleFeesLKR}
                    usd={pricing.vehicleFeesUSD}
                  />
                  <InvoiceLine
                    label="Mandatory Service Fee"
                    lkr={pricing.serviceFeeLKR}
                    usd={pricing.serviceFeeUSD}
                  />
                  <div className="bg-white/5 h-[1px] my-2" />
                  <div className="flex justify-between font-black text-[13px] tracking-widest text-white">
                    <span>Invoice Subtotal</span>
                    <div className="text-right tabular-nums">
                      <span className="text-sm font-black">
                        {pricing.subtotalLKR.toLocaleString("en-US")} LKR
                      </span>
                      <span className="text-[10px] text-white/50 font-medium leading-relaxed italic block mt-0.5">
                        (
                        {pricing.subtotalUSD.toLocaleString("en-US", {
                          maximumFractionDigits: 1,
                        })}{" "}
                        USD)
                      </span>
                    </div>
                  </div>
                  <InvoiceLine
                    label="Government VAT (18%)"
                    lkr={pricing.vatLKR}
                    usd={pricing.vatUSD}
                    italic
                  />
                  <InvoiceLine
                    label="Gateway Convenience Surcharge (2%)"
                    lkr={pricing.convenienceFeeLKR}
                    usd={pricing.convenienceFeeUSD}
                    italic
                  />
                </div>

                <div className="space-y-3 text-[13px] text-white/80 font-medium leading-relaxed italic">
                  <div className="flex gap-2">
                    <div className="w-1 h-1 rounded-full bg-[#00ff00] shrink-0 mt-2" />
                    <p>
                      Prices based on Department of Wildlife Conservation (DWC) official regulations.
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <div className="w-1 h-1 rounded-full bg-[#00ff00] shrink-0 mt-2" />
                    <p>
                      {isLiveRate
                        ? `Real-time exchange rate utilized: 1 USD = ${exchangeRate.toFixed(2)} LKR.`
                        : "Standard exchange rate fallback utilized: 1 USD = 327 LKR."}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <div className="w-1 h-1 rounded-full bg-[#00ff00] shrink-0 mt-2" />
                    <p>
                      Gateway fee represents online transaction processing cost (2%).
                    </p>
                  </div>
                  <div className="flex gap-2 text-amber-300 bg-amber-500/10 p-3 rounded-[1.5rem] mt-2 not-italic">
                    <Info size={14} className="shrink-0 mt-0.5 text-amber-300" />
                    <p className="leading-relaxed">
                      <strong>Excludes Jeep Hire:</strong> This ticket booking is for government entry permits only. Private 4x4 safari jeep hire and drivers are separate fees.
                    </p>
                  </div>
                </div>
              </div>

              {/* TICKET RESERVATION GUEST FORM */}
              <div className="bg-black/80 rounded-[2.5rem] p-6 md:p-8 shadow-2xl relative">
                <div className="mb-6">
                  <h3 className="text-[15px] font-black text-white tracking-[0.2em] flex items-center gap-2">
                    <Ticket className="text-[#00ff00] w-5 h-5 shrink-0" />
                    <span>Secure Your Permits</span>
                  </h3>
                  <p className="text-[15px] text-white/80 font-medium leading-relaxed italic mt-1.5">
                    Submit your booking. We will handle reservation verification and logistics.
                  </p>
                </div>

                <form onSubmit={handleSubmit} className="space-y-6">
                  <InputField icon={<User size={16} />} label="Full Name">
                    <input
                      required
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="form-input"
                      placeholder="Enter your name"
                    />
                  </InputField>

                  <InputField icon={<Globe size={16} />} label="Country / Region">
                    <select
                      required
                      value={country}
                      onChange={(e) => handleCountryChange(e.target.value)}
                      className="form-input appearance-none cursor-pointer [color-scheme:dark]"
                    >
                      <option value="">Select your country</option>
                      {countryList.map((c) => (
                        <option key={c.code} value={c.name} className="bg-neutral-900">
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </InputField>

                  <InputField icon={<Mail size={16} />} label="Email Address">
                    <input
                      required
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="form-input"
                      placeholder="email@example.com"
                    />
                  </InputField>

                  <InputField icon={<Phone size={16} />} label="Phone Number">
                    <div className="flex items-center">
                      <span className="text-white font-semibold font-mono text-xs mr-4 opacity-75 shrink-0">
                        {phoneCode}
                      </span>
                      <input
                        required
                        type="tel"
                        value={phoneNumber}
                        onChange={(e) =>
                          setPhoneNumber(e.target.value.replace(/\D/g, ""))
                        }
                        className="form-input"
                        placeholder="Number"
                      />
                    </div>
                  </InputField>

                  <div className="space-y-1.5 group">
                    <div className="flex items-center gap-2 opacity-50 group-focus-within:opacity-100">
                      <Calendar
                        size={16}
                        className="text-white/60 group-focus-within:text-[#00ff00] shrink-0"
                      />
                      <span className="text-[10px] font-black tracking-[0.2em] text-white/60">
                        Safari Date
                      </span>
                    </div>
                    <div className="bg-white/5 hover:bg-white/10 p-4 rounded-[1rem] flex items-center gap-4 relative">
                      <input
                        required
                        type="date"
                        min={today}
                        value={date}
                        onChange={(e) => {
                          setDate(e.target.value);
                          e.target.blur();
                        }}
                        className="form-input border-none !p-0 !m-0 [color-scheme:dark] w-full"
                      />
                    </div>
                  </div>

                  <div className="bg-white/5 hover:bg-white/10 p-4 rounded-[1.5rem] group">
                    <div className="flex items-center gap-2 mb-3 opacity-50 group-focus-within:opacity-100">
                      <MessageSquare
                        size={14}
                        className="text-white/60 group-focus-within:text-[#00ff00] shrink-0"
                      />
                      <span className="text-[10px] font-black tracking-[0.2em] text-white/60">
                        Special Requests (Optional)
                      </span>
                    </div>
                    <textarea
                      rows={3}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      className="w-full bg-transparent text-white text-[16px] md:text-[13px] font-semibold outline-none resize-none placeholder:text-white/20"
                      placeholder="Add special instructions, vehicle specs or group notes..."
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full bg-white hover:bg-[#00ff00] text-black font-black py-4 rounded-full text-[10px] tracking-widest uppercase flex items-center justify-center gap-2 cursor-pointer shadow-lg"
                  >
                    {isSubmitting ? (
                      <Loader2 className="animate-spin" size={18} />
                    ) : (
                      <>
                        Request Permit Tickets
                        <Send size={14} />
                      </>
                    )}
                  </button>

                  {notification && (
                    <div
                      className={cn(
                        "p-5 rounded-3xl text-sm font-semibold text-center border-none",
                        notification.type === "success"
                          ? "bg-green-950/20 text-[#00ff00]"
                          : "bg-red-950/20 text-red-400"
                      )}
                    >
                      {notification.message}
                    </div>
                  )}
                </form>
              </div>
            </div>
          </div>
        </div>

        {/* ================= AUTO SEO CONTENT BLOCK ================= */}
        <AutoSEOWrapper
          pageTitle="Official Yala National Park Ticket Fees & Permit Calculator 2026/2027"
          pageDescription="Official 2026/2027 Yala National Park day entry permits online. Calculate DWC government passenger fees, vehicle admission charges, and 18% VAT dynamically in USD & LKR. Skip the line!"
          pageType="other"
        >
          <div className="container mx-auto px-4 py-16 relative">
            <section className="mt-8 flex flex-col items-center gap-2">
              <div className="inline-block bg-black/80 border border-white/5 px-4 py-1.5 rounded-full shadow-2xl">
                <h2 className="text-[15px] font-black text-white tracking-[0.2em]">
                  Permit Fees & Info
                </h2>
              </div>

              <div className="inline-block bg-black/80 border border-white/5 px-6 py-5 rounded-[2rem] max-w-[720px] text-center shadow-2xl space-y-4">
                <p className="text-[15px] text-white/80 font-medium leading-relaxed italic">
                  Understand the official <strong>Department of Wildlife Conservation (DWC)</strong> entry permits. Our calculator mimics official portal logic grouping passenger tiers, vehicle fees, and the mandatory 18% VAT.
                </p>
                <p className="text-[14px] sm:text-[15px] text-white/80 font-medium leading-relaxed">
                  Submit your guest distribution to get an instant LKR/USD estimation. Our team secures the booking so you can skip the gate queues at Palatupana or Katagamuwa entirely.
                </p>
                <div className="w-12 h-px bg-white/10 mx-auto my-3" />
                <p className="text-[11px] text-white/40 italic font-medium">
                  Disclaimer: Represents government-mandated permit rates only. Excludes private safari jeep rentals and independent tracker tips.
                </p>
              </div>

              <div className="inline-block mt-2">
                <button
                  type="button"
                  onClick={() => window.scrollTo({ top: 0, behavior: "auto" })}
                  className="flex items-center gap-2 bg-white text-black px-5 py-2 rounded-full shadow-lg hover:bg-[#00ff00]"
                >
                  <span className="text-[10px] font-black uppercase tracking-widest">
                    Calculate Now
                  </span>
                  <ArrowRight className="w-3 h-3" />
                </button>
              </div>

              <div className="w-full">
                <TicketsFAQSection />
              </div>
            </section>
          </div>
        </AutoSEOWrapper>
      </main>

      <style jsx global>{`
        .form-input {
          background: rgba(255, 255, 255, 0.05);
          width: 100%;
          font-size: 16px;
          font-weight: 600;
          color: #ffffff;
          padding: 12px 16px;
          outline: none;
          border: none;
          border-radius: 16px;
        }
        @media (min-width: 768px) {
          .form-input {
            font-size: 13px;
          }
        }
        .form-input:focus {
          background: rgba(255, 255, 255, 0.08);
        }
        select.form-input {
          padding-right: 32px;
        }
      `}</style>
    </>
  );
}

// --- MICRO-COMPONENTS ---

interface CounterCardProps {
  id: string;
  title: string;
  subtitle: string;
  count: number;
  onInc: () => void;
  onDec: () => void;
}

const CounterCard = memo(function CounterCard({
  id,
  title,
  subtitle,
  count,
  onInc,
  onDec,
}: CounterCardProps) {
  return (
    <div className="bg-white/5 hover:bg-white/10 p-4 rounded-[1.5rem] flex items-center justify-between shadow-md">
      <div className="space-y-1 text-left">
        <span className="text-[13px] font-black text-white tracking-[0.15em] block">
          {title}
        </span>
        <span className="text-[11px] text-white/70 font-medium leading-relaxed italic block mt-0.5">
          {subtitle}
        </span>
      </div>

      <div className="flex items-center gap-4 bg-black px-2.5 py-1.5 rounded-full">
        <button
          id={`${id}-dec`}
          type="button"
          onClick={onDec}
          className="text-neutral-400 hover:text-[#00ff00] p-1 flex items-center justify-center"
        >
          <Minus size={12} />
        </button>
        <span className="text-[13px] font-black text-white font-mono w-4 text-center leading-none tabular-nums">
          {count}
        </span>
        <button
          id={`${id}-inc`}
          type="button"
          onClick={onInc}
          className="text-neutral-400 hover:text-[#00ff00] p-1 flex items-center justify-center"
        >
          <Plus size={12} />
        </button>
      </div>
    </div>
  );
});

interface InputFieldProps {
  icon: React.ReactNode;
  label: string;
  children: React.ReactNode;
}

function InputField({ icon, label, children }: InputFieldProps) {
  return (
    <div className="flex flex-col group space-y-1.5">
      <div className="flex items-center gap-2 opacity-50 group-focus-within:opacity-100">
        <div className="text-white/60 group-focus-within:text-[#00ff00] flex items-center justify-center">
          {icon}
        </div>
        <span className="text-[10px] font-black tracking-[0.2em] text-white/60 group-focus-within:text-white">
          {label}
        </span>
      </div>
      {children}
    </div>
  );
}

interface InvoiceLineProps {
  label: string;
  lkr: number;
  usd: number;
  italic?: boolean;
}

const InvoiceLine = memo(function InvoiceLine({
  label,
  lkr,
  usd,
  italic = false,
}: InvoiceLineProps) {
  return (
    <div
      className={cn(
        "flex justify-between border-b border-white/5 pb-2 text-white/85 text-[13px] font-medium leading-relaxed italic tracking-wide",
        italic && "text-white/50"
      )}
    >
      <span>{label}</span>
      <div className="text-right tabular-nums">
        <span className="font-black text-white tracking-widest">
          {lkr.toLocaleString("en-US")} LKR
        </span>
        <span className="text-[10px] text-white/50 font-medium leading-relaxed italic block mt-0.5">
          (
          {usd.toLocaleString("en-US", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          })}{" "}
          USD)
        </span>
      </div>
    </div>
  );
});
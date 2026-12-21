"use client";

import { useState, useEffect, useCallback } from "react";
import { X, MessageCircle, ShieldCheck, Ticket, Car } from "lucide-react";

const WHATSAPP_NUMBER = "94778158004";
const WHATSAPP_MESSAGE = "Hi! I'm interested in the Official Yala Safari Discount Offer.";
const DISMISS_KEY = "yala_discount_dismissed";
const DISMISS_TTL_MS = 3600000;
const WA_URL = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(WHATSAPP_MESSAGE)}`;

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

function readDismissedTimestamp(): number {
  try {
    const raw = window.localStorage.getItem(DISMISS_KEY);
    if (!raw) return 0;
    const parsed = Number.parseInt(raw, 10);
    return Number.isFinite(parsed) ? parsed : 0;
  } catch {
    return 0;
  }
}

export default function PetiteDiscountPopup() {
  const [visible, setVisible] = useState(false);
  const [monthName, setMonthName] = useState("");

  useEffect(() => {
    setMonthName(MONTHS[new Date().getMonth()] ?? "");

    const isDev = process.env.NODE_ENV === "development";
    const dismissedAt = readDismissedTimestamp();
    const shouldShow = isDev || !dismissedAt || Date.now() - dismissedAt > DISMISS_TTL_MS;

    if (!shouldShow) return;

    const timer = window.setTimeout(() => {
      setVisible(true);
    }, 2000);

    return () => window.clearTimeout(timer);
  }, []);

  const handleClose = useCallback(() => {
    try {
      window.localStorage.setItem(DISMISS_KEY, String(Date.now()));
    } catch {
      // Ignore storage quota / privacy mode errors
    }
    setVisible(false);
  }, []);

  if (!visible) return null;

  return (
    <div className="fixed bottom-6 left-6 z-[99999] pointer-events-none">
      <div className="relative w-full max-w-[250px] bg-[#050a05] rounded-[2.5rem] p-5 shadow-2xl overflow-hidden pointer-events-auto">
        {/* 1. TOP STATUS PILL */}
        <div className="flex justify-between items-center mb-4">
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#00ff00]/10">
            <ShieldCheck size={10} className="text-[#00ff00]" aria-hidden="true" />
            <span className="text-[8px] font-black text-[#00ff00] uppercase tracking-widest">
              Verified
            </span>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close Discount Popup"
            className="text-[#00ff00] hover:text-white cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        {/* 2. PETITE HEADER */}
        <div className="mb-4">
          <h2 className="text-md font-black text-[#00ff00] italic uppercase tracking-tighter leading-none text-center">
            {monthName}&nbsp;&nbsp;<span className="text-white">Discounts</span>
          </h2>
          <p className="text-[8px] text-white/70 font-bold uppercase tracking-[0.2em] mt-1">
            Per Person • All Included
          </p>
          <p className="text-[8px] text-white/70 font-bold uppercase tracking-[0.2em] mt-1">
            Breakfast,lunch,fruits
          </p>
          <p className="text-[8px] text-white/70 font-bold uppercase tracking-[0.2em] mt-1">
            soft drinks ,water
          </p>
          <p className="text-[8px] text-white/70 font-bold uppercase tracking-[0.2em] mt-1">
            Jeep ,Driver Guide
          </p>
        </div>

        {/* 3. COMPACT RATES */}
        <div className="space-y-3 mb-5">
          {/* Morning */}
          <div className="flex items-center justify-between">
            <div className="flex flex-col">
              <span className="text-[10px] font-black text-white/80 uppercase tracking-tight">
                Morning Extended
              </span>
              <span className="text-[8px] text-white/80 uppercase font-bold tracking-tighter">
                05:00 — 12:00
              </span>
            </div>
            <div className="flex items-center gap-2 bg-white/5 px-2 py-1 rounded-lg tabular-nums">
              <span className="text-[20px] text-white line-through font-mono">$49</span>
              <span className="text-sm font-black text-[#00ff00] font-mono leading-none">$12</span>
            </div>
          </div>

          {/* Full Day */}
          <div className="flex items-center justify-between">
            <div className="flex flex-col">
              <span className="text-[10px] font-black text-white/80 uppercase tracking-tight">
                Full Day Shared
              </span>
              <span className="text-[8px] text-white uppercase font-bold tracking-tighter">
                05:00 — 18:00
              </span>
            </div>
            <div className="flex items-center gap-2 bg-[#00ff00]/5 px-2 py-1 rounded-lg tabular-nums">
              <span className="text-[20px] text-white/80 line-through font-mono">$69</span>
              <span className="text-sm font-black text-[#00ff00] font-mono leading-none">$40</span>
            </div>
          </div>
        </div>

        {/* 4. ACTIONS */}
        <div className="space-y-2">
          <a
            href={WA_URL}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Claim Discount via WhatsApp"
            className="flex items-center justify-center gap-2 w-full py-3 bg-white text-black text-[10px] font-black uppercase tracking-widest rounded-xl hover:bg-[#00ff00]"
          >
            <MessageCircle size={12} aria-hidden="true" /> WhatsApp
          </a>
        </div>

        {/* 5. MINIMAL TRUST DOCK */}
        <div className="mt-4 pt-3 flex justify-around items-center opacity-70">
          <Car size={10} className="text-white" aria-hidden="true" />
          <Ticket size={10} className="text-white" aria-hidden="true" />
          <span className="text-[7px] text-white font-black uppercase tracking-[0.3em]">
            Official Operator
          </span>
        </div>
      </div>
    </div>
  );
}
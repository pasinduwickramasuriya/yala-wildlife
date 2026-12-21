"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import Image from "next/image";
import { X, Send, ChevronRight } from "lucide-react";

const WHATSAPP_PHONE = "940778158004";
const DEFAULT_WA_MESSAGE = "Hello, I'm interested in booking a Yala safari";

const WhatsAppIcon = ({ className }: { className?: string }) => (
  <svg
    viewBox="0 0 24 24"
    fill="currentColor"
    className={className}
    aria-hidden="true"
  >
    <path d="M12.012 2C6.48 2 2 6.48 2 12.012c0 1.764.456 3.48 1.332 5.004L2 22l5.124-1.308c1.488.816 3.168 1.248 4.888 1.248C17.52 21.94 22 17.46 22 11.928 22 6.48 17.52 2 12.012 2zm4.704 14.1c-.24.672-1.2 1.248-1.668 1.344-.432.096-.996.168-3.084-.684-2.676-1.092-4.404-3.816-4.536-4-.132-.18-1.008-1.344-1.008-2.556 0-1.212.624-1.812.852-2.052.228-.24.504-.3.672-.3.168 0 .336.006.48.012.156.006.36-.06.564.396.204.504.708 1.728.768 1.848.06.12.1.264.018.42-.078.156-.12.264-.24.408-.12.144-.252.324-.36.432-.12.12-.24.252-.108.48.132.228.588.972 1.26 1.572.864.768 1.596 1.008 1.824 1.128.228.12.36.102.492-.048.132-.15.564-.66.72-.888.156-.228.312-.192.528-.108.216.084 1.368.648 1.608.768.24.12.396.18.456.288.06.108.06.624-.18 1.296z" />
  </svg>
);

const QUICK_ACTIONS = [
  {
    label: "Book Safari Jeep",
    text: "Hi! I would like to book a Jeep Safari in Yala National Park. Can you help me?",
  },
  {
    label: "Packages & Prices",
    text: "Hi! Could you please provide details about the packages and prices for safaris?",
  },
  {
    label: "Best Time to Visit",
    text: "Hi! When is the best time of year to visit Yala to see leopards and other wildlife?",
  },
  {
    label: "General Inquiry",
    text: "Hi! I have a few questions about visiting Yala National Park.",
  },
];

function buildWhatsAppUrl(text: string): string {
  const clean = text.trim() || DEFAULT_WA_MESSAGE;
  return `https://wa.me/${WHATSAPP_PHONE}?text=${encodeURIComponent(clean)}`;
}

export default function WhatsAppButton() {
  const [isOpen, setIsOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [showPromo, setShowPromo] = useState(true);

  const chatRef = useRef<HTMLDivElement>(null);

  const toggleChat = useCallback(() => {
    setIsOpen((prev) => {
      const next = !prev;
      if (next) setShowPromo(false);
      return next;
    });
  }, []);

  const triggerWhatsApp = useCallback((text: string) => {
    window.open(buildWhatsAppUrl(text), "_blank", "noopener,noreferrer");
    setMessage("");
  }, []);

  const handleSend = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      triggerWhatsApp(message);
    },
    [message, triggerWhatsApp]
  );

  useEffect(() => {
    if (!isOpen) return;

    function handleClickOutside(event: MouseEvent) {
      if (chatRef.current && !chatRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside, { passive: true });
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isOpen]);

  return (
    <div
      className="fixed bottom-6 right-6 z-50 flex flex-col items-end font-sans pointer-events-none"
      ref={chatRef}
    >
      {/* 1. CHAT WINDOW */}
      {isOpen && (
        <div className="mb-4 w-[350px] max-w-[calc(100vw-32px)] bg-neutral-950 rounded-3xl border border-white/10 shadow-2xl overflow-hidden pointer-events-auto">
          <div className="bg-neutral-900 p-4 flex items-center justify-between border-b border-white/5">
            <div className="flex items-center gap-3">
              <div className="relative">
                <div className="w-10 h-10 rounded-full overflow-hidden border border-white/10 bg-white">
                  <Image
                    src="/emma-64.png"
                    alt="Guide Avatar"
                    width={40}
                    height={40}
                    decoding="async"
                    className="w-full h-full object-cover"
                  />
                </div>
                <span className="absolute bottom-0 right-0 w-3 h-3 bg-[#25D366] border-2 border-neutral-900 rounded-full" />
              </div>
              <h3 className="font-bold text-sm text-white flex items-center gap-1.5">
                Safari Guide
                <span className="text-[10px] bg-[#25D366]/10 text-[#25D366] px-1.5 py-0.5 rounded-full font-medium">
                  Online
                </span>
              </h3>
            </div>
            <button
              type="button"
              onClick={toggleChat}
              className="w-8 h-8 flex items-center justify-center rounded-full bg-white/5 hover:bg-white/10 text-neutral-400 hover:text-white cursor-pointer"
              aria-label="Close Chat"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="h-[280px] bg-[#0a0a0a] p-4 flex flex-col gap-4 overflow-y-auto">
            <div className="flex gap-2.5 max-w-[90%]">
              <div className="w-7 h-7 rounded-full overflow-hidden flex-shrink-0 bg-white border border-white/10">
                <Image
                  src="/emma-64.png"
                  alt="Guide Avatar"
                  width={28}
                  height={28}
                  decoding="async"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="bg-white/5 border border-white/10 p-3 rounded-2xl rounded-tl-none text-xs text-neutral-200 leading-relaxed">
                <p className="font-semibold text-white mb-1">Ayubowan!</p>
                <p>
                  Welcome to Yala Safari. I can help you book your safari jeep or answer your
                  questions directly on WhatsApp.
                </p>
              </div>
            </div>

            <div className="flex flex-col gap-1.5 ml-9.5">
              <p className="text-[10px] font-mono uppercase tracking-wider text-neutral-500 mb-1">
                Select a topic:
              </p>
              {QUICK_ACTIONS.map((action) => (
                <button
                  key={action.label}
                  type="button"
                  onClick={() => triggerWhatsApp(action.text)}
                  className="flex items-center justify-between px-3 py-2 bg-neutral-900 hover:bg-neutral-800 border border-white/5 hover:border-white/20 rounded-xl text-[11px] text-neutral-300 hover:text-white text-left w-full group cursor-pointer"
                >
                  <span>{action.label}</span>
                  <ChevronRight className="w-3.5 h-3.5 text-neutral-500 group-hover:text-white" aria-hidden="true" />
                </button>
              ))}
            </div>
          </div>

          <div className="bg-neutral-950 p-3.5 border-t border-white/5">
            <form
              onSubmit={handleSend}
              className="flex items-center gap-2 bg-neutral-900 border border-white/10 rounded-xl p-1 focus-within:border-[#25D366]/40"
            >
              <input
                type="text"
                placeholder="Type a custom message..."
                className="flex-1 bg-transparent px-3 py-1.5 text-base md:text-xs text-white placeholder-neutral-500 focus:outline-none"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
              />
              <button
                type="submit"
                className="w-8 h-8 flex items-center justify-center bg-[#25D366] hover:bg-[#20ba5a] text-white rounded-lg cursor-pointer"
                aria-label="Send to WhatsApp"
              >
                <Send className="w-3.5 h-3.5 fill-current text-white" />
              </button>
            </form>
          </div>
        </div>
      )}

      {/* 2. TRIGGER BUTTON */}
      <div className="relative flex items-center pointer-events-auto">
        {!isOpen && showPromo && (
          <div className="absolute right-16 bg-neutral-950 text-white text-[11px] font-medium px-3.5 py-2.5 rounded-2xl shadow-xl border border-white/10 flex items-center gap-2.5 whitespace-nowrap z-30">
            <span>Chat with us!</span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setShowPromo(false);
              }}
              className="text-neutral-400 hover:text-white cursor-pointer"
              aria-label="Dismiss message"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
        )}

        <button
          type="button"
          onClick={toggleChat}
          className={`relative w-15 h-15 rounded-full flex items-center justify-center shadow-xl z-20 overflow-visible cursor-pointer ${isOpen ? "bg-white text-black" : "bg-neutral-900 text-white"
            }`}
          aria-label={isOpen ? "Close Chat" : "Open WhatsApp Chat"}
        >
          {isOpen ? (
            <X className="w-5 h-5" />
          ) : (
            <div className="w-full h-full rounded-full overflow-hidden p-0.5 bg-neutral-900">
              <Image
                src="/emma-128.png"
                alt="Guide Avatar"
                width={60}
                height={60}
                decoding="async"
                className="w-full h-full object-cover rounded-full"
              />
              <div className="absolute -bottom-0.5 -right-0.5 w-5 h-5 bg-[#25D366] text-white rounded-full flex items-center justify-center border-2 border-neutral-900">
                <WhatsAppIcon className="w-2.5 h-2.5" />
              </div>
            </div>
          )}
        </button>
      </div>
    </div>
  );
}
"use client";

import { useState, useEffect, useRef, useMemo } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

interface HeroSection {
  id: string;
  imageUrl: string;
  title: string;
  subtitle: string;
}

const DEFAULT_HERO_SECTIONS: HeroSection[] = [
  {
    id: "default-1",
    title: "YALA WILDLIFE SAFARI",
    subtitle: "Experience Sri Lanka's premier national park with guaranteed leopard sightings and luxury 4x4 jeeps.",
    imageUrl: "/uploads/yala1.webp",
  },
  {
    id: "default-2",
    title: "WILD ELEPHANT HERDS",
    subtitle: "Watch majestic Asian elephants gathering along the scenic Menik River bank at dusk.",
    imageUrl: "/uploads/yala2.webp",
  },
  {
    id: "default-3",
    title: "EXPERT SAFARI GUIDES",
    subtitle: "Custom tailored wildlife game drives led by top naturalist trackers in Yala Block 1.",
    imageUrl: "https://images.unsplash.com/photo-1547970810-dc92b3848368?q=80&w=1200&auto=format&fit=crop",
  },
];

const LAST_KEY = "hero_last_idx";

function optUrl(url: string): string {
  if (!url) return "";
  if (url.includes("res.cloudinary.com") && url.includes("/upload/") && !url.includes("f_auto")) {
    return url.replace("/upload/", "/upload/f_auto,q_auto,w_1200/");
  }
  return url;
}

function getRandomIndex(len: number): number {
  if (len <= 1) return 0;
  try {
    const prev = Number.parseInt(window.sessionStorage.getItem(LAST_KEY) ?? "-1", 10);
    let next = Math.floor(Math.random() * len);
    if (next === prev) next = (next + 1) % len;
    window.sessionStorage.setItem(LAST_KEY, String(next));
    return next;
  } catch {
    return Math.floor(Math.random() * len);
  }
}

export default function HeroSlider({
  initialHeroSections = [],
}: {
  initialHeroSections?: HeroSection[];
}) {
  const containerRef = useRef<HTMLDivElement>(null);

  const heroSections = useMemo(
    () => (initialHeroSections.length > 0 ? initialHeroSections : DEFAULT_HERO_SECTIONS),
    [initialHeroSections]
  );

  const [currentSlide, setCurrentSlide] = useState(0);

  useEffect(() => {
    setCurrentSlide(getRandomIndex(heroSections.length));
  }, [heroSections.length]);

  const selectSlide = (idx: number) => {
    const len = heroSections.length;
    const next = ((idx % len) + len) % len;
    setCurrentSlide(next);
    try {
      window.sessionStorage.setItem(LAST_KEY, String(next));
    } catch { }
  };

  const len = heroSections.length;
  const section = heroSections[currentSlide] ?? DEFAULT_HERO_SECTIONS[0];
  const card1Data = heroSections[(currentSlide + 1) % len] ?? section;
  const card2Data = heroSections[(currentSlide + 2) % len] ?? section;

  const titleWords = section.title ? section.title.split(" ") : ["YALA", "WILDLIFE"];
  const firstWord = titleWords[0];
  const restTitleWords = titleWords.slice(1).join(" ");

  return (
    <div
      ref={containerRef}
      className="relative w-full h-[100svh] min-h-[500px] overflow-hidden font-sans bg-black selection:bg-lime-400 selection:text-black [contain:paint]"
    >
      {/* 1. BACKGROUND IMAGE - SINGLE RANDOM IMAGE ONLY */}
      <div className="absolute inset-0 w-full h-full bg-black z-0 [contain:strict]">
        <div className="absolute inset-0 w-full h-full bg-black">
          <Image
            key={section.id}
            src={optUrl(section.imageUrl)}
            alt={section.title}
            fill
            priority
            loading="eager"
            fetchPriority="high"
            decoding="sync"
            className="object-cover object-center brightness-[0.85]"
            style={{ objectFit: "cover" }}
            sizes="100vw"
            quality={60}
          />
        </div>
      </div>

      {/* 2. MAIN CONTENT - FULL SCREEN MOBILE LAYOUT, CENTERED CONTENT */}
      <div className="relative z-20 container mx-auto px-4 sm:px-6 md:px-12 h-full flex flex-col justify-center items-center text-center lg:items-start lg:text-left min-h-[100svh] py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center w-full">
          {/* LEFT COLUMN: Text Content (Centered on Mobile, Left-aligned on Desktop) */}
          <div className="lg:col-span-7 gap-1.5 sm:space-y-8 relative flex flex-col items-center lg:items-start w-full">
            {/* Main Title */}
            <div className="relative w-full">
              <div className="inline-block">
                <h1 className="text-4xl xs:text-5xl sm:text-6xl md:text-7xl lg:text-7xl xl:text-7xl leading-[0.9] tracking-tight">
                  <div className="block font-fredoka text-white pb-2">
                    {firstWord}
                  </div>
                  <div className="block font-poppins text-[#fff] pb-2">
                    {restTitleWords}
                  </div>
                </h1>
              </div>
            </div>

            {/* Subtitle & Book Now Button */}
            <div className="flex flex-col gap-6 items-center lg:flex-row lg:items-center pt-0 sm:pt-2 w-full">
              <div className="max-w-xs sm:max-w-md p-1.5 sm:p-2 border-l-0 lg:border-l-4 border-[#00ff00] drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)] text-center lg:text-left">
                <p className="text-lg sm:text-lg md:text-xl text-white font-bold leading-relaxed tracking-wide line-clamp-3 md:line-clamp-none">
                  {section.subtitle}
                </p>
              </div>

              <div className="flex-shrink-0 hover:scale-105 active:scale-95 transition-transform duration-200 mx-auto lg:mx-0">
                <Link href="/safari-packages" className="group block relative">
                  <div className="absolute inset-0 bg-[#00ff00] opacity-60 group-hover:opacity-80 transition-opacity duration-300 rounded-full" />
                  <div className="relative bg-[#00ff00] text-black px-8 py-4 lg:px-8 lg:py-4 shadow-xl hover:bg-white hover:text-black transition-colors rounded-full flex items-center gap-3">
                    <span className="text-sm font-bold tracking-[0.2em]">Book Now</span>
                    <div className="bg-black text-white rounded-full p-1 group-hover:bg-[#00ff00] group-hover:text-black transition-colors">
                      <ArrowRight className="w-3 h-3 group-hover:rotate-45 transition-transform duration-200" />
                    </div>
                  </div>
                </Link>
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN (Hidden on Mobile) */}
          <div className="hidden lg:flex lg:col-span-5 flex-col sm:flex-row gap-6 justify-center lg:justify-end items-center perspective-1000">
            <div
              onClick={() => selectSlide(currentSlide + 1)}
              className="group relative w-64 h-96 flex-shrink-0 cursor-pointer [contain:layout_paint]"
            >
              <div className="w-full h-full relative rounded-[3rem] overflow-hidden shadow-2xl bg-neutral-900 transition-transform duration-200 hover:-translate-y-2">
                <Image
                  key={card1Data.id}
                  src={optUrl(card1Data.imageUrl)}
                  alt={card1Data.title}
                  fill
                  loading="lazy"
                  decoding="async"
                  className="object-cover"
                  sizes="25vw"
                  quality={45}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-transparent to-transparent" />
                <div className="absolute bottom-0 left-0 w-full p-6">
                  <div className="drop-shadow-lg">
                    <h3 className="text-white text-lg font-black tracking-tight leading-none mb-1 group-hover:text-[#00ff00] transition-colors drop-shadow-md">
                      {card1Data.title}
                    </h3>
                    <div className="h-1 w-8 bg-[#00ff00] rounded-full mt-2 shadow-[0_0_10px_#84cc16]" />
                  </div>
                </div>
              </div>
            </div>

            <div
              onClick={() => selectSlide(currentSlide + 2)}
              className="group relative w-48 h-72 flex-shrink-0 cursor-pointer hidden xl:block [contain:layout_paint]"
            >
              <div className="relative w-full h-full rounded-[1.5rem] overflow-hidden shadow-xl">
                <Image
                  key={card2Data.id}
                  src={optUrl(card2Data.imageUrl)}
                  alt={card2Data.title}
                  fill
                  loading="lazy"
                  decoding="async"
                  className="object-cover"
                  sizes="20vw"
                  quality={35}
                />
                <div className="absolute inset-0 bg-black/20 group-hover:bg-transparent transition-colors" />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="absolute bottom-0 left-0 w-full h-1.5 bg-white/10 z-30 flex pointer-events-none">
        {heroSections.map((_, idx) => (
          <div key={idx} className="flex-1 h-full border-r border-black/20 relative bg-black/20">
            {idx === currentSlide && (
              <div className="h-full bg-[#00ff00] shadow-[0_0_15px_#84cc16] w-full" />
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
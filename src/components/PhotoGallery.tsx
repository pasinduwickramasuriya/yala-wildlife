"use client";

import Image from "next/image";
import { useState, useEffect, useCallback } from "react";
import { ArrowUpRight, Camera, X } from "lucide-react";

interface Photo {
  id: number | string;
  title: string;
  content: string;
  imageUrl: string;
  slug?: string;
}

const FALLBACK_PHOTOS: Photo[] = [
  {
    id: 1,
    title: "Elusive Leopard on Granite Rock",
    content: "Spotting a Sri Lankan leopard basking on Patanangala rock in Yala Block 1.",
    imageUrl: "/uploads/yala1.webp",
  },
  {
    id: 2,
    title: "Elephant Herd by Menik River",
    content: "Wild Asian elephants gathering along the banks of the Menik River at sunset.",
    imageUrl: "/uploads/yala2.webp",
  },
  {
    id: 3,
    title: "Sloth Bear Foraging",
    content: "Rare sighting of a sloth bear searching for termites in dry scrub jungle.",
    imageUrl: "https://images.unsplash.com/photo-1547970810-dc92b3848368?q=80&w=1200&auto=format&fit=crop",
  },
  {
    id: 4,
    title: "Painted Storks at Lagoon",
    content: "Vibrant birdlife wading in the saline coastal lagoons of Yala National Park.",
    imageUrl: "https://images.unsplash.com/photo-1516426122078-c23e76319801?q=80&w=1200&auto=format&fit=crop",
  },
];

let cachedGalleryPhotos: Photo[] | null = null;

function pickFive(list: Photo[]): Photo[] {
  if (list.length <= 5) return list;
  const start = Math.floor(Math.random() * list.length);
  const out: Photo[] = [];
  for (let i = 0; i < 5; i += 1) {
    out.push(list[(start + i) % list.length]);
  }
  return out;
}

export default function AppleCuteGallery({ initialPhotos }: { initialPhotos?: Photo[] }) {
  const [displayPhotos, setDisplayPhotos] = useState<Photo[]>(() => {
    if (initialPhotos && initialPhotos.length > 0) return initialPhotos.slice(0, 5);
    return cachedGalleryPhotos ?? FALLBACK_PHOTOS;
  });
  const [selectedPhoto, setSelectedPhoto] = useState<Photo | null>(null);

  useEffect(() => {
    if (initialPhotos && initialPhotos.length > 0) {
      setDisplayPhotos(pickFive(initialPhotos));
      return;
    }

    if (cachedGalleryPhotos && cachedGalleryPhotos.length > 0) {
      setDisplayPhotos(pickFive(cachedGalleryPhotos));
      return;
    }

    const controller = new AbortController();

    fetch("/api/blogs/featured", { signal: controller.signal })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!Array.isArray(data) || data.length === 0) return;
        cachedGalleryPhotos = data;
        setDisplayPhotos(pickFive(data));
      })
      .catch(() => {
        // Keep fallback photos on error or abort
      });

    return () => controller.abort();
  }, [initialPhotos]);

  const handleClose = useCallback(() => setSelectedPhoto(null), []);

  return (
    <section className="relative w-full py-12 md:py-20 px-4 md:px-12 bg-transparent text-white overflow-hidden">
      <div className="max-w-[1200px] mx-auto">
        <div className="text-center mb-16">
          <h2 className="text-2xl font-extrabold text-white mb-4 inline-block px-6 py-3 rounded-3xl bg-black/70">
            Yala Wildlife{" "}
            <span className="text-[#00ff00] relative">
              Photo Gallery
              <span className="block w-full h-1 bg-[#00ff00] rounded-full mt-1" />
            </span>
          </h2>
          <br />
          <p className="text-green-200 text-lg max-w-2xl mx-auto inline-block px-6 py-3 rounded-3xl bg-black/70">
            Discover the incredible wildlife and breathtaking moments captured in Yala National Park
          </p>
        </div>

        {/* --- RESPONSIVE BENTO GRID --- */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-12 gap-4 h-auto md:h-[750px]">
          <div className="h-[300px] sm:h-[400px] md:h-auto md:col-span-8 md:row-span-2 relative group overflow-hidden rounded-[1.5rem] md:rounded-[2rem] bg-neutral-900 shadow-xl">
            <ImageCard photo={displayPhotos[0]} priority={false} onClick={setSelectedPhoto} />
          </div>

          <div className="h-[250px] md:h-auto md:col-span-4 md:row-span-1 relative group overflow-hidden rounded-[1.5rem] md:rounded-[2rem] bg-neutral-900 shadow-lg">
            <ImageCard photo={displayPhotos[1]} onClick={setSelectedPhoto} />
          </div>

          <div className="h-[250px] md:h-auto md:col-span-4 md:row-span-1 relative group overflow-hidden rounded-[1.5rem] md:rounded-[2rem] bg-neutral-900 shadow-lg">
            <ImageCard photo={displayPhotos[2]} onClick={setSelectedPhoto} />
          </div>

          <div className="h-[250px] md:h-auto md:col-span-5 md:row-span-1 relative group overflow-hidden rounded-[1.5rem] md:rounded-[2rem] bg-neutral-900 shadow-lg">
            <ImageCard photo={displayPhotos[3]} onClick={setSelectedPhoto} />
          </div>

          <div className="h-[250px] md:h-auto md:col-span-7 md:row-span-1 relative group overflow-hidden rounded-[1.5rem] md:rounded-[2rem] bg-neutral-900 shadow-lg">
            <ImageCard photo={displayPhotos[4] ?? displayPhotos[0]} onClick={setSelectedPhoto} />
          </div>
        </div>
      </div>

      {/* --- MODAL (NO BACKDROP BLUR, NO ANIMATION) --- */}
      {selectedPhoto && (
        <div
          className="fixed inset-0 z-[100] bg-black/95 flex items-center justify-center p-4 md:p-6"
          onClick={handleClose}
        >
          <div
            className="relative w-full max-w-4xl bg-black rounded-[2rem] md:rounded-[2.5rem] overflow-hidden border border-white/10 flex flex-col md:flex-row shadow-2xl max-h-[90vh]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative w-full md:flex-1 h-[250px] sm:h-[350px] md:h-auto bg-neutral-950">
              <Image
                src={selectedPhoto.imageUrl}
                alt={selectedPhoto.title}
                fill
                sizes="(max-width: 768px) 100vw, 60vw"
                decoding="async"
                className="object-cover"
              />
            </div>

            <div className="w-full md:w-[320px] p-6 md:p-8 flex flex-col justify-center bg-black overflow-y-auto">
              <div className="flex items-center gap-2 text-[#00ff00] mb-3 md:mb-4">
                <Camera size={12} />
                <span className="text-[9px] font-mono tracking-widest uppercase opacity-70">
                  Capture Detail
                </span>
              </div>
              <h3 className="text-lg md:text-xl font-bold tracking-tight text-white mb-3 md:mb-4 leading-tight">
                {selectedPhoto.title}
              </h3>
              <p className="text-neutral-400 text-[11px] md:text-[12px] leading-relaxed mb-6 line-clamp-4 md:line-clamp-6">
                {selectedPhoto.content}
              </p>
              <button
                type="button"
                onClick={handleClose}
                className="w-full py-3 bg-white text-black font-bold text-[10px] rounded-full uppercase tracking-widest hover:bg-[#00ff00] cursor-pointer"
              >
                Close
              </button>
            </div>

            <button
              type="button"
              aria-label="Close Photo Modal"
              className="absolute top-4 right-4 md:top-6 md:right-6 text-neutral-400 hover:text-white bg-black/70 rounded-full p-1 cursor-pointer"
              onClick={handleClose}
            >
              <X size={20} strokeWidth={2} />
            </button>
          </div>
        </div>
      )}
    </section>
  );
}

function ImageCard({
  photo,
  onClick,
  priority = false,
}: {
  photo: Photo | null;
  onClick: (p: Photo) => void;
  priority?: boolean;
}) {
  if (!photo) {
    return <div className="w-full h-full bg-neutral-900 rounded-[1.5rem] md:rounded-[2rem]" />;
  }

  return (
    <div className="w-full h-full cursor-pointer" onClick={() => onClick(photo)}>
      <Image
        src={photo.imageUrl}
        alt={photo.title}
        fill
        sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
        priority={priority}
        loading={priority ? "eager" : "lazy"}
        decoding="async"
        className="object-cover"
      />

      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-70 group-hover:opacity-95" />

      <div className="absolute inset-0 p-5 md:p-6 flex flex-col justify-end">
        <div className="flex items-end justify-between">
          <div>
            <h3 className="text-sm md:text-lg font-bold tracking-tight text-white leading-tight">
              {photo.title}
            </h3>
          </div>
          <div className="h-8 w-8 rounded-full bg-black/70 border border-white/15 flex items-center justify-center hidden group-hover:flex group-hover:bg-[#00ff00] group-hover:text-black">
            <ArrowUpRight size={14} />
          </div>
        </div>
      </div>
    </div>
  );
}
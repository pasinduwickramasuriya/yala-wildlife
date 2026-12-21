"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { optimizeCloudinaryUrl } from "@/lib/utils";

type Blog = {
    id: string;
    title: string;
    content: string;
    imageUrl: string;
    slug: string;
    createdAt: string;
};

const FALLBACK_BLOGS: Blog[] = [
    {
        id: "fb-1",
        title: "Leopard Spotting in Yala Block 1",
        content: "Discover the best granite outcrops and watering holes for spotting Sri Lankan leopards.",
        imageUrl: "/uploads/yala1.webp",
        slug: "leopard-spotting-yala-block-1",
        createdAt: "2026-01-01T00:00:00.000Z",
    },
    {
        id: "fb-2",
        title: "The Wild Elephant Herds of Menik River",
        content: "Experience Asian elephants gathering along the Menik River banks.",
        imageUrl: "/uploads/yala2.webp",
        slug: "wild-elephant-herds-menik-river",
        createdAt: "2026-01-01T00:00:00.000Z",
    },
    {
        id: "fb-3",
        title: "Complete Guide to Yala Safari Seasons",
        content: "Plan your wildlife trip with expert tips on climate and waterhole activity.",
        imageUrl: "https://res.cloudinary.com/dkfnpmzpv/image/upload/v1784456381/blogs/jqbr6khinkvptii7ax0c.jpg",
        slug: "yala-safari-seasons-guide",
        createdAt: "2026-01-01T00:00:00.000Z",
    },
    {
        id: "fb-4",
        title: "Sloth Bears & Rare Birdlife of Yala",
        content: "Uncover Yala's incredible biodiversity beyond big cats.",
        imageUrl: "https://res.cloudinary.com/dkfnpmzpv/image/upload/v1784789489/blogs/cey5tcc2jkxwzj4kd9dc.jpg",
        slug: "sloth-bears-rare-birdlife",
        createdAt: "2026-01-01T00:00:00.000Z",
    },
    {
        id: "fb-5",
        title: "Luxury 4x4 Jeep Safari Experience",
        content: "Why an upgraded custom 4x4 jeep makes all the difference.",
        imageUrl: "https://res.cloudinary.com/dkfnpmzpv/image/upload/v1784792078/blogs/q9pbmwka9hce9zfydocc.jpg",
        slug: "luxury-4x4-jeep-safari",
        createdAt: "2026-01-01T00:00:00.000Z",
    },
];

let cachedFeaturedBlogs: Blog[] | null = null;

function pickRandomFive(list: Blog[]): Blog[] {
    if (list.length <= 5) return list;
    const copy = list.slice();
    for (let i = copy.length - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1));
        const tmp = copy[i];
        copy[i] = copy[j];
        copy[j] = tmp;
    }
    return copy.slice(0, 5);
}

export default function HomeBlogSection({ initialBlogs }: { initialBlogs?: Blog[] }) {
    const [blogs, setBlogs] = useState<Blog[]>(() => {
        if (initialBlogs && initialBlogs.length > 0) return initialBlogs.slice(0, 5);
        return cachedFeaturedBlogs ?? FALLBACK_BLOGS;
    });

    useEffect(() => {
        if (initialBlogs && initialBlogs.length > 0) {
            setBlogs(pickRandomFive(initialBlogs));
            return;
        }

        if (cachedFeaturedBlogs && cachedFeaturedBlogs.length > 0) {
            setBlogs(pickRandomFive(cachedFeaturedBlogs));
            return;
        }

        const controller = new AbortController();

        fetch("/api/blogs/featured", { signal: controller.signal })
            .then((res) => (res.ok ? res.json() : null))
            .then((data) => {
                if (!Array.isArray(data) || data.length === 0) return;
                cachedFeaturedBlogs = data;
                setBlogs(pickRandomFive(data));
            })
            .catch(() => {
                // Keep fallback blogs on error or abort
            });

        return () => controller.abort();
    }, [initialBlogs]);

    if (blogs.length === 0) return null;

    return (
        <section className="relative w-full p-0 m-0 overflow-hidden border-none bg-black">
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 w-full gap-0 p-0 m-0 border-none grid-flow-row-dense">
                {blogs.map((post, index) => (
                    <Link
                        key={post.id}
                        href={`/blog/${post.slug}`}
                        prefetch={false}
                        className={`group relative overflow-hidden w-full p-0 m-0 border-none ${index % 7 === 0
                                ? "col-span-2 row-span-2 aspect-square md:aspect-auto"
                                : "col-span-1 row-span-1 aspect-square"
                            }`}
                    >
                        <Image
                            src={optimizeCloudinaryUrl(post.imageUrl, 600)}
                            alt={post.title}
                            fill
                            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 25vw"
                            className="object-cover"
                            loading="lazy"
                            decoding="async"
                            unoptimized
                        />

                        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/10 to-transparent opacity-80 group-hover:opacity-100" />

                        <div className="absolute inset-0 p-6 md:p-8 flex flex-col justify-end">
                            <div className="space-y-3">
                                <h3 className="text-[8px] font-bold text-white tracking-[0.1em] leading-[1.2] group-hover:text-[#00ff00] max-w-[180px]">
                                    {post.title}
                                </h3>

                                <div className="hidden group-hover:flex items-center gap-3">
                                    <div className="h-[1px] w-6 bg-[#00ff00]" />
                                    <span className="text-[12px] font-black uppercase tracking-widest text-white/50">
                                        Open
                                    </span>
                                </div>
                            </div>
                        </div>
                    </Link>
                ))}
            </div>
        </section>
    );
}
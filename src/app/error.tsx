"use client";

import Link from "next/link";

export default function Error({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="min-h-[70vh] flex flex-col items-center justify-center px-4 py-20 text-center">
      <h1 className="text-3xl md:text-4xl font-bold tracking-tight mb-4">
        Something went wrong
      </h1>
      <p className="text-muted-foreground max-w-md mb-8">
        We encountered an unexpected error loading this page. Please try again
        or return to the homepage.
      </p>
      <div className="flex flex-wrap gap-4 justify-center">
        <button
          onClick={() => reset()}
          className="px-6 py-3 rounded-lg bg-primary text-primary-foreground font-medium hover:opacity-90 transition"
        >
          Try Again
        </button>
        <Link
          href="/"
          className="px-6 py-3 rounded-lg border border-border font-medium hover:bg-muted transition"
        >
          Back to Home
        </Link>
      </div>
    </main>
  );
}

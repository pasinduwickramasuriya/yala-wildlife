import Link from "next/link";

export default function NotFound() {
  return (
    <main className="min-h-[70vh] flex flex-col items-center justify-center px-4 py-20 text-center">
      <h1 className="text-4xl md:text-5xl font-bold tracking-tight mb-4">
        404 — Page Not Found
      </h1>
      <p className="text-muted-foreground max-w-md mb-8">
        The page you are looking for could not be found. Explore our Yala
        National Park safari packages or return to the homepage.
      </p>
      <div className="flex flex-wrap gap-4 justify-center">
        <Link
          href="/"
          className="px-6 py-3 rounded-lg bg-primary text-primary-foreground font-medium hover:opacity-90 transition"
        >
          Back to Home
        </Link>
        <Link
          href="/safari-packages"
          className="px-6 py-3 rounded-lg border border-border font-medium hover:bg-muted transition"
        >
          View Safari Packages
        </Link>
      </div>
    </main>
  );
}

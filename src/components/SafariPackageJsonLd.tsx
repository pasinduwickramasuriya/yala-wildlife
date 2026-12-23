interface SafariPackageJsonLdProps {
  package: {
    id?: string;
    name: string;
    description?: string | null;
    imageUrl?: string | null;
    price?: number | null;
    mealPrice?: number | null;
    ticketPrice?: number | null;
    slug: string;
    highlights?: string[];
    inclusions?: string[];
    exclusions?: string[];
  };
}

export function SafariPackageJsonLd({
  package: pkg,
}: SafariPackageJsonLdProps) {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "TourPackage",
    name: pkg.name,
    description: pkg.description,
    image: pkg.imageUrl,
    url: `https://www.yalawildlife.com/safari-packages/${pkg.slug}`,

    // ✅ NEW: Enhanced Pricing Structure for SEO
    offers: {
      "@type": "Offer",
      price: pkg.price,
      priceCurrency: "USD",
      priceValidUntil: "2027-12-31",
      validFrom: "2024-01-01",
      availability: "https://schema.org/InStock",
      url: `https://www.yalawildlife.com/safari-packages/${pkg.slug}`,
      priceSpecification: [
        {
          "@type": "UnitPriceSpecification",
          price: pkg.price,
          priceCurrency: "USD",
          name: "Jeep Base Price (Fixed)",
        },
        {
          "@type": "UnitPriceSpecification",
          price: pkg.mealPrice || 0,
          priceCurrency: "USD",
          name: "Meal Cost (Per Person)",
        },
        {
          "@type": "UnitPriceSpecification",
          price: pkg.ticketPrice || 0,
          priceCurrency: "USD",
          name: "Park Entrance Ticket (Per Person)",
        }
      ]
    },

    provider: {
      "@type": "TourOperator",
      name: "Yala Wildlife Safari",
      url: "https://www.yalawildlife.com",
      areaServed: {
        "@type": "TouristAttraction",
        name: "Yala National Park",
        address: {
          "@type": "PostalAddress",
          addressCountry: "Sri Lanka",
          addressRegion: "Southern Province",
        },
      },
    },
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
    />
  );
}
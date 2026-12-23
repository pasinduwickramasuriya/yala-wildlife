interface Organization {
  "@context": "https://schema.org";
  "@type": "Organization";
  name: string;
  url: string;
  logo: string;
  description: string;
  address: {
    "@type": "PostalAddress";
    streetAddress: string;
    addressLocality: string;
    addressRegion: string;
    postalCode: string;
    addressCountry: string;
  };
  contactPoint: {
    "@type": "ContactPoint";
    telephone: string;
    contactType: string;
    availableLanguage: string[];
  };
  sameAs: string[];
}

interface WebSite {
  "@context": "https://schema.org";
  "@type": "WebSite";
  name: string;
  alternateName?: string[];
  url: string;
  potentialAction: {
    "@type": "SearchAction";
    target: string;
    "query-input": string;
  };
}

interface LocalBusiness {
  "@context": "https://schema.org";
  "@type": "LocalBusiness";
  name: string;
  image: string;
  description: string;
  "@id": string;
  url: string;
  telephone: string;
  address: {
    "@type": "PostalAddress";
    streetAddress: string;
    addressLocality: string;
    addressRegion: string;
    postalCode: string;
    addressCountry: string;
  };
  geo: {
    "@type": "GeoCoordinates";
    latitude: string;
    longitude: string;
  };
  openingHoursSpecification: {
    "@type": "OpeningHoursSpecification";
    dayOfWeek: string[];
    opens: string;
    closes: string;
  };
  priceRange: string;
}

export const organizationSchema: Organization = {
  "@context": "https://schema.org",
  "@type": "Organization",
  "name": "Yala Wildlife Safari",
  "url": "https://www.yalawildlife.com",
  "logo": "https://www.yalawildlife.com/logo.png",
  "description": "Premier Yala National Park safari tours and jeep service provider in Sri Lanka",
  "address": {
    "@type": "PostalAddress",
    "streetAddress": "Safari Base, Tissamaharama Road",
    "addressLocality": "Tissamaharama",
    "addressRegion": "Southern Province",
    "postalCode": "82600",
    "addressCountry": "LK"
  },
  "contactPoint": {
    "@type": "ContactPoint",
    "telephone": "+94778158004",
    "contactType": "customer service",
    "availableLanguage": ["English", "Sinhala", "Tamil"]
  },
  "sameAs": [
    "https://facebook.com/yalawildlife",
    "https://instagram.com/yalawildlife",
    "https://twitter.com/yalawildlife"
  ]
};

export const websiteSchema: WebSite = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  "name": "Yala National Park",
  "alternateName": ["Yala National Park Safari", "Yala Wildlife"],
  "url": "https://www.yalawildlife.com",
  "potentialAction": {
    "@type": "SearchAction",
    "target": "https://www.yalawildlife.com/search?q={search_term_string}",
    "query-input": "required name=search_term_string"
  }
};

export const localBusinessSchema: LocalBusiness = {
  "@context": "https://schema.org",
  "@type": "LocalBusiness",
  "name": "Yala Wildlife Safari",
  "image": "https://www.yalawildlife.com/logo.png",
  "description": "Expert safari tours in Yala National Park with professional guides and luxury jeeps",
  "@id": "https://www.yalawildlife.com",
  "url": "https://www.yalawildlife.com",
  "telephone": "+94778158004",
  "address": {
    "@type": "PostalAddress",
    "streetAddress": "Safari Base, Tissamaharama Road",
    "addressLocality": "Tissamaharama",
    "addressRegion": "Southern Province",
    "postalCode": "82600",
    "addressCountry": "LK"
  },
  "geo": {
    "@type": "GeoCoordinates",
    "latitude": "6.3016",
    "longitude": "81.4289"
  },
  "openingHoursSpecification": {
    "@type": "OpeningHoursSpecification",
    "dayOfWeek": [
      "Monday",
      "Tuesday",
      "Wednesday",
      "Thursday",
      "Friday",
      "Saturday",
      "Sunday"
    ],
    "opens": "05:00",
    "closes": "19:00"
  },
  "priceRange": "$$"
};

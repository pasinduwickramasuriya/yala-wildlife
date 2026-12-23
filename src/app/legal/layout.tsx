import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Legal & Policies | Yala Wildlife Safari",
  description:
    "Terms of service, privacy policy, refund policy, and booking guidelines for Yala Wildlife Safari tours in Sri Lanka.",
  alternates: {
    canonical: "https://www.yalawildlife.com/legal",
  },
  openGraph: {
    title: "Legal & Policies | Yala Wildlife Safari",
    description:
      "Terms of service, privacy policy, refund policy, and booking guidelines for Yala Wildlife Safari tours in Sri Lanka.",
    url: "https://www.yalawildlife.com/legal",
    type: "website",
  },
};

export default function LegalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}

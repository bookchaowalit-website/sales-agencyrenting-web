import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Noto_Sans_Thai_Looped, Nunito } from "next/font/google";
import { SITE_URL } from "@/lib/site";
import "./globals.css";
import { socialCard } from "../lib/social-card";

// Font variables sit on <html>: the Reader shell tokens live on :root and read them from there.
// Nunito (rounded Latin) and Noto Sans Thai Looped (rounded loops for Thai): the neighbourhood-map identity, see DESIGN.md.
const nunito = Nunito({ variable: "--font-nunito", subsets: ["latin"], weight: ["400", "600", "700", "800"] });
const thaiLooped = Noto_Sans_Thai_Looped({ variable: "--font-thai-looped", subsets: ["thai"], weight: ["400", "600", "700", "800"], preload: false });

export const viewport: Viewport = { width: "device-width", initialScale: 1 };

const SOCIAL_CARD = socialCard(String(SITE_URL));

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "Agency Renting | Sample property desk", template: "%s | Agency Renting" },
  description: "A bilingual (English and Thai) design demo of a property desk for Thailand, with sample condos, houses and land for rent or sale.",
  authors: [{ name: "Bookchaowalit", url: "https://bookchaowalit.com" }],
  creator: "Bookchaowalit",
  icons: { icon: "/icon.svg" },
  // Canonical, hreflang and og:url are set per page (lib/locale-page.ts pageMetadata), never here.
  openGraph: { type: "website", siteName: "Agency Renting", title: "Agency Renting | Sample property desk", description: "A bilingual design demo of a property desk for Thailand, with sample listings.", ...SOCIAL_CARD.openGraph },
  twitter: SOCIAL_CARD.twitter,
  robots: { index: true, follow: true },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${nunito.variable} ${thaiLooped.variable}`}>
      <body>{children}</body>
    </html>
  );
}

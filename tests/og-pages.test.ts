import { describe, expect, it } from "vitest";
import { pageMetadata } from "@/lib/locale-page";
import { SITE_URL } from "@/lib/site";
import { socialCard } from "@/lib/social-card";

// SITE_URL can come from NEXT_PUBLIC_SITE_URL, so expect what the helper gives for that origin
// (the image card on the https production default; og.test.ts pins the helper itself).
const CARD = socialCard(String(SITE_URL));

describe("every locale page shares the card", () => {
  it("puts the card image and X card on each page's own openGraph", () => {
    for (const locale of ["en", "th"] as const) {
      for (const path of ["", "/listings", "/listings/1", "/about", "/articles", "/contact"]) {
        const meta = pageMetadata(locale, path, path ? "Page" : undefined);
        expect(meta.openGraph).toMatchObject({ url: `/${locale}${path}`, ...CARD.openGraph });
        expect(meta.twitter).toMatchObject(CARD.twitter);
        expect(meta.twitter).not.toHaveProperty("title");
      }
    }
  });
});

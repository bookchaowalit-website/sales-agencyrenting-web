import type { Property } from "./sampleData";

/**
 * A sample area: the city or resort named in a listing's `location` text. Only areas that a listing really has
 * are offered as filters (see areasInUse), and a URL value is accepted only when it is one of these slugs.
 */
export type Area = { slug: string; en: string; th: string; match: string };

export const AREAS: readonly Area[] = [
  { slug: "bangkok", en: "Bangkok", th: "กรุงเทพฯ", match: "Bangkok" },
  { slug: "phuket", en: "Phuket", th: "ภูเก็ต", match: "Phuket" },
  { slug: "chiang-mai", en: "Chiang Mai", th: "เชียงใหม่", match: "Chiang Mai" },
  { slug: "hua-hin", en: "Hua Hin", th: "หัวหิน", match: "Hua Hin" },
  { slug: "pattaya", en: "Pattaya", th: "พัทยา", match: "Pattaya" },
  { slug: "koh-samui", en: "Koh Samui", th: "เกาะสมุย", match: "Koh Samui" },
];

/** The area slug of a listing, or undefined when none of the known areas appears in its location. */
export function areaOf(property: Pick<Property, "location">): string | undefined {
  return AREAS.find((area) => property.location.includes(area.match))?.slug;
}

/** Reads ?area=; anything that is not a known slug means "all", so a chip is never built from raw input. */
export function parseArea(value: string | undefined): string {
  return value && AREAS.some((area) => area.slug === value) ? value : "all";
}

/** The areas that at least one listing has, in the order of AREAS. */
export function areasInUse(properties: readonly Property[]): Area[] {
  const used = new Set(properties.map(areaOf));
  return AREAS.filter((area) => used.has(area.slug));
}

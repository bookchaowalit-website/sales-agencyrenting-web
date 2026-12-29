import Link from "next/link";
import type { ReactNode } from "react";
import { ArticleHeader, EmptyState, Pager, Prose, Reader, ReaderFoot, ReaderHead, TagFilter, Tags, matchesQuery, neighbours } from "@/components/reader-shell";
import { SiteMenu } from "@/components/site-menu";
import { AREAS, areaOf, areasInUse, type Area } from "@/lib/areas";
import { COPY, MODES, money, searchFields, typeLabel, type Locale, type Mode } from "@/lib/copy";
import type { Property } from "@/lib/sampleData";
import { formatListingDate, photoAt } from "@/lib/utils";

const SOURCE = "https://github.com/bookchaowalit-website/sales-agencyrenting-web";
const HUB = "https://bookchaowalit.com/";
type Section = "home" | "listings" | "guides" | "about" | "contact";

/** Top bar, main and footer for one locale. `path` is the page path after the locale, for the language link. */
export function Frame({ locale, path, section, children }: { locale: Locale; path: string; section: Section; children: ReactNode }) {
  const t = COPY[locale];
  const other: Locale = locale === "en" ? "th" : "en";
  return (
    <div lang={locale}>
      <Reader>
        <SiteMenu
          name="Agency Renting"
          tagline={t.tagline}
          home={`/${locale}`}
          menuLabel={t.nav.menu}
          hub={HUB}
          links={[
            { href: `/${locale}/listings`, label: t.nav.listings, current: section === "listings" },
            { href: `/${locale}/articles`, label: t.nav.guides, current: section === "guides" },
            { href: `/${locale}/about`, label: t.nav.about, current: section === "about" },
            { href: `/${locale}/contact`, label: t.nav.contact, current: section === "contact" },
            { href: `/${other}${path}`, label: t.nav.other },
          ]}
        />
        <main id="main" className="rs-main">{children}</main>
        <ReaderFoot source={SOURCE} note={t.footNote} />
      </Reader>
    </div>
  );
}

/**
 * One listing as a card. The title link's ::after covers the whole card, so a click or tap anywhere on it opens
 * the listing; the arrow cue says so. The photo is the listing's own first image (sample data), decorative.
 */
export function PropertyCard({ property, locale, headingLevel = 2, first = false }: { property: Property; locale: Locale; headingLevel?: 2 | 3; first?: boolean }) {
  const t = COPY[locale];
  const Heading = headingLevel === 3 ? "h3" : "h2";
  const photo = property.images[0];
  const tags = [typeLabel(property.property_type, locale), t.modes[property.price_type === "rent" ? "rent" : "sale"]];
  return (
    <article className="ar-card">
      {photo ? (
        // Sample photo from the listing's image field (Unsplash, see lib/sampleData.ts); the title and facts describe it.
        // Asked for at the width it is shown; the first card's photo is the largest thing on a phone, so it goes first. `sizes` follows .ar-grid (280 px columns: two from 631 px, three from 944 px; the breakpoints add 15 px for a classic scrollbar, so in between a sharper photo is asked for, never a blurry one).
        // eslint-disable-next-line @next/next/no-img-element
        <img className="ar-card-photo" src={photoAt(photo, 640)} srcSet={[320, 480, 640, 800].map((w) => `${photoAt(photo, w)} ${w}w`).join(", ")} sizes="(min-width: 1120px) 336px, (min-width: 959px) calc(33.3vw - 37px), (min-width: 800px) calc(50vw - 44px), (min-width: 646px) calc(46vw - 14px), (min-width: 400px) calc(92vw - 4px), calc(100vw - 36px)" alt="" width={800} height={600} loading={first ? "eager" : "lazy"} fetchPriority={first ? "high" : undefined} />
      ) : null}
      <div className="ar-card-body">
        <p className="ar-card-price">{money(property, locale)}</p>
        <p className="ar-card-facts">{t.beds(property.bedrooms)} · {t.size(property.size)}</p>
        <Heading className="ar-card-title"><a className="ar-card-link" href={`/${locale}/listings/${property.id}`}>{property.title}</a></Heading>
        <p className="ar-card-place">{property.location}</p>
        <Tags tags={tags} />
        <span className="ar-card-cue" aria-hidden="true">{t.viewListing} →</span>
      </div>
    </article>
  );
}

export function PropertyGrid({ properties, locale, headingLevel }: { properties: Property[]; locale: Locale; headingLevel?: 2 | 3 }) {
  // role="list": Safari/VoiceOver drops list semantics from a <ul> styled with list-style: none.
  return (
    <ul className="ar-grid" role="list">
      {properties.map((property, index) => <li key={property.id}><PropertyCard property={property} locale={locale} headingLevel={headingLevel} first={index === 0} /></li>)}
    </ul>
  );
}

export function HomeView({ locale, featured }: { locale: Locale; featured: Property[] }) {
  const t = COPY[locale];
  return (
    <Frame locale={locale} path="" section="home">
      <ReaderHead eyebrow={t.homeEyebrow} title={t.homeTitle} lede={t.homeLede}>
        <Link className="rs-button" href={`/${locale}/listings`}>{t.browse}</Link>
        <Link className="rs-plain" href={`/${locale}/about`}>{t.howItWorks}</Link>
      </ReaderHead>
      <section aria-labelledby="picks">
        <h2 id="picks" className="ar-section-title">{t.picks}</h2>
        <p className="ar-section-note">{t.picksNote}</p>
        <PropertyGrid properties={featured} locale={locale} headingLevel={3} />
      </section>
    </Frame>
  );
}

export type ListingFilters = { query: string; mode: Mode; area: string };

/**
 * Filters the listings by search words, rent/sale and area. Each count follows the other filters: a mode chip
 * shows what it would list under the current search and area, an area chip what it would list under the current
 * search and mode.
 */
export function filterListings(properties: Property[], query: string, mode: Mode, area = "all") {
  const matching = properties.filter((property) => matchesQuery(searchFields(property), query));
  const inArea = (property: Property) => area === "all" || areaOf(property) === area;
  const inMode = (property: Property) => mode === "all" || property.price_type === mode;
  const shown = matching.filter((property) => inArea(property) && inMode(property));
  const underArea = matching.filter(inArea);
  const underMode = matching.filter(inMode);
  const counts = Object.fromEntries(MODES.map((item) => [item, item === "all" ? underArea.length : underArea.filter((property) => property.price_type === item).length])) as Record<Mode, number>;
  const areaCounts: Record<string, number> = { all: underMode.length };
  for (const item of AREAS) areaCounts[item.slug] = underMode.filter((property) => areaOf(property) === item.slug).length;
  return { shown, counts, areaCounts };
}

function listingsHref(locale: Locale, { query = "", mode = "all", area = "all" }: { query?: string; mode?: Mode; area?: string }): string {
  const params = new URLSearchParams();
  if (query) params.set("q", query);
  if (mode !== "all") params.set("mode", mode);
  if (area !== "all") params.set("area", area);
  const search = params.toString();
  return `/${locale}/listings${search ? `?${search}` : ""}`;
}

export function ListingsView({ locale, properties, filters }: { locale: Locale; properties: Property[]; filters: ListingFilters }) {
  const t = COPY[locale];
  const { query, mode, area } = filters;
  const { shown, counts, areaCounts } = filterListings(properties, query, mode, area);
  const narrowed = Boolean(query) || mode !== "all" || area !== "all";
  const areaName = (item: Area) => (locale === "th" ? item.th : item.en);
  return (
    <Frame locale={locale} path="/listings" section="listings">
      <ReaderHead title={t.listingsTitle} lede={t.listingsLede} />
      <div className="rs-toolbar">
        {/* The Reader shell's SearchForm, written out so its labels follow the page language. */}
        <form className="rs-search" role="search" action={`/${locale}/listings`} method="get">
          <label>
            <span className="rs-search-label">{t.searchLabel}</span>
            <input type="search" name="q" defaultValue={query} placeholder={t.searchPlaceholder} autoComplete="off" enterKeyHint="search" />
          </label>
          {mode !== "all" ? <input type="hidden" name="mode" value={mode} /> : null}
          {area !== "all" ? <input type="hidden" name="area" value={area} /> : null}
          <button className="rs-button" type="submit">{t.search}</button>
          {query ? <Link className="rs-plain" href={listingsHref(locale, { mode, area })}>{t.clear}</Link> : null}
        </form>
        <TagFilter label={t.modeLabel} options={MODES.map((item) => ({ href: listingsHref(locale, { query, mode: item, area }), label: t.modes[item], count: counts[item], current: mode === item }))} />
        <TagFilter
          label={t.areaLabel}
          options={[
            { href: listingsHref(locale, { query, mode, area: "all" }), label: t.areaAll, count: areaCounts.all, current: area === "all" },
            ...areasInUse(properties).map((item) => ({ href: listingsHref(locale, { query, mode, area: item.slug }), label: areaName(item), count: areaCounts[item.slug], current: area === item.slug })),
          ]}
        />
      </div>
      <p className="rs-count" role="status">{t.count(shown.length, properties.length, narrowed)}</p>
      {shown.length ? (
        <PropertyGrid properties={shown} locale={locale} />
      ) : (
        <EmptyState title={t.emptyTitle} action={<Link className="rs-button" href={`/${locale}/listings`}>{t.clearFilters}</Link>}>{t.emptyBody}</EmptyState>
      )}
    </Frame>
  );
}

export function ListingView({ locale, property, properties }: { locale: Locale; property: Property; properties: Property[] }) {
  const t = COPY[locale];
  const { previous, next } = neighbours(properties, properties.findIndex((item) => item.id === property.id));
  const listed = property.listedDate || property.created_at;
  return (
    <Frame locale={locale} path={`/listings/${property.id}`} section="listings">
      <article>
        <ArticleHeader
          back={{ href: `/${locale}/listings`, label: t.back }}
          tags={[typeLabel(property.property_type, locale), t.modes[property.price_type === "rent" ? "rent" : "sale"]]}
          title={property.title}
          lede={property.location}
          meta={[money(property, locale), t.beds(property.bedrooms), t.baths(property.bathrooms), t.size(property.size), ...(listed ? [`${t.listed} ${formatListingDate(listed)}`] : [])]}
        />
        <Prose>
          {property.images[0] ? (
            <figure>
              {/* Sample photo from Unsplash; decorative, the title and facts above describe the listing. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={property.images[0]} alt="" width={800} height={600} />
            </figure>
          ) : null}
          <p lang="en">{property.description}</p>
          {property.features?.length ? (<><h2>{t.features}</h2><ul lang="en">{property.features.map((item) => <li key={item}>{item}</li>)}</ul></>) : null}
          {property.nearbyPlaces?.length ? (<><h2>{t.nearby}</h2><ul lang="en">{property.nearbyPlaces.map((item) => <li key={item}>{item}</li>)}</ul></>) : null}
          <blockquote><p>{t.sampleNote}</p></blockquote>
        </Prose>
        <Pager
          label={t.pager}
          previous={previous ? { href: `/${locale}/listings/${previous.id}`, title: previous.title, label: t.previous } : undefined}
          next={next ? { href: `/${locale}/listings/${next.id}`, title: next.title, label: t.next } : undefined}
        />
      </article>
    </Frame>
  );
}

export function GuidesView({ locale }: { locale: Locale }) {
  const t = COPY[locale];
  return (
    <Frame locale={locale} path="/articles" section="guides">
      <ReaderHead title={t.guidesTitle} lede={t.guidesLede} />
      <EmptyState title={t.guidesEmptyTitle} action={<Link className="rs-button" href={`/${locale}/listings`}>{t.browse}</Link>}>{t.guidesEmptyBody}</EmptyState>
    </Frame>
  );
}

export function AboutView({ locale }: { locale: Locale }) {
  const t = COPY[locale];
  return (
    <Frame locale={locale} path="/about" section="about">
      <ReaderHead title={t.aboutTitle} lede={t.aboutLede} />
      <Prose>{t.aboutBody.map((text) => <p key={text}>{text}</p>)}</Prose>
    </Frame>
  );
}

export function ContactView({ locale }: { locale: Locale }) {
  const t = COPY[locale];
  return (
    <Frame locale={locale} path="/contact" section="contact">
      <ReaderHead title={t.contactTitle} lede={t.contactLede}>
        <a className="rs-button" href="https://bookchaowalit.com/">{t.contactCta}</a>
      </ReaderHead>
      <Prose><p>{t.contactBody}</p></Prose>
    </Frame>
  );
}

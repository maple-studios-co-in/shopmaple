import { ContentImage as Image } from "@/components/content-image";
import { SiteWord } from "@/components/site-words";
import { Suspense, type CSSProperties, type ReactNode } from "react";
import type { HomeCollectionTile } from "@shopmaple/contracts";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { CampaignBanner } from "@/components/campaign-banner";
import { Hero, heroArtworkProducts } from "@/components/hero";
import { ProductCard } from "@/components/product-card";
import { HomeCarousel } from "@/components/home-carousel";
import { HomeScrollRail } from "@/components/home-scroll-rail";
import { SectionReveal } from "@/components/section-reveal";
import { HomeNimbus } from "@/components/home-nimbus";
import { HomeCompare, HomeEditorial } from "@/components/home-editorial";
import { HomeGames } from "@/components/home-games";
import { HomeEffectsIsland } from "@/components/home-effects-island";
import {
  HomeStatementBand,
  HomeDifference,
  HomeSocial,
  HomeValues,
  HomeCities,
  HomeTestimonial,
  HomeNewsletter,
  HomeProject,
} from "@/components/home-sections";
import { getProductCards } from "@/lib/catalog";
import type { StorefrontDocument } from "@/lib/content";
import { resolveHomeDetails } from "@/lib/home-details-defaults";
import { resolveHomeMerchandising } from "@/lib/home-merchandising-defaults";
import { currentHandles } from "@/lib/retired-products";
import type { ProductPhotos } from "@/lib/template-media-defaults";

/**
 * Where each bundled offer picture used to paint its own arrow (painted out, owner 16 Nov 2026), as the centre's place in
 * the card in percent: the live arrow takes that spot, clear of the picture's words, which sit lower than on the uploads.
 */
const bundledArrowAt: Record<string, { x: number; y: number }> = {
  "/media/home/offer-clearance-sale.webp": { x: 11.3, y: 78.5 },
  "/media/home/offer-minimum-30.webp": { x: 11.7, y: 79.4 },
  "/media/home/offer-best-buy-50k.webp": { x: 11.1, y: 88 },
  "/media/home/offer-furniture-25k.webp": { x: 10.7, y: 86.1 },
};
const arrowPlace = (image: string) => {
  const at = bundledArrowAt[image];
  return at ? { "data-offer-arrow-placed": "", style: { "--offer-arrow-x": `${at.x}%`, "--offer-arrow-y": `${at.y}%` } as CSSProperties } : {};
};

function CollectionTiles({
  items,
  className,
}: {
  items: HomeCollectionTile[];
  className: string;
}) {
  const categories = className.includes("categories");
  return (
    <div className={className}>
      {items.filter((item) => item.enabled).map((item) => (
        <Link href={`/collections/${item.collectionHandle}`} key={item.key} {...(categories ? { "data-category-tile": "" } : { "data-offer-tile": "" })} data-picture-target={`merch:${categories ? "categories" : "offers"}:${item.key}`}>
          <div>
            <Image
              src={item.image}
              // The description is optional (owner, 30 Nov 2026): a category tile shows its title, and an offer tile, which
              // shows only its artwork, is named by its title instead.
              alt={item.alt.trim() || (categories ? "" : item.title)}
              fill
              sizes={className.includes("categories")
                ? "(max-width:749px) calc((100vw - 52px) / 2), (min-width:1440px) 210px, calc((100vw - 180px) / 6)"
                : "(max-width:749px) calc(70vw - 22.4px), (min-width:1440px) 328px, calc((100vw - 128px) / 4)"}
            />
          </div>
          {categories ? <h3 data-category-title>{item.title}</h3> : null}
          {categories && <ArrowRight aria-hidden size={14} data-category-arrow />}
          {/* Each offer carries the categories' arrow too, in Maple's dark red (owner, 10 Nov 2026), turning maple when the
              card is pointed at. The bundled artwork no longer paints an arrow of its own, so every offer gets this one,
              hover and all (owner, 16 Nov 2026). */}
          {!categories && <ArrowRight aria-hidden size={16} data-offer-arrow {...arrowPlace(item.image)} />}
        </Link>
      ))}
    </div>
  );
}

/** The product rows' own words, changed on Site words or by clicking them in the live preview. */
const railWords = {
  bestsellers: { eyebrow: "home.bestsellers.eyebrow", viewAll: "home.bestsellers.viewAll" },
  chairs: { eyebrow: "home.chairs.eyebrow", viewAll: "home.chairs.viewAll" },
} as const;

async function HomeProducts({
  handles,
  heading,
  label,
  browseHref,
  lede,
  scrollbar = false,
  words,
}: {
  handles: string[];
  heading?: string;
  label: string;
  browseHref: string;
  /** A sentence under the heading. */
  lede?: ReactNode;
  /** Whose theme words the row shows (Site words). */
  words: keyof typeof railWords;
  /** A plain row: no arrows and no scrollbar, just dragging and touch (Bestsellers). */
  scrollbar?: boolean;
}) {
  const products = await getProductCards(handles).catch(async () => {
    // Preserve healthy siblings when one failed card invalidates the batch.
    const recovered = await Promise.all(
      handles.map((handle) => getProductCards([handle]).catch(() => [])),
    );
    return recovered.flat();
  });
  return (
    <section className="home-products home-container" aria-label={label}>
      {heading && (
        <header className="home-rail-heading">
          <div>
            <p className="home-eyebrow" data-rail-eyebrow><SiteWord k={railWords[words].eyebrow} /></p>
            <h2>{heading}</h2>
            {lede && <p className="home-rail-lede" data-rail-lede>{lede}</p>}
          </div>
          <Link href={browseHref} aria-label={`View all ${heading}`} data-rail-viewall data-fill-button="outline"><SiteWord k={railWords[words].viewAll} /> {heading.toLowerCase()} →</Link>
        </header>
      )}
      {products.length ? (
        scrollbar ? (
          <HomeScrollRail label={label}>
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </HomeScrollRail>
        ) : (
          <HomeCarousel label={label}>
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </HomeCarousel>
        )
      ) : (
        <p className="home-catalogue-unavailable">
          <SiteWord k="home.rails.unavailable" />{" "}
          <Link href="/collections/all"><SiteWord k="home.rails.browseAll" /></Link>
        </p>
      )}
    </section>
  );
}

/** A product rail's place while its cards are read: the band it will fill, so nothing below it jumps when it arrives. */
function RailPlaceholder({ label }: { label: string }) {
  return <section className="home-products home-container" aria-label={label} aria-busy="true" data-rail-placeholder />;
}

/** The artwork placements the hero reads: its opening still and its four category tiles. */
const heroMedia = (content: StorefrontDocument) => content.templateMedia?.filter(item =>
  item.key === "home-workshop-poster" || item.key.startsWith("home-hero-"));

/** The Keeri products whose photos the homepage's artwork needs where staff have uploaded none (lib/product-photos.ts). */
export function homeArtworkProducts(content: StorefrontDocument): string[] {
  if (!content.homeSections.some((section) => section.key === "hero" && section.enabled)) return [];
  return heroArtworkProducts(resolveHomeDetails(content.homeDetails).hero, heroMedia(content));
}

/**
 * The homepage assembled from one content document: the published snapshot for visitors, a draft for staff previews.
 * `photos` holds the Keeri product photos that stand in for artwork staff have not uploaded (homeArtworkProducts).
 */
export function HomePage({ content, photos }: { content: StorefrontDocument; photos?: ProductPhotos }) {
  const copy = content.homeCopy;
  const details = resolveHomeDetails(content.homeDetails);
  const merchandising = resolveHomeMerchandising(content.homeMerchandising);
  const sections: Record<string, ReactNode> = {
    hero: <Hero content={details.hero} media={heroMedia(content)} photos={photos} />,
    announcement: <CampaignBanner campaign="landing-announcement" layout="strip" content={content} eager />,
    difference: <HomeDifference content={details.difference} media={content.templateMedia} />,
    categories: (
      <section className="home-category-section home-container">
        <h2>{copy.categoryHeading}</h2>
        <span className="home-heading-ornament" data-heading-ornament aria-hidden="true">
          <i data-ornament-line />
          <svg data-ornament-flower viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
            {[0, 45, 90, 135, 180, 225, 270, 315].map((angle) => <ellipse key={angle} cx="12" cy="5.4" rx="2" ry="4.4" transform={`rotate(${angle} 12 12)`} />)}
            <circle cx="12" cy="12" r="1.7" fill="#fff" />
          </svg>
          <i data-ornament-line />
        </span>
        <CollectionTiles items={merchandising.categories} className="home-categories" />
      </section>
    ),
    ticker: <HomeStatementBand text={copy.ticker} />,
    offers: (
      <section className="home-container" aria-label="Offer collections">
        <CollectionTiles
          className="home-offers home-offer-tiles"
          items={merchandising.offers}
        />
      </section>
    ),
    nimbus: <HomeNimbus content={details.nimbus} media={content.templateMedia?.filter(item => item.key === "home-nimbus")} />,
    "dining-banner": <CampaignBanner campaign="landing-dining-table" content={content} />,
    instagram: (
      <HomeSocial
        posts={content.instagramPosts}
        heading={copy.socialHeading}
        autoplay={content.motion.autoplaySocial}
      />
    ),
    bestsellers: (
      <Suspense fallback={<RailPlaceholder label="Bestsellers" />}>
        <HomeProducts
          handles={currentHandles(merchandising.bestsellers)}
          heading={copy.bestsellersHeading}
          label="Bestsellers"
          browseHref="/collections/all"
          lede={<SiteWord k="home.bestsellers.lede" />}
          scrollbar
          words="bestsellers"
        />
      </Suspense>
    ),
    "seating-banner": <CampaignBanner campaign="landing-sofa-accent-chair" content={content} />,
    chairs: (
      <Suspense fallback={<RailPlaceholder label="Chair collection" />}>
        <HomeProducts
          handles={currentHandles(merchandising.chairs)}
          heading={copy.chairsHeading ?? "Chairs"}
          label="Chair collection"
          // Straight to the chair listing (frame 1:1094); the bare address keeps the older chairs editorial.
          browseHref="/collections/chairs?page=1"
          words="chairs"
        />
      </Suspense>
    ),
    promos: (
      <div className="campaign-promo-grid home-container">
        <CampaignBanner campaign="landing-dining" compact content={content} />
        <CampaignBanner campaign="landing-storage" compact content={content} />
        <CampaignBanner campaign="landing-consoles" compact content={content} />
      </div>
    ),
    games: <HomeGames content={details.games} />,
    editorial: <HomeEditorial content={details.editorial} media={content.templateMedia} />,
    compare: (
      <Suspense fallback={<section className="home-compare home-container" aria-label={details.compare.heading} aria-busy="true" data-compare-placeholder />}>
        <HomeCompare content={details.compare} />
      </Suspense>
    ),
    testimonial: (
      <HomeTestimonial
        content={details.testimonial}
        media={content.templateMedia}
        films={content.templateFilms}
        heading={copy.testimonialHeading}
        subheading={copy.testimonialSubheading}
      />
    ),
    newsletter: <HomeNewsletter content={details.newsletter} media={content.templateMedia} />,
    values: <HomeValues content={details.values} media={content.templateMedia} watermark />,
    cities: (
      <HomeCities content={details.cities} autoplay={content.motion.autoplayCities} media={content.templateMedia} layout={content.homeCitiesLayout} />
    ),
    project: <HomeProject content={details.project} />,
  };
  return (
    <SectionReveal enabled={content.motion.revealSections}>
      <h1 className="sr-only">Maple Furnishers</h1>
      {content.homeSections
        .filter((section) => section.enabled)
        .map((section) => (
          <div
            className="managed-home-section"
            key={section.key}
            data-home-section={section.key}
          >
            {sections[section.key]}
          </div>
        ))}
      <HomeEffectsIsland />
    </SectionReveal>
  );
}

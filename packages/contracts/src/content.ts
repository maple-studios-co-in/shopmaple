import { z } from "zod";
import { isShopifyMedia } from "./shopify-media-removal";
import { siteChromeSchema } from "./site-chrome";
import { authoredArticlesSchema, authoredBlocksSchema } from "./authored-articles";
import { editorialContentSchema, editorialDocumentSchema } from "./editorial-content";
import { servicePagesContentSchema } from "./service-pages";
import { categoryPageContentSchema } from "./category-content";
import { campaignScheduleSchema } from "./campaign-schedule";
import { storyPageContentSchema } from "./story-content";
import { homeDetailsSchema } from "./home-details";
import { nimbusPageContentSchema } from "./nimbus-content";
import { collectionLandingContentSchema } from "./collection-landing";
import { templateFilmsSchema } from "./template-films";
import { siteWordsSchema } from "./site-words";
import { collectionHeroKeys, landingBannerKeys, pictureSlotDecorativeKeys, pictureSlotKeys, pictureSlotResponsiveKeys } from "./picture-slots";
import { bannerLookSchema, collectionBannerLookSchema } from "./banner-look";
export const homeSectionKeys = [
  "hero",
  "announcement",
  "difference",
  "categories",
  "ticker",
  "offers",
  "nimbus",
  "dining-banner",
  "instagram",
  "bestsellers",
  "seating-banner",
  "chairs",
  "promos",
  "games",
  "editorial",
  "compare",
  "testimonial",
  "newsletter",
  "values",
  "cities",
  "project",
] as const;
export const campaignKeys = [
  "landing-announcement",
  "landing-dining-table",
  "landing-sofa-accent-chair",
  "landing-dining",
  "landing-storage",
  "landing-consoles",
  "sofas-hero",
  "sofas-sale",
  "tables-hero",
  "tables-sale",
  "chairs-hero",
  "chairs-sale",
  "beds-hero",
  "beds-sale",
  "outdoors-hero",
  "tv-units-hero",
] as const;
const text = (max: number) =>
  z
    .string()
    .max(max)
    .refine(
      (v) => !/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(v),
      "Control characters are not content",
    );
const cleanUrl = (value: string) =>
  !/[\s\\%\u0000-\u001f\u007f]/.test(value) &&
  !value.split(/[/?#]/).some(segment => segment === "." || segment === "..") &&
  !value.replace(/^https:\/\//i, "").split(/[?#]/)[0]!.includes("//");
/** The store's own top-level routes. A page slug can never be one of them, and a one-segment store link is a page only
 *  when it is not one of them (pages moved from /pages/<slug> to /<slug>, 10 Nov 2026). */
export const storeRouteNames = ["account", "admin", "api", "blogs", "cart", "checkout", "collections", "favourites", "home", "media", "orders", "pages", "policies", "products"] as const;
const pageSegment = `(?!(?:${storeRouteNames.join("|")})(?:#|$))[a-z0-9-]+`;
const storeLinkPattern = new RegExp(
  `^\\/(?:collections\\/[a-z0-9-]+|products\\/[a-z0-9-]+|${pageSegment}|pages\\/[a-z0-9-]+|blogs\\/[a-z0-9-]+(?:\\/[a-z0-9-]+)?|policies\\/[a-z0-9-]+)?(?:#[a-z0-9-]+)?$`,
);
export const contentLinkSchema = z
  .string()
  .max(500)
  .refine(
    (value) =>
      cleanUrl(value) && storeLinkPattern.test(value),
    "Use a canonical store link",
  );
export const contentImageSchema = z
  .string()
  .max(1000)
  .refine((value) => {
    // The store's own media only: uploads and bundled files under /media/. Shopify's files are no longer accepted
    // (owner, 11 Nov 2026); stored content that still names one is read through withoutShopifyMedia.
    if (!cleanUrl(value)) return false;
    return /^\/media\/[a-zA-Z0-9_./-]+$/.test(value) && !isShopifyMedia(value);
  }, "Use approved Maple media");
export const templateMediaKeys = [
  "home-workshop-poster", "home-hero-sofas", "home-hero-chairs", "home-hero-tables", "home-hero-beds",
  "home-nimbus", "home-newsletter", "home-testimonial-poster",
  "nimbus-room-bedroom", "nimbus-room-living", "nimbus-room-dining", "nimbus-room-collection",
  "nimbus-origin", "nimbus-slide-living", "nimbus-slide-bedroom", "nimbus-slide-dining", "nimbus-project",
  "nimbus-hero-poster", "nimbus-craft-poster", "story-hero", "story-film-poster",
  // Our Story's redesign (owner, 10 Nov 2026): the belief photo and one per journey chapter. The film poster above stays
  // valid for older revisions, though the page no longer shows the film.
  "story-belief", "story-chapter-1", "story-chapter-2", "story-chapter-3", "story-chapter-4", "story-chapter-5",
  "story-chapter-6", "story-chapter-7",
  // The contact page's redesign (Figma 298:511; owner, 10 Nov 2026): the opening photo and the Delhi workshop.
  "contact-studio", "contact-workshop",
  // The Bulk Enquiry redesign (Figma 298:924; owner, 10 Nov 2026): the opening, one photo per step and the proposal's.
  "bulk-hero", "bulk-step-meet", "bulk-step-design", "bulk-step-deliver", "bulk-proposal",
  // The Terra Collection (Figma 311:921; owner, 10 Nov 2026): its photos in page order, rooms, cards and concepts by position.
  "terra-hero", "terra-origin", "terra-room-1", "terra-room-2", "terra-room-3", "terra-detail",
  "terra-browse-1", "terra-browse-2", "terra-browse-3", "terra-browse-4", "terra-piece-1", "terra-piece-2", "terra-piece-3", "terra-piece-4",
  "home-difference-1", "home-difference-2", "home-difference-3", "home-difference-4",
  "home-value-quiet-luxury", "home-value-real-living", "home-value-ages-beautifully", "home-value-strength",
  "home-city-delhi", "home-city-kolkata", "home-city-hyderabad", "home-city-varanasi", "home-city-mumbai",
  "home-city-jaipur", "home-city-bengaluru", "home-city-chennai", "home-city-gujarat",
  "home-city-artwork-1", "home-city-artwork-2", "home-city-artwork-3", "home-city-artwork-4",
  "home-city-artwork-5", "home-city-artwork-6", "home-city-artwork-7", "home-city-artwork-8", "home-city-agra",
  // Pictures fixed in code until the owner made them admin slots (12 Nov 2026): picture-slots.ts.
  ...pictureSlotKeys,
] as const;
export const templateMediaDecorativeKeys = [
  "home-hero-sofas", "home-hero-chairs", "home-hero-tables", "home-hero-beds",
  "home-difference-1", "home-difference-2", "home-difference-3", "home-difference-4",
  "home-value-quiet-luxury", "home-value-real-living", "home-value-ages-beautifully", "home-value-strength",
  "home-city-artwork-1", "home-city-artwork-2", "home-city-artwork-3", "home-city-artwork-4",
  "home-city-artwork-5", "home-city-artwork-6", "home-city-artwork-7", "home-city-artwork-8",
  ...pictureSlotDecorativeKeys,
] as const;
/**
 * Placements whose picture may go without a description: the decorative ones, and the category pages' banners, whose
 * picture often carries its own words (owner, 30 Nov 2026: "until and unless the description is written the person is not
 * able to upload the banner"). Where such a banner needs a name, the page gives it one.
 */
export const templateMediaOptionalAltKeys = [...templateMediaDecorativeKeys, ...landingBannerKeys] as const;
export const homeCityKeys = [
  "delhi", "kolkata", "hyderabad", "varanasi", "mumbai", "jaipur", "bengaluru", "chennai", "gujarat",
  "artwork-1", "artwork-2", "artwork-3", "artwork-4", "artwork-5", "artwork-6", "artwork-7", "artwork-8", "agra",
] as const;
export type HomeCityKey = typeof homeCityKeys[number];
export const homeCitiesLayoutSchema = z.array(z.object({
  key: z.enum(homeCityKeys),
  enabled: z.boolean(),
}).strict()).length(homeCityKeys.length).refine(
  items => new Set(items.map(item => item.key)).size === items.length,
  "City placements must include every identity exactly once",
);
export type HomeCitiesLayout = z.infer<typeof homeCitiesLayoutSchema>;
export const templateMediaResponsiveKeys = [
  "home-nimbus", "nimbus-room-collection", "nimbus-slide-living", "nimbus-slide-bedroom", "nimbus-slide-dining", "nimbus-hero-poster",
  "terra-hero",
  ...pictureSlotResponsiveKeys,
] as const;
export type TemplateMediaKey = typeof templateMediaKeys[number];
/**
 * The collection pages' banners (owner, 20 Nov 2026: each collection page opens with a banner the size of the category
 * pages' banners). Each may have a square phone picture beside its wide one, and says how it shows its picture: "banner",
 * the picture is the whole banner with its own words, as on the category pages; "photo", a photo behind the collection's
 * name and line. Without a choice a picture shows as the whole banner.
 */
export const templateMediaPhoneOptionalKeys = collectionHeroKeys;
export const collectionBannerDisplays = ["banner", "photo"] as const;
export type CollectionBannerDisplay = (typeof collectionBannerDisplays)[number];
/** One placement's artwork; exported so the admin can tell which placements of a draft are ready to save. */
export const templateMediaItemSchema = z.object({
  key: z.enum(templateMediaKeys),
  image: contentImageSchema,
  mobileImage: contentImageSchema.optional(),
  alt: z.string().max(200).refine(value => !/[\u0000-\u001f\u007f]/.test(value), "Use text without control characters"),
  display: z.enum(collectionBannerDisplays).optional(),
  /** How the collection's name and line read over a photo (display "photo"; owner, 25 Nov 2026). */
  look: collectionBannerLookSchema.optional(),
}).strict().superRefine((value, ctx) => {
  const responsive = (templateMediaResponsiveKeys as readonly string[]).includes(value.key);
  const phoneOptional = (templateMediaPhoneOptionalKeys as readonly string[]).includes(value.key);
  if (!phoneOptional && responsive !== (value.mobileImage !== undefined))
    ctx.addIssue({ code: "custom", path: ["mobileImage"], message: responsive ? "Choose both desktop and mobile artwork" : "This artwork has one image" });
  if (!phoneOptional && value.display !== undefined)
    ctx.addIssue({ code: "custom", path: ["display"], message: "Only a collection page's banner says how it shows its picture" });
  if (!phoneOptional && value.look !== undefined)
    ctx.addIssue({ code: "custom", path: ["look"], message: "Only a collection page's banner has words over its picture" });
  if (!value.alt.trim() && !(templateMediaOptionalAltKeys as readonly string[]).includes(value.key))
    ctx.addIssue({ code: "custom", path: ["alt"], message: "Describe this artwork" });
});
export const templateMediaSchema = z.array(templateMediaItemSchema).max(templateMediaKeys.length).refine(
  items => new Set(items.map(item => item.key)).size === items.length, "Artwork placements must be unique",
);
export type TemplateMediaItem = z.infer<typeof templateMediaItemSchema>;
export type TemplateMedia = z.infer<typeof templateMediaSchema>;
const merchandisingSlug = (max: number) => z.string().max(max).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const merchandisingText = (max: number) => z.string().max(max).refine(
  value => value.trim().length > 0 && !/[\u0000-\u001f\u007f]/.test(value),
  "Use nonblank text without control characters",
);
export const homeCollectionTileSchema = z.object({
  key: merchandisingSlug(80),
  title: merchandisingText(120),
  collectionHandle: merchandisingSlug(200),
  image: contentImageSchema,
  /**
   * What the picture shows. Optional (owner, 30 Nov 2026, for every banner): an offer's artwork carries its own words, and a
   * tile without a description is named by its title (components/home-page.tsx).
   */
  alt: z.string().max(200).refine(value => !/[\u0000-\u001f\u007f]/.test(value), "Use text without control characters"),
  enabled: z.boolean(),
}).strict();
const productRailSchema = z.array(merchandisingSlug(200)).max(12).refine(
  handles => new Set(handles).size === handles.length, "Product handles must be unique",
);
const collectionRailSchema = z.array(homeCollectionTileSchema).max(12).refine(
  tiles => new Set(tiles.map(tile => tile.key)).size === tiles.length, "Collection tile keys must be unique",
);
export const homeMerchandisingSchema = z.object({
  bestsellers: productRailSchema,
  chairs: productRailSchema,
  categories: collectionRailSchema,
  offers: collectionRailSchema,
}).strict();
/** What an offer says to the shopper, however it is scheduled. */
const dealOfferFields = {
  offer: text(40).refine(offer => offer.trim().length > 0, "Describe the offer"),
  code: z.string().regex(/^[A-Z0-9][A-Z0-9%-]{1,23}$/, "Use 2–24 capital letters, numbers, % or -"),
};
/**
 * Legacy: a campaign's offer for the product page's countdown, which no longer reads it (10 Nov 2026: the page shows only
 * the product's own Keeri offer, whose code checkout takes). Kept so content saved with one still parses; nothing edits it.
 */
export const campaignDealSchema = z.object(dealOfferFields).strict();
/** Staff-entered card highlights: colours for option names, and per-product New and Limited flags and review ratings. */
export const productHighlightsSchema = z.object({
  swatches: z.array(z.object({ name: text(80).refine(name => name.trim().length > 0, "A colour needs a name"), hex: z.string().regex(/^#[0-9a-fA-F]{6}$/) }).strict()).max(200),
  products: z.array(z.object({
    handle: merchandisingSlug(200),
    isNew: z.boolean(),
    // A "Limited" tag on the card; optional so documents saved before it stay valid.
    isLimited: z.boolean().optional(),
    // The average and count of real customer reviews; never estimated.
    // The review count is optional: the owner may hold a piece's real rating without the count behind it.
    rating: z.object({ value: z.number().min(1).max(5), count: z.number().int().min(1).max(100_000).optional() }).strict().nullable(),
  }).strict()).max(300),
  // Legacy and unread since 10 Nov 2026: a store-wide offer the product page used to count down to. The page now shows
  // only the product's own Keeri offer, whose code checkout takes. Kept so documents saved with one still parse.
  deal: z.object({
    ...dealOfferFields,
    endsAt: z.iso.datetime({ offset: true }),
  }).strict().optional(),
}).strict().superRefine((value, ctx) => {
  if (new Set(value.swatches.map(swatch => swatch.name.trim().toLowerCase())).size !== value.swatches.length)
    ctx.addIssue({ code: "custom", message: "Swatch names must be unique" });
  if (new Set(value.products.map(product => product.handle)).size !== value.products.length)
    ctx.addIssue({ code: "custom", message: "Product handles must be unique" });
});
export type ProductHighlights = z.infer<typeof productHighlightsSchema>;
export type HomeCollectionTile = z.infer<typeof homeCollectionTileSchema>;
export type HomeMerchandising = z.infer<typeof homeMerchandisingSchema>;
const socialLink = z
  .string()
  .max(300)
  .regex(/^https:\/\/(?:www\.)?instagram\.com\/(?:p|reel)\/[A-Za-z0-9_-]+\/$/);
/** One hand-picked Instagram post on the homepage. */
export const instagramPostSchema = z
  .object({
    href: socialLink,
    src: contentImageSchema,
    alt: text(200).min(1),
  })
  .strict();
export const campaignContentSchema = z
  .object({
    key: z.enum(campaignKeys),
    label: text(120),
    headline: z.array(text(120)).min(1).max(3),
    supporting: text(300),
    offer: z.array(text(120)).max(3),
    eligibility: text(300),
    cta: text(80),
    href: contentLinkSchema,
    schedule: campaignScheduleSchema.nullable().optional(),
    // Legacy and unread (see campaignDealSchema); campaigns saved with one stay valid.
    deal: campaignDealSchema.optional(),
    /** Whether the words and button show, the shade behind them and the type style (banner-look.ts; owner, 25 Nov 2026). */
    look: bannerLookSchema.optional(),
    artwork: z
      .object({
        desktopImage: contentImageSchema,
        mobileImage: contentImageSchema,
        /**
         * What the picture shows, for screen readers. Optional (owner, 30 Nov 2026): a banner's picture often has its own
         * words, and the banner's words then speak for it (components/campaign-banner.tsx).
         */
        alt: text(200),
        /**
         * The homepage announcement strip only (owner, 19 Nov 2026): "banner", the picture is a finished banner with its own
         * words and button, shown whole; "photo", a photo for the strip's left side beside the campaign's words. Absent, a
         * library picture is a banner and the theme's own photo is a photo. Every other banner ignores it.
         */
        display: z.enum(["banner", "photo"]).optional(),
      })
      .strict()
      .nullable()
      .default(null),
  })
  .strict();
export const contentPageSchema = z
  .object({
    slug: z
      .string()
      .max(80)
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
      .refine(
        (s) =>
          ![
            "contact",
            "bulk-enquiry",
            "chairs",
            "tables",
            "sofas",
            "nimbus-collection",
            "terra-collection",
            "our-story",
            "returns",
            "admin",
            "account",
            "cart",
            "checkout",
            // Pages live at /<slug> (10 Nov 2026), beside the store's own top-level routes.
            ...storeRouteNames,
          ].includes(s),
        "This page route is reserved",
      ),
    title: text(160).min(1),
    description: text(300),
    body: text(8000),
    blocks: authoredBlocksSchema.optional(),
    /** The page body as rich text; once set, it is shown instead of blocks or body. */
    content: editorialDocumentSchema.optional(),
    banner: z
      .object({
        desktopImage: contentImageSchema,
        mobileImage: contentImageSchema,
        /** Optional, as for every banner (owner, 30 Nov 2026); without it the button's words or the page's title name the banner. */
        alt: text(200),
        href: contentLinkSchema,
        /** The button's words; empty, the banner has no button and links as a whole (owner, 25 Nov 2026). */
        label: text(80),
      })
      .strict()
      .nullable(),
  })
  .strict()
  .superRefine((page, ctx) => {
    if ((page.blocks !== undefined || page.content !== undefined) && new TextEncoder().encode(JSON.stringify(page)).length > 48 * 1024)
      ctx.addIssue({ code: "custom", message: "Page exceeds 48 KiB" });
  });
/** The whole storefront content, as stored and as the admin sends it (the API's request limit matches). */
export const contentByteLimit = 1024 * 1024;
export const storefrontContentSchema = z
  .object({
    schemaVersion: z.literal(1),
    // Legacy snapshots retain source navigation and footer defaults.
    siteChrome: siteChromeSchema.optional(),
    editorialContent: editorialContentSchema.optional(),
    authoredArticles: authoredArticlesSchema.optional(),
    homeSections: z
      .array(
        z
          .object({ key: z.enum(homeSectionKeys), enabled: z.boolean() })
          .strict(),
      )
      .min(1)
      .max(homeSectionKeys.length),
    homeCopy: z
      .object({
        categoryHeading: text(160),
        bestsellersHeading: text(160),
        chairsHeading: text(160).optional(),
        socialHeading: text(160),
        ticker: text(600),
        testimonialHeading: text(160),
        testimonialSubheading: text(300),
      })
      .strict(),
    campaigns: z.array(campaignContentSchema).max(16),
    instagramPosts: z
      .array(instagramPostSchema)
      .min(1)
      .max(30),
    pages: z.array(contentPageSchema).max(20),
    landingPages: z.array(categoryPageContentSchema).max(3).default([]),
    // Legacy revisions omit this field and retain the original Our Story template.
    storyPage: storyPageContentSchema.optional(),
    // Legacy revisions retain the original homepage template copy.
    homeDetails: homeDetailsSchema.optional(),
    // Absent in legacy revisions, preserving the original city order and visibility.
    homeCitiesLayout: homeCitiesLayoutSchema.optional(),
    homeMerchandising: homeMerchandisingSchema.optional(),
    productHighlights: productHighlightsSchema.optional(),
    templateMedia: templateMediaSchema.optional(),
    // Legacy revisions retain the original Nimbus collection template copy.
    nimbusPage: nimbusPageContentSchema.optional(),
    // The Terra Collection (Figma 311:921; owner, 10 Nov 2026); revisions saved before it keep its default copy.
    terraPage: collectionLandingContentSchema.optional(),
    // Films chosen for the testimonial and the collection pages (owner, 12 Nov 2026); absent where none was chosen.
    templateFilms: templateFilmsSchema.optional(),
    // The theme's own words (small headings, buttons, form labels) staff changed (owner, 16 Nov 2026); absent keeps them all.
    siteWords: siteWordsSchema.optional(),
    // Legacy revisions retain the original service page templates.
    servicePages: servicePagesContentSchema.optional(),
    motion: z
      .object({
        autoplaySocial: z.boolean(),
        autoplayCities: z.boolean(),
        autoplayTicker: z.boolean().optional(),
        revealSections: z.boolean(),
      })
      .strict(),
  })
  .strict()
  .superRefine((value, ctx) => {
    for (const list of [
      value.homeSections.map((s) => s.key),
      value.campaigns.map((c) => c.key),
      value.instagramPosts.map((p) => p.href.replace("www.", "")),
      value.pages.map((p) => p.slug),
      value.landingPages.map((p) => p.slug),
    ])
      if (new Set(list).size !== list.length)
        ctx.addIssue({
          code: "custom",
          message: "Content identities must be unique",
        });
    // Room for every policy and article in full (owner, 24 Nov 2026: add as many as needed); the API takes up to 1 MiB.
    if (new TextEncoder().encode(JSON.stringify(value)).length > contentByteLimit)
      ctx.addIssue({ code: "custom", message: "Content exceeds 1 MiB" });
  });
export type StorefrontContent = z.infer<typeof storefrontContentSchema>;
export type CampaignContent = z.infer<typeof campaignContentSchema>;
export type ContentPage = z.infer<typeof contentPageSchema>;

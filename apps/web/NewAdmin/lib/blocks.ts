/**
 * The section library: every kind of section (Odoo calls them blocks or snippets), its layouts, its settings and the
 * words and pictures it starts with. Data only; NewAdmin/components/render draws them.
 *
 * Unlike Odoo, where each layout is a separate snippet, a section keeps its words and pictures when the owner switches
 * its layout (a hero can go from "photo beside words" to "words over a photo" without retyping).
 */
import type { Catalog } from "./catalog";
import { defaultBlockStyle, newId, type Block, type BlockProps, type BlockStyle, type PageKind } from "./model";

export type BlockContext = { storeName: string; catalog: Catalog };
export type ShowIf = (props: BlockProps, variant: string) => boolean;
type FieldBase = { key: string; label: string; help?: string; showIf?: ShowIf };
export type Option = { value: string; label: string };
export type FieldSpec =
  | (FieldBase & { kind: "text"; multiline?: boolean; placeholder?: string; max?: number })
  | (FieldBase & { kind: "image" })
  | (FieldBase & { kind: "video" })
  | (FieldBase & { kind: "link" })
  | (FieldBase & { kind: "select"; options: Option[] })
  | (FieldBase & { kind: "toggle" })
  | (FieldBase & { kind: "range"; min: number; max: number; step?: number; unit?: string })
  | (FieldBase & { kind: "source" })
  | (FieldBase & { kind: "product" })
  | (FieldBase & { kind: "date" })
  | (FieldBase & { kind: "icon" })
  | (FieldBase & { kind: "items"; itemName: string; titleKey: string; fields: FieldSpec[]; min?: number; max?: number; makeItem: () => Record<string, unknown> });

export type BlockCategory = "intro" | "products" | "promotions" | "content" | "images" | "social" | "contact" | "faq" | "layout" | "store";
export type Variant = { id: string; name: string; description: string };
export type BlockDefinition = {
  type: string; name: string; category: BlockCategory; description: string; keywords: string[];
  variants: Variant[]; style?: (variant: string) => Partial<BlockStyle>;
  defaults: (ctx: BlockContext, variant: string) => BlockProps; fields: FieldSpec[];
  /** Store templates only belong on their own page. */
  onlyOn?: PageKind[];
};

export const blockCategories: { id: BlockCategory; label: string }[] = [
  { id: "intro", label: "Intro & banners" },
  { id: "products", label: "Products" },
  { id: "promotions", label: "Offers" },
  { id: "content", label: "Text & features" },
  { id: "images", label: "Images & video" },
  { id: "social", label: "Reviews & trust" },
  { id: "contact", label: "Contact & sign-up" },
  { id: "faq", label: "Questions" },
  { id: "layout", label: "Spacing" },
  { id: "store", label: "Store templates" },
];

/** Icons a feature or promise can show (lucide names, drawn by the blocks). */
export const iconChoices = [
  "truck", "shield-check", "hammer", "rotate-ccw", "leaf", "sofa", "credit-card", "headphones", "sparkles", "badge-percent",
  "clock", "map-pin", "gift", "star", "heart", "package", "ruler", "palette", "house", "phone", "mail", "message-circle", "award", "thumbs-up",
] as const;

const v = (id: string, name: string, description: string): Variant => ({ id, name, description });
const only = (...variants: string[]): ShowIf => (_props, variant) => variants.includes(variant);
const not = (...variants: string[]): ShowIf => (_props, variant) => !variants.includes(variant);
const text = (key: string, label: string, extra: Partial<Extract<FieldSpec, { kind: "text" }>> = {}): FieldSpec => ({ kind: "text", key, label, ...extra });
const select = (key: string, label: string, options: [string, string][], extra: Partial<FieldBase> = {}): FieldSpec =>
  ({ kind: "select", key, label, options: options.map(([value, label]) => ({ value, label })), ...extra });

const heightOptions: [string, string][] = [["auto", "Fit the words"], ["medium", "Medium"], ["tall", "Tall"], ["screen", "Full screen"]];
const cardStyles: [string, string][] = [["plain", "Plain"], ["card", "On a card"], ["framed", "With a border"]];
const ratios: [string, string][] = [["portrait", "Tall (4:5)"], ["square", "Square"], ["landscape", "Wide (4:3)"]];
const sorts: [string, string][] = [["featured", "Featured"], ["price-asc", "Price, low to high"], ["price-desc", "Price, high to low"], ["rating", "Best rated"]];
const ctaFields = (n = ""): FieldSpec[] => [text(`cta${n}Label`, n ? "Second button words" : "Button words", { help: "Leave empty for no button" }), { kind: "link", key: `cta${n}Link`, label: n ? "Second button goes to" : "Button goes to" }];
const intro = (extra: FieldSpec[] = []): FieldSpec[] => [text("eyebrow", "Small line above"), text("title", "Heading"), text("text", "Text", { multiline: true }), ...extra];
const days = (n: number) => new Date(Date.now() + n * 86_400_000).toISOString().slice(0, 10);

export const blockDefinitions: BlockDefinition[] = [
  {
    type: "hero", name: "Hero banner", category: "intro", keywords: ["banner", "intro", "cover", "header", "welcome"],
    description: "The first thing visitors see: a big heading, a photo and a button.",
    variants: [
      v("split", "Photo beside words", "Heading and button on one side, a photo on the other"),
      v("cover", "Words over a photo", "A full-width photo with the words on top"),
      v("centered", "Centred over a photo", "A photo behind centred words"),
      v("collage", "Two photos", "Words beside two overlapping photos"),
      v("minimal", "Big headline", "Large words, no photo"),
    ],
    style: (variant) => variant === "cover" || variant === "centered" ? { surface: "dark", paddingTop: "none", paddingBottom: "none", width: "full" }
      : variant === "minimal" ? { surface: "soft", align: "center", paddingTop: "xl", paddingBottom: "xl" } : { paddingTop: "m", paddingBottom: "m" },
    defaults: () => ({
      eyebrow: "New collection", title: "Furniture made to be lived with",
      text: "Solid wood, honest joinery and fabrics that age beautifully. Made in our workshop and delivered to your door.",
      ctaLabel: "Shop the collection", ctaLink: "collection:all", cta2Label: "Our story", cta2Link: "kind:about",
      image: "/media/home/hero-sofas.webp", imageAlt: "A living room with a deep sofa", image2: "/media/home/editorial-right.webp",
      overlay: 40, height: "tall", imageSide: "right",
    }),
    fields: [
      ...intro(), ...ctaFields(), ...ctaFields("2"),
      { kind: "image", key: "image", label: "Photo", showIf: not("minimal") },
      text("imageAlt", "Photo description", { help: "Read aloud to visitors who cannot see the photo", showIf: not("minimal") }),
      { kind: "image", key: "image2", label: "Second photo", showIf: only("collage") },
      { kind: "range", key: "overlay", label: "Shade over the photo", min: 0, max: 80, step: 5, unit: "%", showIf: only("cover", "centered") },
      select("height", "Height", heightOptions, { showIf: not("minimal") }),
      select("imageSide", "Photo side", [["right", "Right"], ["left", "Left"]], { showIf: only("split", "collage") }),
    ],
  },
  {
    type: "slideshow", name: "Slideshow", category: "intro", keywords: ["carousel", "slider", "slides", "banner"],
    description: "Several banners that slide one after another.",
    variants: [v("full", "Full-width slides", "Edge-to-edge photos"), v("framed", "Slides in a frame", "Slides with space around them")],
    style: (variant) => variant === "full" ? { surface: "dark", paddingTop: "none", paddingBottom: "none", width: "full" } : { paddingTop: "m", paddingBottom: "m" },
    defaults: () => ({
      slides: [
        { image: "/media/home/hero-sofas.webp", eyebrow: "Living room", title: "Sofas to sink into", text: "Deep seats in linen, boucle and velvet.", ctaLabel: "Shop sofas", ctaLink: "collection:sofas" },
        { image: "/media/home/hero-tables.webp", eyebrow: "Dining", title: "Tables for long dinners", text: "Solid wood tops, made to be used every day.", ctaLabel: "Shop tables", ctaLink: "collection:tables" },
        { image: "/media/home/hero-beds.webp", eyebrow: "Bedroom", title: "Rest, beautifully", text: "Beds and bedside pieces in warm timber.", ctaLabel: "Shop beds", ctaLink: "collection:beds" },
      ],
      autoplay: true, interval: 6, height: "tall", overlay: 35,
    }),
    fields: [
      { kind: "items", key: "slides", label: "Slides", itemName: "Slide", titleKey: "title", min: 1, max: 8,
        makeItem: () => ({ image: "/media/home/hero-chairs.webp", eyebrow: "", title: "A new slide", text: "", ctaLabel: "Shop now", ctaLink: "collection:all" }),
        fields: [{ kind: "image", key: "image", label: "Photo" }, text("eyebrow", "Small line above"), text("title", "Heading"), text("text", "Text", { multiline: true }), ...ctaFields()] },
      { kind: "toggle", key: "autoplay", label: "Move on by itself" },
      { kind: "range", key: "interval", label: "Seconds per slide", min: 3, max: 12, unit: "s", showIf: (props) => props.autoplay === true },
      select("height", "Height", heightOptions.slice(1)),
      { kind: "range", key: "overlay", label: "Shade over the photos", min: 0, max: 80, step: 5, unit: "%" },
    ],
  },
  {
    type: "product-grid", name: "Products", category: "products", keywords: ["products", "shop", "grid", "carousel", "bestsellers", "new"],
    description: "Products from a collection, as a grid or a carousel.",
    variants: [
      v("grid", "Product grid", "Rows of product cards"),
      v("rail", "Product carousel", "One row that scrolls sideways"),
      v("feature", "Grid with a photo", "A large photo beside four products"),
    ],
    defaults: (_ctx, variant) => ({
      eyebrow: "", title: variant === "rail" ? "New arrivals" : "Bestsellers", text: "The pieces our customers come back for.",
      source: variant === "rail" ? "new" : "bestsellers", count: variant === "feature" ? 4 : variant === "rail" ? 10 : 8, columns: 4, sort: "featured",
      showPrice: true, showRating: true, showAddToCart: false, showBadges: true, showSecondImage: true, cardStyle: "plain", imageRatio: "portrait",
      ctaLabel: "View all", ctaLink: "collection:all",
      featureImage: "/media/nimbus-collection/hero.webp", featureTitle: "The Nimbus collection", featureLink: "collection:sofas",
    }),
    fields: [
      ...intro(),
      { kind: "source", key: "source", label: "Show products from" },
      { kind: "range", key: "count", label: "How many", min: 1, max: 16 },
      { kind: "range", key: "columns", label: "Per row on a computer", min: 2, max: 5, showIf: only("grid") },
      select("sort", "Order", sorts),
      { kind: "toggle", key: "showPrice", label: "Show prices" },
      { kind: "toggle", key: "showRating", label: "Show star ratings" },
      { kind: "toggle", key: "showBadges", label: "Show New / Sale badges" },
      { kind: "toggle", key: "showSecondImage", label: "Show a second photo on hover" },
      { kind: "toggle", key: "showAddToCart", label: "Show an Add to cart button" },
      select("cardStyle", "Card style", cardStyles),
      select("imageRatio", "Photo shape", ratios),
      ...ctaFields(),
      { kind: "image", key: "featureImage", label: "Large photo", showIf: only("feature") },
      text("featureTitle", "Words on the photo", { showIf: only("feature") }),
      { kind: "link", key: "featureLink", label: "Photo goes to", showIf: only("feature") },
    ],
  },
  {
    type: "featured-product", name: "Featured product", category: "products", keywords: ["product", "spotlight", "hero product", "feature"],
    description: "One product in the spotlight, with its photos and price.",
    variants: [v("spotlight", "Product spotlight", "Photos beside the product's story"), v("banner", "Product over a photo", "A room photo with the product's card")],
    style: (variant) => variant === "spotlight" ? { surface: "soft" } : { width: "full", paddingTop: "none", paddingBottom: "none" },
    defaults: (ctx) => ({
      productId: ctx.catalog.products.find((p) => p.category === "sofas")?.id ?? ctx.catalog.products[0]?.id ?? "",
      eyebrow: "Featured piece", title: "", text: "", ctaLabel: "View the piece", showPrice: true, showRating: true, image: "/media/terra-collection/room-lobby.webp",
    }),
    fields: [
      { kind: "product", key: "productId", label: "Product" },
      text("eyebrow", "Small line above"),
      text("title", "Heading", { help: "Empty: the product's name" }),
      text("text", "Text", { multiline: true, help: "Empty: the product's description" }),
      text("ctaLabel", "Button words"),
      { kind: "toggle", key: "showPrice", label: "Show the price" },
      { kind: "toggle", key: "showRating", label: "Show the rating" },
      { kind: "image", key: "image", label: "Room photo", showIf: only("banner") },
    ],
  },
  {
    type: "collection-tiles", name: "Categories", category: "products", keywords: ["categories", "collections", "rooms", "tiles", "shop by"],
    description: "Pictures that lead to your collections.",
    variants: [v("tiles", "Category tiles", "A photo and name for each"), v("circles", "Round icons", "Small round photos in a row"), v("bento", "Mixed sizes", "One large tile and smaller ones")],
    defaults: (ctx) => ({
      eyebrow: "", title: "Shop by category", text: "",
      items: [
        ...ctx.catalog.collections.map((c) => ({ label: c.title, image: c.image, link: `collection:${c.id}` })),
        { label: "Centre tables", image: "/media/home/category-center-tables.webp", link: "collection:tables" },
        { label: "Dining chairs", image: "/media/home/category-dining-chair.webp", link: "collection:chairs" },
      ].slice(0, 6),
      columns: 3,
    }),
    fields: [
      ...intro(),
      { kind: "items", key: "items", label: "Tiles", itemName: "Tile", titleKey: "label", min: 1, max: 12,
        makeItem: () => ({ label: "New category", image: "/media/home/category-sofas.webp", link: "collection:all" }),
        fields: [text("label", "Name"), { kind: "image", key: "image", label: "Photo" }, { kind: "link", key: "link", label: "Goes to" }] },
      { kind: "range", key: "columns", label: "Per row on a computer", min: 2, max: 6, showIf: only("tiles") },
    ],
  },
  {
    type: "promo", name: "Offer", category: "promotions", keywords: ["sale", "offer", "discount", "promotion", "countdown", "banner", "coupon"],
    description: "Sales and offers: a banner, two offers, a countdown or a slim strip.",
    variants: [
      v("banner", "Offer banner", "A wide photo with the offer"),
      v("split", "Two offers", "Two offer cards side by side"),
      v("countdown", "Sale countdown", "A timer to the end of the sale"),
      v("strip", "Slim strip", "One line with a code and a button"),
    ],
    style: (variant) => variant === "strip" ? { surface: "brand", paddingTop: "s", paddingBottom: "s" } : variant === "countdown" ? { surface: "dark" } : {},
    defaults: () => ({
      eyebrow: "Limited time", title: "Up to 30% off sofas", text: "Our winter sale on sofas and armchairs, while stocks last.",
      ctaLabel: "Shop the sale", ctaLink: "collection:sale", image: "/media/terra-collection/room-terrace.webp", overlay: 35,
      endsAt: days(10), code: "WINTER30",
      offers: [
        { image: "/media/home/category-dinings.webp", eyebrow: "Dining", title: "Free chairs with any table", ctaLabel: "Shop tables", ctaLink: "collection:tables" },
        { image: "/media/home/category-beds.webp", eyebrow: "Bedroom", title: "15% off beds this week", ctaLabel: "Shop beds", ctaLink: "collection:beds" },
      ],
    }),
    fields: [
      ...intro(), ...ctaFields(),
      { kind: "image", key: "image", label: "Photo", showIf: only("banner", "countdown") },
      { kind: "range", key: "overlay", label: "Shade over the photo", min: 0, max: 80, step: 5, unit: "%", showIf: only("banner") },
      { kind: "date", key: "endsAt", label: "Sale ends on", showIf: only("countdown") },
      text("code", "Discount code", { help: "Leave empty to show none", showIf: only("strip", "countdown") }),
      { kind: "items", key: "offers", label: "Offers", itemName: "Offer", titleKey: "title", min: 1, max: 4, showIf: only("split"),
        makeItem: () => ({ image: "/media/home/category-accent-chair.webp", eyebrow: "", title: "A new offer", ctaLabel: "Shop now", ctaLink: "collection:all" }),
        fields: [{ kind: "image", key: "image", label: "Photo" }, text("eyebrow", "Small line above"), text("title", "Heading"), ...ctaFields()] },
    ],
  },
  {
    type: "image-text", name: "Photo and text", category: "content", keywords: ["image", "text", "story", "about", "media"],
    description: "A photo with a heading, text and a button beside it.",
    variants: [v("image-left", "Photo on the left", "Photo first, words beside it"), v("image-right", "Photo on the right", "Words first, photo beside them"), v("overlap", "Card over a photo", "A card of words overlapping a large photo")],
    defaults: () => ({
      eyebrow: "Our workshop", title: "Made by hand, made to last",
      text: "Every piece is built by a small team of carpenters and upholsterers. We choose solid timber, join it the slow way and finish it by hand, so it lasts for decades.",
      points: [{ text: "Solid, responsibly sourced wood" }, { text: "Fabrics tested for daily life" }, { text: "Made to order in four to six weeks" }],
      ctaLabel: "Read our story", ctaLink: "kind:about", image: "/media/our-story/chapter-2.webp", imageAlt: "Hands at work on a frame",
    }),
    fields: [
      ...intro(),
      { kind: "items", key: "points", label: "Points", itemName: "Point", titleKey: "text", min: 0, max: 8, makeItem: () => ({ text: "Another point" }), fields: [text("text", "Point")] },
      ...ctaFields(), { kind: "image", key: "image", label: "Photo" }, text("imageAlt", "Photo description"),
    ],
  },
  {
    type: "features", name: "Features", category: "content", keywords: ["features", "benefits", "usp", "icons", "promises", "numbers", "stats", "trust"],
    description: "Your promises or numbers: delivery, warranty, years of craft.",
    variants: [v("icons", "Icons in a row", "Small icons with a line each"), v("cards", "Feature cards", "Icons with a heading and text on cards"), v("numbers", "Big numbers", "Figures that tell your story")],
    style: (variant) => variant === "icons" ? { surface: "soft", paddingTop: "m", paddingBottom: "m" } : {},
    defaults: (_ctx, variant) => ({
      eyebrow: "", title: variant === "icons" ? "" : variant === "numbers" ? "A workshop with a history" : "Why shop with us", text: "",
      items: variant === "numbers"
        ? [{ icon: "award", title: "25+", text: "Years of craft" }, { icon: "house", title: "40,000", text: "Homes furnished" }, { icon: "map-pin", title: "60+", text: "Cities we deliver to" }, { icon: "star", title: "4.8", text: "Average review" }]
        : [
          { icon: "truck", title: "Free delivery", text: "To your door across 60+ cities" },
          { icon: "shield-check", title: "3-year warranty", text: "On frames, joints and mechanisms" },
          { icon: "hammer", title: "Handcrafted", text: "Made to order in our workshop" },
          { icon: "rotate-ccw", title: "Easy returns", text: "Within 14 days of delivery" },
        ],
      columns: 4,
    }),
    fields: [
      ...intro(),
      { kind: "items", key: "items", label: "Items", itemName: "Item", titleKey: "title", min: 1, max: 8,
        makeItem: () => ({ icon: "sparkles", title: "Another promise", text: "A line about it" }),
        fields: [{ kind: "icon", key: "icon", label: "Icon" }, text("title", "Heading"), text("text", "Text", { multiline: true })] },
      { kind: "range", key: "columns", label: "Per row on a computer", min: 2, max: 6 },
    ],
  },
  {
    type: "steps", name: "Steps", category: "content", keywords: ["steps", "process", "how it works", "timeline", "history"],
    description: "How it works, step by step, or your story as a timeline.",
    variants: [v("numbered", "Numbered steps", "1, 2, 3 across the page"), v("timeline", "Timeline", "Moments in a vertical line")],
    defaults: (_ctx, variant) => ({
      eyebrow: variant === "timeline" ? "Our story" : "How it works", title: variant === "timeline" ? "From one workshop to thousands of homes" : "Your piece, made for you", text: "",
      items: variant === "timeline"
        ? [{ title: "1998", text: "Our first workshop opens with three carpenters." }, { title: "2008", text: "Upholstery joins the workshop; our first sofa." }, { title: "2016", text: "Our first showroom opens its doors." }, { title: "Today", text: "A team of 120 makers, delivering across India." }]
        : [{ title: "Choose your piece", text: "Browse online or visit a showroom." }, { title: "Pick fabric and finish", text: "Free swatches sent to your home." }, { title: "We make it", text: "Built by hand in four to six weeks." }, { title: "Delivered and placed", text: "Our team sets it up in your room." }],
    }),
    fields: [
      ...intro(),
      { kind: "items", key: "items", label: "Steps", itemName: "Step", titleKey: "title", min: 1, max: 8, makeItem: () => ({ title: "Another step", text: "" }), fields: [text("title", "Heading"), text("text", "Text", { multiline: true })] },
    ],
  },
  {
    type: "rich-text", name: "Text", category: "content", keywords: ["text", "paragraph", "quote", "title", "story"],
    description: "A heading and a few lines of text, or a big quote.",
    variants: [v("centered", "Centred text", "A heading and text in the middle"), v("split", "Heading beside text", "Two columns"), v("quote", "Big quote", "A large quotation")],
    style: (variant) => variant === "centered" ? { align: "center", width: "narrow" } : variant === "quote" ? { surface: "soft", align: "center", width: "narrow" } : {},
    defaults: (ctx, variant) => ({
      eyebrow: variant === "quote" ? "" : "About us",
      title: variant === "quote" ? "We make furniture we would want in our own homes: honest, comfortable and built to be handed down." : `Welcome to ${ctx.storeName || "our store"}`,
      text: variant === "quote" ? "" : "We design and make furniture for real homes, with real families and real life in them. Every piece is made to order, so it fits your room and your way of living.",
      author: "The founders", ctaLabel: "", ctaLink: "",
    }),
    fields: [...intro([text("author", "Said by", { showIf: only("quote") })]), ...ctaFields()],
  },
  {
    type: "gallery", name: "Gallery", category: "images", keywords: ["gallery", "images", "photos", "instagram", "lookbook", "mosaic"],
    description: "A grid of photos, a mosaic, or your Instagram feed.",
    variants: [v("grid", "Photo grid", "Even rows of photos"), v("mosaic", "Mosaic", "Photos of different sizes"), v("instagram", "Instagram feed", "Square photos with your handle")],
    style: (variant) => variant === "instagram" ? { width: "full" } : {},
    defaults: (_ctx, variant) => ({
      eyebrow: "", title: variant === "instagram" ? "In your homes" : "Rooms we love", text: variant === "instagram" ? "Tag us to be featured." : "",
      images: (variant === "instagram"
        ? ["Db0xASVvZ0q", "Db5rgVGtmMw", "Dbk8qw9NZce", "Dbs8F-kPMTI", "Dc3owhDvg-V", "DcJDoY-vhPN"].map((id) => `/media/instagram/${id}.jpg`)
        : ["/media/terra-collection/room-bedroom.webp", "/media/terra-collection/room-lobby.webp", "/media/terra-collection/room-terrace.webp", "/media/nimbus-collection/origin.webp", "/media/home/editorial-left.webp", "/media/home/editorial-right.webp"]
      ).map((image) => ({ image, alt: "", link: "" })),
      columns: variant === "instagram" ? 6 : 3, handle: "@yourstore", ctaLabel: variant === "instagram" ? "Follow us" : "", ctaLink: variant === "instagram" ? "https://instagram.com/" : "",
    }),
    fields: [
      ...intro(),
      { kind: "items", key: "images", label: "Photos", itemName: "Photo", titleKey: "alt", min: 1, max: 24, makeItem: () => ({ image: "/media/home/editorial-left.webp", alt: "", link: "" }),
        fields: [{ kind: "image", key: "image", label: "Photo" }, text("alt", "Description"), { kind: "link", key: "link", label: "Goes to (optional)" }] },
      { kind: "range", key: "columns", label: "Per row on a computer", min: 2, max: 6, showIf: not("mosaic") },
      text("handle", "Instagram handle", { showIf: only("instagram") }),
      ...ctaFields(),
    ],
  },
  {
    type: "video", name: "Video", category: "images", keywords: ["video", "film", "movie", "media"],
    description: "A film that plays quietly in the page.",
    variants: [v("full", "Full-width film", "Edge to edge, words on top"), v("framed", "Film with words", "The film beside a heading")],
    style: (variant) => variant === "full" ? { width: "full", paddingTop: "none", paddingBottom: "none", surface: "dark" } : {},
    defaults: () => ({
      src: "/media/nimbus-collection/opening.mp4", poster: "/media/nimbus-collection/hero.webp", title: "Inside the Nimbus collection",
      text: "Soft shapes, quiet colours and fabrics you want to touch.", ctaLabel: "Explore the collection", ctaLink: "collection:sofas", autoplay: true,
    }),
    fields: [
      { kind: "video", key: "src", label: "Film" }, { kind: "image", key: "poster", label: "Picture before it plays" },
      text("title", "Heading"), text("text", "Text", { multiline: true }), ...ctaFields(),
      { kind: "toggle", key: "autoplay", label: "Play by itself, without sound" },
    ],
  },
  {
    type: "testimonials", name: "Reviews", category: "social", keywords: ["reviews", "testimonials", "quotes", "customers", "trust"],
    description: "What your customers say.",
    variants: [v("cards", "Review cards", "Reviews side by side"), v("spotlight", "One big review", "One review at a time, large"), v("wall", "Review wall", "Many reviews in columns")],
    style: (variant) => variant === "spotlight" ? { surface: "soft", align: "center" } : {},
    defaults: () => ({
      eyebrow: "Reviews", title: "Loved in thousands of homes", text: "", showRating: true,
      items: [
        { quote: "The sofa is even better in person. Deep, comfortable and the fabric is beautiful.", name: "Ananya R.", place: "Mumbai", rating: 5, image: "/media/instagram/Db0xASVvZ0q.jpg" },
        { quote: "Our dining table is the heart of the house now. Solid, simple and perfectly finished.", name: "Karan M.", place: "Bengaluru", rating: 5, image: "/media/instagram/Db5rgVGtmMw.jpg" },
        { quote: "Delivery was on time and the team set everything up. Lovely people to deal with.", name: "Priya S.", place: "Delhi", rating: 5, image: "/media/instagram/Dbk8qw9NZce.jpg" },
        { quote: "Ordered two chairs in a custom fabric. They look like they were made for our room.", name: "Rahul D.", place: "Pune", rating: 4, image: "/media/instagram/Dbs8F-kPMTI.jpg" },
      ],
    }),
    fields: [
      ...intro(),
      { kind: "toggle", key: "showRating", label: "Show stars" },
      { kind: "items", key: "items", label: "Reviews", itemName: "Review", titleKey: "name", min: 1, max: 12,
        makeItem: () => ({ quote: "A few words from a happy customer.", name: "Customer name", place: "City", rating: 5, image: "" }),
        fields: [text("quote", "Review", { multiline: true }), text("name", "Name"), text("place", "City"), { kind: "range", key: "rating", label: "Stars", min: 1, max: 5 }, { kind: "image", key: "image", label: "Photo (optional)" }] },
    ],
  },
  {
    type: "newsletter", name: "Email sign-up", category: "contact", keywords: ["newsletter", "email", "subscribe", "sign up", "mailing list"],
    description: "Collect email addresses for news and offers.",
    variants: [v("banner", "Sign-up band", "A coloured band across the page"), v("split", "Sign-up with a photo", "A photo beside the form"), v("minimal", "Simple sign-up", "Just the heading and the form")],
    style: (variant) => variant === "banner" ? { surface: "brand", align: "center" } : variant === "minimal" ? { align: "center", width: "narrow" } : { surface: "soft" },
    defaults: () => ({
      eyebrow: "", title: "First looks, before anyone else", text: "New pieces, workshop stories and members-only offers, once or twice a month.",
      placeholder: "Your email address", buttonLabel: "Sign up", note: "Unsubscribe any time. We never share your address.", image: "/media/home/editorial-left.webp",
    }),
    fields: [...intro(), text("placeholder", "Words in the empty box"), text("buttonLabel", "Button words"), text("note", "Small print"), { kind: "image", key: "image", label: "Photo", showIf: only("split") }],
  },
  {
    type: "contact", name: "Contact", category: "contact", keywords: ["contact", "form", "phone", "email", "address", "message"],
    description: "Your phone, email and address, with a message form.",
    variants: [v("details", "Form and details", "A message form beside your details"), v("cards", "Contact cards", "Each way to reach you on its own card")],
    defaults: () => ({
      eyebrow: "Contact", title: "We'd love to hear from you", text: "Questions about a piece, a delivery or a custom order? Write to us, or call during opening hours.",
      phone: "+91 00000 00000", email: "hello@yourstore.com", address: "Your showroom address, City", hours: "Mon to Sat, 10am to 7pm", showForm: true,
    }),
    fields: [...intro(), text("phone", "Phone"), text("email", "Email"), text("address", "Address", { multiline: true }), text("hours", "Opening hours"), { kind: "toggle", key: "showForm", label: "Show a message form", showIf: only("details") }],
  },
  {
    type: "stores", name: "Stores", category: "contact", keywords: ["stores", "showrooms", "locations", "visit", "address", "map"],
    description: "Your showrooms with photos, addresses and hours.",
    variants: [v("cards", "Store cards", "A photo card for each store"), v("list", "Store list", "A simple list of addresses")],
    defaults: () => ({
      eyebrow: "Visit us", title: "Come and sit on everything", text: "See, touch and try our pieces in person.",
      items: ["Mumbai", "Delhi", "Bengaluru"].map((city) => ({ city, address: `Showroom address, ${city}`, hours: "Every day, 11am to 8pm", phone: "+91 00000 00000", image: `/media/cities/${city.toLowerCase()}.webp` })),
    }),
    fields: [
      ...intro(),
      { kind: "items", key: "items", label: "Stores", itemName: "Store", titleKey: "city", min: 1, max: 12,
        makeItem: () => ({ city: "New city", address: "Showroom address", hours: "Every day, 11am to 8pm", phone: "", image: "/media/cities/jaipur.webp" }),
        fields: [text("city", "City"), text("address", "Address", { multiline: true }), text("hours", "Hours"), text("phone", "Phone"), { kind: "image", key: "image", label: "Photo" }] },
    ],
  },
  {
    type: "faq", name: "Questions", category: "faq", keywords: ["faq", "questions", "answers", "help", "accordion"],
    description: "Common questions, opened with a click.",
    variants: [v("accordion", "Questions you can open", "One list; a click shows the answer"), v("columns", "Two columns", "Heading on one side, questions on the other")],
    defaults: () => ({
      eyebrow: "Help", title: "Questions, answered", text: "",
      items: [
        { question: "How long does delivery take?", answer: "Pieces in stock arrive in 7 to 10 days. Made-to-order pieces take four to six weeks; we confirm the date when you order." },
        { question: "Is delivery free?", answer: "Yes, across the cities we deliver to. Our team carries the piece in and sets it up." },
        { question: "Can I choose my own fabric?", answer: "Most sofas and chairs come in 40+ fabrics. We send up to five free swatches." },
        { question: "What does the warranty cover?", answer: "Three years on frames, joints and mechanisms against manufacturing faults." },
        { question: "Can I return a piece?", answer: "Pieces in stock can be returned within 14 days of delivery. Made-to-order pieces cannot be returned unless faulty." },
      ],
      ctaLabel: "Still have a question? Contact us", ctaLink: "kind:contact",
    }),
    fields: [
      ...intro(),
      { kind: "items", key: "items", label: "Questions", itemName: "Question", titleKey: "question", min: 1, max: 30,
        makeItem: () => ({ question: "A new question?", answer: "The answer." }), fields: [text("question", "Question"), text("answer", "Answer", { multiline: true })] },
      ...ctaFields(),
    ],
  },
  {
    type: "cta", name: "Call to action", category: "contact", keywords: ["cta", "call to action", "button", "banner", "consultation"],
    description: "A short message with one or two buttons.",
    variants: [v("band", "Coloured band", "Across the full width"), v("boxed", "Boxed", "A rounded box in the page"), v("photo", "Over a photo", "Words over a photo")],
    style: (variant) => variant === "band" ? { surface: "dark", align: "center" } : variant === "photo" ? { surface: "dark", width: "full", paddingTop: "none", paddingBottom: "none" } : {},
    defaults: () => ({
      eyebrow: "", title: "Not sure what fits your room?", text: "Book a free video call with one of our designers. Bring your measurements; we'll bring ideas.",
      ctaLabel: "Book a free call", ctaLink: "kind:contact", cta2Label: "Visit a showroom", cta2Link: "kind:stores", image: "/media/terra-collection/room-lobby.webp", overlay: 45,
    }),
    fields: [...intro(), ...ctaFields(), ...ctaFields("2"), { kind: "image", key: "image", label: "Photo", showIf: only("photo") }, { kind: "range", key: "overlay", label: "Shade over the photo", min: 0, max: 80, step: 5, unit: "%", showIf: only("photo") }],
  },
  {
    type: "divider", name: "Space or line", category: "layout", keywords: ["divider", "spacer", "space", "line", "separator"],
    description: "Breathing room or a thin line between sections.",
    variants: [v("space", "Empty space", "Space between sections"), v("line", "Thin line", "A fine line across")],
    style: () => ({ paddingTop: "none", paddingBottom: "none" }),
    defaults: () => ({ size: "m" }),
    fields: [select("size", "Size", [["s", "Small"], ["m", "Medium"], ["l", "Large"]])],
  },
  {
    type: "shop-catalog", name: "Shop page", category: "store", keywords: ["shop", "catalog", "listing", "filters", "products"], onlyOn: ["shop"],
    description: "All products with filters and sorting: the shop's own page.",
    variants: [v("sidebar", "Filters on the side", "Filters in a column beside the products"), v("top", "Filters on top", "Filters in a row above the products")],
    style: () => ({ paddingTop: "m" }),
    defaults: () => ({
      title: "Shop all", text: "Furniture made to order in our workshop, delivered free.", columns: 3, perPage: 12,
      showSort: true, showFilters: true, showCount: true, showPrice: true, showRating: true, showAddToCart: false, showBadges: true, showSecondImage: true, cardStyle: "plain", imageRatio: "portrait",
    }),
    fields: [
      text("title", "Heading"), text("text", "Text", { multiline: true }),
      { kind: "range", key: "columns", label: "Per row on a computer", min: 2, max: 5 },
      { kind: "range", key: "perPage", label: "Products per page", min: 6, max: 48, step: 3 },
      { kind: "toggle", key: "showFilters", label: "Show filters" }, { kind: "toggle", key: "showSort", label: "Show sorting" }, { kind: "toggle", key: "showCount", label: "Show the number of products" },
      { kind: "toggle", key: "showPrice", label: "Show prices" }, { kind: "toggle", key: "showRating", label: "Show star ratings" }, { kind: "toggle", key: "showBadges", label: "Show New / Sale badges" },
      { kind: "toggle", key: "showSecondImage", label: "Show a second photo on hover" }, { kind: "toggle", key: "showAddToCart", label: "Show an Add to cart button" },
      select("cardStyle", "Card style", cardStyles), select("imageRatio", "Photo shape", ratios),
    ],
  },
  {
    type: "product-detail", name: "Product page", category: "store", keywords: ["product", "detail", "pdp", "buy", "gallery"], onlyOn: ["product"],
    description: "The page every product opens on: photos, price, options and Add to cart.",
    variants: [v("gallery", "Photos beside details", "Photos on the left, details on the right"), v("stacked", "Large photos first", "Big photos above the details")],
    style: () => ({ paddingTop: "m" }),
    defaults: (ctx) => ({
      previewProduct: ctx.catalog.products[0]?.id ?? "", showBreadcrumbs: true, showRating: true, showQuantity: true, showWishlist: true, showDetails: true,
      promises: [{ icon: "truck", text: "Free delivery and setup" }, { icon: "shield-check", text: "3-year warranty" }, { icon: "rotate-ccw", text: "14-day returns on stock pieces" }],
    }),
    fields: [
      { kind: "product", key: "previewProduct", label: "Preview with", help: "Only for this preview: every product uses this page" },
      { kind: "toggle", key: "showBreadcrumbs", label: "Show the path (Home / Shop / …)" }, { kind: "toggle", key: "showRating", label: "Show the rating" },
      { kind: "toggle", key: "showQuantity", label: "Show quantity" }, { kind: "toggle", key: "showWishlist", label: "Show a wishlist heart" }, { kind: "toggle", key: "showDetails", label: "Show details, materials and care" },
      { kind: "items", key: "promises", label: "Promises under the button", itemName: "Promise", titleKey: "text", min: 0, max: 5, makeItem: () => ({ icon: "sparkles", text: "Another promise" }),
        fields: [{ kind: "icon", key: "icon", label: "Icon" }, text("text", "Words")] },
    ],
  },
];

const byType = new Map(blockDefinitions.map((definition) => [definition.type, definition]));
export const blockDefinition = (type: string) => byType.get(type);
export const variantOf = (type: string, variant: string) => blockDefinition(type)?.variants.find((x) => x.id === variant);

export function blockDefaults(type: string, variant: string, ctx: BlockContext): BlockProps {
  const definition = blockDefinition(type);
  return definition ? structuredClone(definition.defaults(ctx, variant)) : {};
}
export function blockStyleFor(type: string, variant: string): BlockStyle {
  return { ...defaultBlockStyle, ...(blockDefinition(type)?.style?.(variant) ?? {}) };
}

/** A new section of this kind and layout, with its starting words, pictures and look. */
export function createBlock(type: string, variant: string, ctx: BlockContext, id = newId("b")): Block {
  const definition = blockDefinition(type);
  if (!definition) throw new Error(`Unknown section type ${type}`);
  const layout = definition.variants.some((x) => x.id === variant) ? variant : definition.variants[0]!.id;
  return { id, type, variant: layout, label: "", props: blockDefaults(type, layout, ctx), style: blockStyleFor(type, layout) };
}

/** Switches a section's layout, keeping its words and pictures and taking the new layout's look. */
export function switchVariant(block: Block, variant: string): Block {
  const before = blockStyleFor(block.type, block.variant);
  const after = blockStyleFor(block.type, variant);
  // Settings the owner changed stay; settings still at the old layout's look take the new layout's.
  const style = Object.fromEntries(Object.entries(block.style).map(([key, value]) => [key, value === before[key as keyof BlockStyle] ? after[key as keyof BlockStyle] : value])) as BlockStyle;
  return { ...block, variant, style };
}

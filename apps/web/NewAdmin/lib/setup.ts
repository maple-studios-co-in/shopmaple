/**
 * Onboarding answers into a first, complete store. Odoo asks for a website type, a theme and a palette; here the type
 * (an online store) and the theme (Maple) are fixed, so the owner gives a name, picks colours and ticks pages.
 */
import { createBlock, type BlockContext } from "./blocks";
import { sampleCatalog } from "./catalog";
import { newId, type Block, type MenuItem, type Page, type PageKind, type SiteDoc } from "./model";
import type { PaletteColors } from "./palettes";

export type SetupFeatures = { announcement: boolean; newsletter: boolean; whatsapp: boolean };
export type SetupAnswers = { storeName: string; tagline: string; logo?: string; paletteId: string; paletteColors: PaletteColors; pages: string[]; features: SetupFeatures };

/** Pages the owner can tick during setup, in menu order. Home, Shop and the product page always exist. */
export const pageChoices: { id: Exclude<PageKind, "home" | "shop" | "product" | "custom">; label: string; description: string; suggested: boolean; inMenu: boolean }[] = [
  { id: "about", label: "About us", description: "Your story, your workshop and your values", suggested: true, inMenu: true },
  { id: "lookbook", label: "Lookbook", description: "Rooms styled with your products", suggested: false, inMenu: true },
  { id: "stores", label: "Stores", description: "Showroom addresses and opening hours", suggested: false, inMenu: true },
  { id: "faq", label: "FAQ", description: "Answers to the questions customers ask most", suggested: true, inMenu: true },
  { id: "shipping", label: "Shipping & returns", description: "Delivery times, charges and how returns work", suggested: false, inMenu: false },
  { id: "contact", label: "Contact", description: "Phone, email, address and a message form", suggested: true, inMenu: true },
];

export const featureChoices: { id: keyof SetupFeatures; label: string; description: string; suggested: boolean }[] = [
  { id: "announcement", label: "Announcement bar", description: "A slim line above the menu for offers and news", suggested: true },
  { id: "newsletter", label: "Email sign-up", description: "Collect emails for news and offers", suggested: true },
  { id: "whatsapp", label: "WhatsApp chat button", description: "A button that opens a chat with you", suggested: false },
];

const slugFor: Record<PageKind, string> = { home: "", shop: "shop", product: "product", about: "about-us", contact: "contact", faq: "faq", shipping: "shipping-returns", stores: "stores", lookbook: "lookbook", custom: "page" };
const titleFor: Record<PageKind, string> = { home: "Home", shop: "Shop", product: "Product page", about: "About us", contact: "Contact", faq: "FAQ", shipping: "Shipping & returns", stores: "Stores", lookbook: "Lookbook", custom: "New page" };

type Make = (type: string, variant: string, patch?: Record<string, unknown>, style?: Partial<Block["style"]>) => Block;
const maker = (ctx: BlockContext): Make => (type, variant, patch = {}, style = {}) => {
  const block = createBlock(type, variant, ctx);
  return { ...block, props: { ...block.props, ...patch }, style: { ...block.style, ...style } };
};

/** The sections each kind of page starts with. */
export function templateBlocks(kind: PageKind, ctx: BlockContext, features: Pick<SetupFeatures, "newsletter"> = { newsletter: true }): Block[] {
  const make = maker(ctx);
  switch (kind) {
    case "home":
      return [
        make("hero", "cover", { eyebrow: "New season", title: ctx.storeName ? `${ctx.storeName}: furniture made to be lived with` : "Furniture made to be lived with" }),
        make("features", "icons"),
        make("collection-tiles", "tiles"),
        make("product-grid", "rail", { title: "New arrivals", text: "Fresh from the workshop." }),
        make("promo", "banner"),
        make("product-grid", "grid", { title: "Bestsellers", count: 8 }),
        make("image-text", "image-left"),
        make("testimonials", "cards"),
        make("gallery", "instagram"),
        ...(features.newsletter ? [make("newsletter", "banner")] : []),
      ];
    case "shop": return [make("shop-catalog", "sidebar")];
    case "product": return [make("product-detail", "gallery"), make("product-grid", "rail", { title: "You may also like", text: "", source: "all", count: 8 })];
    case "about":
      return [
        make("hero", "minimal", { eyebrow: "About us", title: "Made by hand, for homes like yours", text: "The story of our workshop, our makers and the way we work.", ctaLabel: "", cta2Label: "" }),
        make("image-text", "image-right", { eyebrow: "Where we began", title: "It started with one workbench", ctaLabel: "", image: "/media/our-story/chapter-1.webp" }),
        make("features", "numbers"),
        make("steps", "timeline"),
        make("rich-text", "quote"),
        make("cta", "band", { title: "Come and see us", text: "Visit a showroom, or talk to our designers from home.", ctaLabel: "Contact us", ctaLink: "kind:contact", cta2Label: "" }),
      ];
    case "lookbook":
      return [
        make("hero", "centered", { eyebrow: "Lookbook", title: "Rooms to live in", text: "Ideas from our own rooms and our customers' homes.", ctaLabel: "Shop the look", ctaLink: "collection:all", cta2Label: "", image: "/media/terra-collection/room-lobby.webp" }),
        make("gallery", "mosaic", { title: "" }),
        make("product-grid", "grid", { title: "Shop the pieces", source: "all", count: 4 }),
      ];
    case "stores": return [make("stores", "cards"), make("cta", "boxed", { title: "Can't make it in?", text: "Talk to our designers on a free video call.", cta2Label: "", cta2Link: "" })];
    case "faq": return [make("faq", "accordion", { title: "Frequently asked questions" }, { width: "narrow" }), make("cta", "boxed", { title: "Still wondering?", text: "Our team answers within a day.", ctaLabel: "Contact us", cta2Label: "", cta2Link: "" })];
    case "shipping":
      return [
        make("rich-text", "split", { eyebrow: "Delivery", title: "Shipping", text: "Delivery is free to every city we serve. Pieces in stock arrive in 7 to 10 days; made-to-order pieces in four to six weeks. Our team carries each piece in and sets it up." }),
        make("rich-text", "split", { eyebrow: "Returns", title: "Returns", text: "Pieces in stock can be returned within 14 days of delivery, in their original condition. Made-to-order pieces cannot be returned unless faulty. Write to us and we'll arrange a pickup." }, { surface: "soft" }),
        make("faq", "columns", { title: "Delivery questions" }),
      ];
    case "contact": return [make("contact", "details"), make("faq", "columns", { title: "Before you write" })];
    case "custom": return [make("rich-text", "centered", { eyebrow: "", title: "A new page", text: "Add sections from the panel on the right." })];
  }
}

export function createPage(kind: PageKind, ctx: BlockContext, features?: Pick<SetupFeatures, "newsletter">, overrides: Partial<Page> = {}): Page {
  const title = overrides.title ?? titleFor[kind];
  return {
    id: newId("p"), title, slug: slugFor[kind], kind, showInMenu: kind !== "home" && kind !== "product" && (pageChoices.find((c) => c.id === kind)?.inMenu ?? kind === "shop"),
    hidden: false, seo: { title: kind === "home" ? ctx.storeName : `${title} | ${ctx.storeName}`, description: "" }, blocks: templateBlocks(kind, ctx, features), ...overrides,
  };
}

/** The menu: Shop (with its collections), then every page marked for the menu, in order. */
export function menuFor(pages: Page[], ctx: BlockContext): MenuItem[] {
  return pages.filter((page) => page.showInMenu && !page.hidden).map((page) => ({
    id: newId("m"), label: page.title, link: `page:${page.id}`,
    children: page.kind === "shop" ? ctx.catalog.collections.map((c) => ({ id: newId("m"), label: c.title, link: `collection:${c.id}`, children: [] })) : [],
  }));
}

export function createSiteFromSetup(answers: SetupAnswers): SiteDoc {
  const storeName = answers.storeName.trim() || "My store";
  const ctx: BlockContext = { storeName, catalog: sampleCatalog };
  const chosen = pageChoices.filter((choice) => answers.pages.includes(choice.id)).map((choice) => choice.id);
  const pages = (["home", "shop", "product", ...chosen] as PageKind[]).map((kind) => createPage(kind, ctx, answers.features));
  return {
    schema: 1,
    store: { name: storeName, tagline: answers.tagline.trim(), logo: answers.logo ?? "", logoHeight: 36, email: "hello@yourstore.com", phone: "+91 00000 00000", address: "Your showroom address, City" },
    theme: {
      palette: { id: answers.paletteId, colors: { ...answers.paletteColors } },
      fonts: { heading: "dm-sans", body: "red-hat-display" },
      buttons: { style: "solid", shape: "square" },
      corners: "soft", pageWidth: "full", spacing: "regular",
      header: {
        layout: "classic", sticky: true, surface: "base", showSearch: true, showAccount: true, showWishlist: true, showCart: true,
        announcement: { enabled: answers.features.announcement, text: "Free delivery and setup across 60+ cities", link: "kind:shipping", surface: "brand" },
      },
      footer: {
        layout: "columns", surface: "dark", about: answers.tagline.trim() || "Furniture made by hand in our own workshop, delivered to your door.",
        showNewsletter: answers.features.newsletter, social: { instagram: "https://instagram.com/", facebook: "", youtube: "", pinterest: "" },
        copyright: `© ${new Date().getFullYear()} ${storeName}`, showPayments: true,
      },
      whatsapp: { enabled: answers.features.whatsapp, number: "", message: "Hello! I have a question about a piece." },
    },
    pages,
    menu: menuFor(pages, ctx),
    homepageId: pages[0]!.id,
    savedBlocks: [],
  };
}

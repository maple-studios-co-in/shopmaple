/**
 * The site document the builder edits: the store's details, its theme (palette, fonts, buttons, header, footer), its
 * pages made of sections ("blocks"), and its menu. One JSON document, so it can be saved, versioned and later sent to
 * the API as it is. When the backend lands this schema moves to packages/contracts.
 */
import { z } from "zod";
import { blockDefinition, blockDefaults, blockStyleFor } from "./blocks";
import { sampleCatalog } from "./catalog";
import { SURFACE_KEYS, type PaletteColors, type SurfaceKey } from "./palettes";

export const SURFACES = SURFACE_KEYS;
export type Surface = SurfaceKey;
export const SPACINGS = ["none", "s", "m", "l", "xl"] as const;
export type Spacing = (typeof SPACINGS)[number];
export const WIDTHS = ["narrow", "regular", "full"] as const;
export type Width = (typeof WIDTHS)[number];
export const ANIMATIONS = ["none", "fade", "rise"] as const;
export type Animation = (typeof ANIMATIONS)[number];

export type BlockStyle = {
  surface: Surface; paddingTop: Spacing; paddingBottom: Spacing; width: Width; align: "start" | "center";
  hideOnMobile: boolean; hideOnDesktop: boolean; animation: Animation; anchor: string;
};
export const defaultBlockStyle: BlockStyle = {
  surface: "base", paddingTop: "l", paddingBottom: "l", width: "regular", align: "start", hideOnMobile: false, hideOnDesktop: false, animation: "none", anchor: "",
};

export type BlockProps = Record<string, unknown>;
export type Block = { id: string; type: string; variant: string; label: string; props: BlockProps; style: BlockStyle };

export const PAGE_KINDS = ["home", "shop", "product", "about", "contact", "faq", "shipping", "stores", "lookbook", "custom"] as const;
export type PageKind = (typeof PAGE_KINDS)[number];
export type Page = {
  id: string; title: string; slug: string; kind: PageKind; showInMenu: boolean; hidden: boolean;
  seo: { title: string; description: string }; blocks: Block[];
};
export type MenuItem = { id: string; label: string; link: string; children: MenuItem[] };

export type HeaderSettings = {
  layout: "classic" | "centered" | "minimal"; sticky: boolean; surface: Surface;
  showSearch: boolean; showAccount: boolean; showWishlist: boolean; showCart: boolean;
  announcement: { enabled: boolean; text: string; link: string; surface: Surface };
};
export type FooterSettings = {
  layout: "columns" | "simple"; surface: Surface; about: string; showNewsletter: boolean;
  social: { instagram: string; facebook: string; youtube: string; pinterest: string }; copyright: string; showPayments: boolean;
};
export type Theme = {
  palette: { id: string; colors: PaletteColors };
  fonts: { heading: string; body: string };
  buttons: { style: "solid" | "outline" | "soft"; shape: "square" | "rounded" | "pill" };
  corners: "sharp" | "soft" | "round";
  pageWidth: "full" | "boxed";
  spacing: "compact" | "regular" | "airy";
  header: HeaderSettings;
  footer: FooterSettings;
  whatsapp: { enabled: boolean; number: string; message: string };
};
export type StoreInfo = { name: string; tagline: string; logo: string; logoHeight: number; email: string; phone: string; address: string };
export type SavedBlock = { id: string; name: string; savedAt: string; block: Block };
export type SiteDoc = { schema: 1; store: StoreInfo; theme: Theme; pages: Page[]; menu: MenuItem[]; homepageId: string; savedBlocks: SavedBlock[] };

let counter = 0;
/** A short id, unique within a site. */
export function newId(prefix: string) {
  counter = (counter + 1) % 1_000_000;
  const random = globalThis.crypto?.randomUUID?.().slice(0, 8) ?? Math.random().toString(36).slice(2, 10);
  return `${prefix}-${random}${counter.toString(36)}`;
}

const hex = z.string().regex(/^#[0-9a-f]{6}$/i);
const surface = z.enum(SURFACE_KEYS);
const blockStyleSchema = z.object({
  surface, paddingTop: z.enum(SPACINGS), paddingBottom: z.enum(SPACINGS), width: z.enum(WIDTHS), align: z.enum(["start", "center"]),
  hideOnMobile: z.boolean(), hideOnDesktop: z.boolean(), animation: z.enum(ANIMATIONS), anchor: z.string().max(60),
});
const blockSchema = z.object({ id: z.string().min(1), type: z.string().min(1), variant: z.string().min(1), label: z.string().max(80), props: z.record(z.string(), z.unknown()), style: blockStyleSchema });
const pageSchema = z.object({
  id: z.string().min(1), title: z.string().min(1).max(80), slug: z.string().max(80).regex(/^[a-z0-9-]*$/), kind: z.enum(PAGE_KINDS),
  showInMenu: z.boolean(), hidden: z.boolean(), seo: z.object({ title: z.string().max(120), description: z.string().max(320) }), blocks: z.array(blockSchema).max(60),
});
type MenuShape = { id: string; label: string; link: string; children: MenuShape[] };
const menuSchema: z.ZodType<MenuShape> = z.lazy(() => z.object({ id: z.string(), label: z.string().max(60), link: z.string().max(300), children: z.array(menuSchema).max(20) }));
const themeSchema = z.object({
  palette: z.object({ id: z.string(), colors: z.object({ brand: hex, accent: hex, light: hex, base: hex, ink: hex }) }),
  fonts: z.object({ heading: z.string(), body: z.string() }),
  buttons: z.object({ style: z.enum(["solid", "outline", "soft"]), shape: z.enum(["square", "rounded", "pill"]) }),
  corners: z.enum(["sharp", "soft", "round"]), pageWidth: z.enum(["full", "boxed"]), spacing: z.enum(["compact", "regular", "airy"]),
  header: z.object({
    layout: z.enum(["classic", "centered", "minimal"]), sticky: z.boolean(), surface,
    showSearch: z.boolean(), showAccount: z.boolean(), showWishlist: z.boolean(), showCart: z.boolean(),
    announcement: z.object({ enabled: z.boolean(), text: z.string().max(160), link: z.string().max(300), surface }),
  }),
  footer: z.object({
    layout: z.enum(["columns", "simple"]), surface, about: z.string().max(400), showNewsletter: z.boolean(),
    social: z.object({ instagram: z.string(), facebook: z.string(), youtube: z.string(), pinterest: z.string() }), copyright: z.string().max(160), showPayments: z.boolean(),
  }),
  whatsapp: z.object({ enabled: z.boolean(), number: z.string().max(20), message: z.string().max(200) }),
});
export const siteDocSchema = z.object({
  schema: z.literal(1),
  store: z.object({ name: z.string().min(1).max(80), tagline: z.string().max(160), logo: z.string().max(400), logoHeight: z.number().min(16).max(120), email: z.string().max(120), phone: z.string().max(40), address: z.string().max(240) }),
  theme: themeSchema, pages: z.array(pageSchema).min(1).max(40), menu: z.array(menuSchema).max(20), homepageId: z.string(),
  savedBlocks: z.array(z.object({ id: z.string(), name: z.string().max(80), savedAt: z.string(), block: blockSchema })).max(40),
});

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);

/** A block read back from storage: known type and layout, every setting present with the right kind of value. */
export function normalizeBlock(raw: unknown): Block | null {
  if (!isRecord(raw) || typeof raw.type !== "string") return null;
  const definition = blockDefinition(raw.type);
  if (!definition) return null;
  const variant = definition.variants.some((v) => v.id === raw.variant) ? (raw.variant as string) : definition.variants[0]!.id;
  const defaults = blockDefaults(raw.type, variant, { storeName: "", catalog: sampleCatalog });
  const given = isRecord(raw.props) ? raw.props : {};
  const props: BlockProps = {};
  for (const [key, fallback] of Object.entries(defaults)) {
    const value = given[key];
    const sameKind = Array.isArray(fallback) ? Array.isArray(value) && value.every(isRecord) : typeof value === typeof fallback && value !== null;
    props[key] = sameKind ? value : fallback;
  }
  const style = { ...blockStyleFor(raw.type, variant) } as BlockStyle;
  const givenStyle = isRecord(raw.style) ? raw.style : {};
  const parsedStyle = blockStyleSchema.partial().safeParse(Object.fromEntries(Object.entries(givenStyle).filter(([key]) => key in style)));
  if (parsedStyle.success) Object.assign(style, parsedStyle.data);
  return { id: typeof raw.id === "string" && raw.id ? raw.id : newId("b"), type: raw.type, variant, label: typeof raw.label === "string" ? raw.label.slice(0, 80) : "", props, style };
}

/** A site read back from storage, repaired where possible (unknown sections dropped, missing settings filled), or null. */
export function normalizeSite(raw: unknown): SiteDoc | null {
  if (!isRecord(raw) || !Array.isArray(raw.pages) || !isRecord(raw.store) || !isRecord(raw.theme)) return null;
  const pages = raw.pages.filter(isRecord).map((page) => ({ ...page, blocks: Array.isArray(page.blocks) ? page.blocks.map(normalizeBlock).filter((b): b is Block => b !== null) : [] }));
  const candidate = { ...raw, pages, savedBlocks: Array.isArray(raw.savedBlocks) ? raw.savedBlocks.filter(isRecord).map((saved) => ({ ...saved, block: normalizeBlock(saved.block) })).filter((saved) => saved.block) : [] };
  const parsed = siteDocSchema.safeParse(candidate);
  if (!parsed.success) return null;
  const doc = parsed.data as SiteDoc;
  if (!doc.pages.some((page) => page.id === doc.homepageId)) doc.homepageId = doc.pages[0]!.id;
  return doc;
}

export const surfaceLabels: Record<Surface, string> = { base: "Page", soft: "Soft", accent: "Accent", brand: "Main colour", dark: "Dark" };
export const spacingLabels: Record<Spacing, string> = { none: "None", s: "Small", m: "Medium", l: "Large", xl: "Extra large" };

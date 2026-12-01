"use client";
/**
 * The whole store as visitors see it: announcement bar, header, the page's sections, footer and the WhatsApp button.
 * The editor's canvas, the setup preview, the section thumbnails and the full-screen preview all draw it.
 */
import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { ChevronDown, Facebook, Heart, Instagram, Menu, MessageCircle, Search, ShoppingBag, User, X, Youtube } from "lucide-react";
import { fontById, googleFontsHref } from "@/NewAdmin/lib/fonts";
import type { Block, MenuItem, Page, SiteDoc } from "@/NewAdmin/lib/model";
import { paletteVariables, surfaceVariables } from "@/NewAdmin/lib/palettes";
import { cn } from "@/NewAdmin/lib/cn";
import { CollectionTilesBlock, FeaturedProductBlock, HeroBlock, ProductGridBlock, PromoBlock, SlideshowBlock } from "./blocks-commerce";
import { FeaturesBlock, GalleryBlock, ImageTextBlock, RichTextBlock, StepsBlock, TestimonialsBlock, VideoBlock } from "./blocks-content";
import { ContactBlock, CtaBlock, DividerBlock, FaqBlock, NewsletterBlock, ProductDetailBlock, ShopCatalogBlock, StoresBlock } from "./blocks-store";
import { BlockProvider, RenderProvider, SiteImage, SiteLink, cssEscape, typeScale, useRender, type RenderCtx } from "./kit";

export const blockRenderers: Record<string, () => ReactNode> = {
  hero: HeroBlock, slideshow: SlideshowBlock, "product-grid": ProductGridBlock, "featured-product": FeaturedProductBlock,
  "collection-tiles": CollectionTilesBlock, promo: PromoBlock, "image-text": ImageTextBlock, features: FeaturesBlock, steps: StepsBlock,
  "rich-text": RichTextBlock, gallery: GalleryBlock, video: VideoBlock, testimonials: TestimonialsBlock, newsletter: NewsletterBlock,
  contact: ContactBlock, stores: StoresBlock, faq: FaqBlock, cta: CtaBlock, divider: DividerBlock, "shop-catalog": ShopCatalogBlock, "product-detail": ProductDetailBlock,
};

/** Loads the Google fonts the theme uses, once, into the page head. */
export function useSiteFonts(doc: SiteDoc) {
  const href = googleFontsHref([doc.theme.fonts.heading, doc.theme.fonts.body]);
  useEffect(() => {
    if (!href || typeof document === "undefined" || document.querySelector(`link[data-site-font="${cssEscape(href)}"]`)) return;
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = href;
    link.dataset.siteFont = href;
    document.head.append(link);
  }, [href]);
}

/** CSS variables for the whole site: palette, fonts, corners and spacing. */
export function siteVariables(doc: SiteDoc): CSSProperties {
  const { theme } = doc;
  return {
    ...paletteVariables(theme.palette.colors),
    "--site-font-heading": fontById(theme.fonts.heading).family,
    "--site-font-body": fontById(theme.fonts.body).family,
    "--site-radius": { sharp: "0px", soft: "10px", round: "22px" }[theme.corners],
    "--site-space": { compact: "0.75", regular: "1", airy: "1.3" }[theme.spacing],
    ...surfaceVariables(theme.palette.colors, "base"),
  } as CSSProperties;
}

/** The site's root element: the container every section measures itself against. */
export function SiteRoot({ ctx, children, className }: { ctx: RenderCtx; children: ReactNode; className?: string }) {
  const boxed = ctx.doc.theme.pageWidth === "boxed";
  return (
    <RenderProvider value={ctx}>
      <div data-site-root style={siteVariables(ctx.doc)} className={cn("@container relative isolate min-h-full bg-[var(--site-base)] text-[var(--site-ink)] antialiased [font-family:var(--site-font-body)]", boxed && "bg-[color-mix(in_srgb,var(--site-ink)_8%,var(--site-base))]", className)}>
        <div className={cn(boxed && "mx-auto max-w-[82rem] bg-[var(--site-base)] shadow-[0_0_60px_-20px_rgb(0_0_0/0.25)]")}>{children}</div>
      </div>
    </RenderProvider>
  );
}

/** One section with its renderer; `selected` shows its empty lines in the editor. */
export function BlockView({ block, selected = false }: { block: Block; selected?: boolean }) {
  const Renderer = blockRenderers[block.type];
  if (!Renderer) return null;
  return <BlockProvider value={{ block, selected }}><Renderer /></BlockProvider>;
}

export function Announcement() {
  const { doc } = useRender();
  const { announcement } = doc.theme.header;
  if (!announcement.enabled || !announcement.text) return null;
  return (
    <div data-site-announcement style={surfaceVariables(doc.theme.palette.colors, announcement.surface) as CSSProperties} className="bg-[var(--s-bg)] px-4 py-2 text-center text-[12.5px] font-medium tracking-[0.02em] text-[var(--s-text)]">
      <SiteLink link={announcement.link} className="no-underline hover:underline">{announcement.text}</SiteLink>
    </div>
  );
}

function Logo({ className }: { className?: string }) {
  const { doc } = useRender();
  const { store } = doc;
  return (
    <SiteLink link={`page:${doc.homepageId}`} label={`${store.name}, home`} className={cn("flex shrink-0 items-center no-underline", className)}>
      {store.logo ? (
        <span style={{ height: store.logoHeight }} className="flex items-center"><SiteImage src={store.logo} alt={store.name} className="h-full w-auto max-w-[220px] object-contain" eager /></span>
      ) : (
        <span className="text-[21px] font-[600] tracking-[-0.01em] text-[var(--s-heading)] [font-family:var(--site-font-heading)] @3xl:text-[24px]">{store.name}</span>
      )}
    </SiteLink>
  );
}

function NavLinks({ items, className }: { items: MenuItem[]; className?: string }) {
  return (
    <nav aria-label="Main menu" className={className}>
      <ul className="flex items-center gap-7">
        {items.map((item) => (
          <li key={item.id} className="group/nav relative">
            <SiteLink link={item.link} className="flex items-center gap-1 py-2 text-[14.5px] font-medium text-[var(--s-text)] no-underline hover:opacity-70">
              {item.label}{item.children.length ? <ChevronDown aria-hidden="true" className="size-3.5" /> : null}
            </SiteLink>
            {item.children.length ? (
              <ul className="invisible absolute left-1/2 top-full z-30 min-w-48 -translate-x-1/2 rounded-[6px] border border-[var(--s-line)] bg-[var(--s-bg)] p-2 opacity-0 shadow-[0_18px_40px_-18px_rgb(0_0_0/0.35)] transition-opacity group-hover/nav:visible group-hover/nav:opacity-100 group-focus-within/nav:visible group-focus-within/nav:opacity-100">
                {item.children.map((child) => (
                  <li key={child.id}><SiteLink link={child.link} className="block rounded-[4px] px-3 py-2 text-[14px] text-[var(--s-text)] no-underline hover:bg-[var(--s-card)]">{child.label}</SiteLink></li>
                ))}
              </ul>
            ) : null}
          </li>
        ))}
      </ul>
    </nav>
  );
}

function HeaderIcons() {
  const { doc, mode, notify } = useRender();
  const h = doc.theme.header;
  const say = (message: string) => () => mode === "preview" && notify?.(message);
  const icon = "grid size-10 place-items-center rounded-full text-[var(--s-text)] hover:bg-[var(--s-card)]";
  return (
    <div className="flex items-center gap-0.5">
      {h.showSearch ? <button type="button" aria-label="Search" onClick={say("Search opens here (sample)")} className={cn(icon, "@max-3xl:hidden")}><Search aria-hidden="true" className="size-[19px]" strokeWidth={1.6} /></button> : null}
      {h.showAccount ? <button type="button" aria-label="Your account" onClick={say("Sign-in opens here (sample)")} className={cn(icon, "@max-3xl:hidden")}><User aria-hidden="true" className="size-[19px]" strokeWidth={1.6} /></button> : null}
      {h.showWishlist ? <button type="button" aria-label="Wishlist" onClick={say("Your wishlist opens here (sample)")} className={cn(icon, "@max-3xl:hidden")}><Heart aria-hidden="true" className="size-[19px]" strokeWidth={1.6} /></button> : null}
      {h.showCart ? (
        <button type="button" aria-label="Cart, 2 items" onClick={say("The cart opens here (sample)")} className={cn(icon, "relative")}>
          <ShoppingBag aria-hidden="true" className="size-[19px]" strokeWidth={1.6} />
          <span className="absolute right-1 top-1 grid size-4 place-items-center rounded-full bg-[var(--site-brand)] text-[10px] font-semibold text-[var(--s-btn-text)]">2</span>
        </button>
      ) : null}
    </div>
  );
}

export function SiteHeader() {
  const { doc } = useRender();
  const [open, setOpen] = useState(false);
  const h = doc.theme.header;
  const vars = surfaceVariables(doc.theme.palette.colors, h.surface) as CSSProperties;
  const menu = doc.menu;
  const burger = (
    <button type="button" aria-label={open ? "Close the menu" : "Open the menu"} aria-expanded={open} onClick={() => setOpen((o) => !o)} className={cn("grid size-10 place-items-center rounded-full text-[var(--s-text)]", h.layout !== "minimal" && "@3xl:hidden")}>
      {open ? <X aria-hidden="true" className="size-5" /> : <Menu aria-hidden="true" className="size-5" />}
    </button>
  );
  return (
    <header data-site-header style={vars} className={cn("z-20 border-b border-[var(--s-line)] bg-[var(--s-bg)] text-[var(--s-text)]", h.sticky && "sticky top-0")}>
      {h.layout === "centered" ? (
        <div className="mx-auto max-w-[80rem] px-5 @3xl:px-10">
          <div className="grid grid-cols-[1fr_auto_1fr] items-center py-4">
            <div>{burger}</div>
            <Logo />
            <div className="flex justify-end"><HeaderIcons /></div>
          </div>
          <NavLinks items={menu} className="hidden justify-center pb-3 @3xl:flex" />
        </div>
      ) : (
        <div className="mx-auto flex max-w-[80rem] items-center justify-between gap-6 px-5 py-4 @3xl:px-10">
          <div className="flex items-center gap-2">{burger}<Logo /></div>
          {h.layout === "classic" ? <NavLinks items={menu} className="hidden @3xl:block" /> : null}
          <HeaderIcons />
        </div>
      )}
      {open ? (
        <nav aria-label="Menu" className="border-t border-[var(--s-line)] px-5 pb-5 pt-2">
          <ul className="flex flex-col">
            {menu.map((item) => (
              <li key={item.id} className="border-b border-[var(--s-line)] last:border-0">
                <SiteLink link={item.link} className="block py-3.5 text-[16px] font-medium text-[var(--s-text)] no-underline">{item.label}</SiteLink>
                {item.children.length ? (
                  <ul className="flex flex-col pb-3 pl-4">
                    {item.children.map((child) => <li key={child.id}><SiteLink link={child.link} className="block py-2 text-[14.5px] text-[var(--s-muted)] no-underline">{child.label}</SiteLink></li>)}
                  </ul>
                ) : null}
              </li>
            ))}
          </ul>
        </nav>
      ) : null}
    </header>
  );
}

function FooterColumn({ title, links }: { title: string; links: { label: string; link: string }[] }) {
  if (!links.length) return null;
  return (
    <div className="flex flex-col gap-3">
      <p className={typeScale.eyebrow}>{title}</p>
      <ul className="flex flex-col gap-2">
        {links.map((item) => <li key={item.label + item.link}><SiteLink link={item.link} className="text-[14.5px] text-[var(--s-text)] no-underline hover:underline">{item.label}</SiteLink></li>)}
      </ul>
    </div>
  );
}

export function SiteFooter() {
  const { doc, catalog, mode, notify } = useRender();
  const f = doc.theme.footer;
  const vars = surfaceVariables(doc.theme.palette.colors, f.surface) as CSSProperties;
  const pages = doc.pages.filter((p) => !p.hidden);
  const help = pages.filter((p) => ["faq", "shipping", "contact", "stores"].includes(p.kind)).map((p) => ({ label: p.title, link: `page:${p.id}` }));
  const company = pages.filter((p) => ["about", "lookbook", "custom"].includes(p.kind)).map((p) => ({ label: p.title, link: `page:${p.id}` }));
  const social = [[Instagram, f.social.instagram, "Instagram"], [Facebook, f.social.facebook, "Facebook"], [Youtube, f.social.youtube, "YouTube"]] as const;
  return (
    <footer data-site-footer style={vars} className="bg-[var(--s-bg)] text-[var(--s-text)]">
      <div className="mx-auto max-w-[80rem] px-5 py-14 @3xl:px-10 @3xl:py-20">
        {f.layout === "columns" ? (
          <div className="grid gap-10 @3xl:grid-cols-[1.4fr_1fr_1fr_1fr] @3xl:gap-12">
            <div className="flex max-w-[22rem] flex-col gap-4">
              <p className="text-[22px] font-[600] text-[var(--s-heading)] [font-family:var(--site-font-heading)]">{doc.store.name}</p>
              {f.about ? <p className={typeScale.small}>{f.about}</p> : null}
              {f.showNewsletter ? (
                <form onSubmit={(e) => { e.preventDefault(); if (mode === "preview") notify?.("Thanks for signing up (sample)"); }} className="mt-2 flex border-b border-[var(--s-text)]">
                  <label htmlFor="footer-email" className="sr-only">Email address</label>
                  <input id="footer-email" type="email" required placeholder="Email for news and offers" readOnly={mode === "edit"} className="h-11 min-w-0 flex-1 bg-transparent text-[14px] text-[var(--s-text)] outline-none placeholder:text-[var(--s-muted)]" />
                  <button type="submit" className="text-[13px] font-semibold uppercase tracking-[0.12em]">Join</button>
                </form>
              ) : null}
            </div>
            <FooterColumn title="Shop" links={[{ label: "All products", link: "collection:all" }, ...catalog.collections.map((c) => ({ label: c.title, link: `collection:${c.id}` }))]} />
            <FooterColumn title="Company" links={company} />
            <FooterColumn title="Help" links={help} />
          </div>
        ) : (
          <div className="flex flex-col items-center gap-5 text-center">
            <p className="text-[20px] font-[600] [font-family:var(--site-font-heading)]">{doc.store.name}</p>
            <ul className="flex flex-wrap justify-center gap-x-6 gap-y-2">
              {[...doc.menu.map((m) => ({ label: m.label, link: m.link })), ...help].map((item) => <li key={item.label + item.link}><SiteLink link={item.link} className="text-[14px] text-[var(--s-text)] no-underline hover:underline">{item.label}</SiteLink></li>)}
            </ul>
          </div>
        )}
        <div className={cn("mt-12 flex flex-col gap-5 border-t border-[var(--s-line)] pt-6 @3xl:flex-row @3xl:items-center @3xl:justify-between", f.layout === "simple" && "items-center")}>
          <p className={typeScale.small}>{f.copyright}</p>
          <div className="flex flex-wrap items-center gap-4">
            {f.showPayments ? <span className="flex flex-wrap gap-1.5">{["UPI", "Visa", "Mastercard", "RuPay"].map((name) => <span key={name} className="rounded-[4px] border border-[var(--s-line)] px-2 py-0.5 text-[11px] font-semibold tracking-[0.04em] text-[var(--s-muted)]">{name}</span>)}</span> : null}
            {social.filter(([, url]) => url).map(([Icon, url, label]) => <SiteLink key={label} link={url} label={label} className="grid size-9 place-items-center rounded-full border border-[var(--s-line)] text-[var(--s-text)]"><Icon aria-hidden="true" className="size-4" strokeWidth={1.6} /></SiteLink>)}
          </div>
        </div>
      </div>
    </footer>
  );
}

function WhatsAppButton() {
  const { doc, mode } = useRender();
  const w = doc.theme.whatsapp;
  if (!w.enabled) return null;
  const link = w.number ? `https://wa.me/${w.number.replace(/\D/g, "")}?text=${encodeURIComponent(w.message)}` : "";
  return (
    <SiteLink link={link} label="Chat with us on WhatsApp" className={cn("z-30 grid size-14 place-items-center rounded-full bg-[#25d366] text-white! shadow-[0_12px_30px_-8px_rgb(0_0_0/0.4)]", mode === "edit" ? "absolute bottom-6 right-6" : "fixed bottom-6 right-6")}>
      <MessageCircle aria-hidden="true" className="size-7" strokeWidth={1.8} />
    </SiteLink>
  );
}

/** A full page: chrome around the page's sections. `wrap` lets the editor put its selection frame around each one. */
export function SitePage({ page, wrap, after }: { page: Page; wrap?: (block: Block, index: number) => ReactNode; after?: ReactNode }) {
  return (
    <>
      <Announcement />
      <SiteHeader />
      <main data-site-page={page.slug || "home"}>
        {page.blocks.map((block, index) => (wrap ? wrap(block, index) : <BlockView key={block.id} block={block} />))}
        {after}
      </main>
      <SiteFooter />
      <WhatsAppButton />
    </>
  );
}

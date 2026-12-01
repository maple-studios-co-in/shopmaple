"use client";
/**
 * The building pieces every section is drawn with: the site and section contexts, text the owner types straight onto
 * the page, pictures (built-in or uploaded), the theme's buttons, and the type scale. Sections respond to the width
 * of the site (container queries), not the browser window, so the editor's phone and tablet views are true previews.
 */
import {
  createContext, useContext, useEffect, useLayoutEffect, useRef, useState,
  type CSSProperties, type ElementType, type MouseEvent, type ReactNode,
} from "react";
import {
  Award, BadgePercent, Clock, CreditCard, Gift, Hammer, Headphones, Heart, House, Leaf, Mail, MapPin, MessageCircle, Package,
  Palette, Phone, RotateCcw, Ruler, ShieldCheck, Sofa, Sparkles, Star, ThumbsUp, Truck, type LucideIcon,
} from "lucide-react";
import type { Catalog } from "@/NewAdmin/lib/catalog";
import { formatPrice } from "@/NewAdmin/lib/catalog";
import { isUpload, type MediaStore } from "@/NewAdmin/lib/media";
import type { Block, SiteDoc, Spacing, Theme } from "@/NewAdmin/lib/model";
import { surfaceVariables } from "@/NewAdmin/lib/palettes";
import { cn } from "@/NewAdmin/lib/cn";

export type Device = "desktop" | "tablet" | "mobile";
export type Route = { pageId: string; productId?: string; collectionId?: string };
export type RenderMode = "edit" | "preview" | "thumbnail";
export type RenderCtx = {
  doc: SiteDoc; catalog: Catalog; mode: RenderMode; route: Route;
  navigate: (link: string) => void;
  media?: MediaStore;
  /** Typing on the page: the block, the setting's path ("title", "items.2.quote") and the words. */
  edit?: (blockId: string, path: string, value: string) => void;
  /** Opens the media picker for a picture or film setting. */
  pickMedia?: (blockId: string, path: string, kind: "image" | "video") => void;
  /** A file dropped from the computer onto a picture on the page. */
  dropMedia?: (blockId: string, path: string, file: File) => void;
  notify?: (message: string) => void;
};

const RenderContext = createContext<RenderCtx | null>(null);
export const RenderProvider = RenderContext.Provider;
export function useRender() {
  const ctx = useContext(RenderContext);
  if (!ctx) throw new Error("Site pieces render inside a RenderProvider");
  return ctx;
}

/** The owner's uploads, for pictures shown outside the site (setup, settings). */
export const MediaContext = createContext<MediaStore | undefined>(undefined);

/** CSS.escape where the browser has it (attribute and id selectors built from ids). */
export const cssEscape = (value: string) => (typeof CSS !== "undefined" && CSS.escape ? CSS.escape(value) : value.replace(/["\\#.:[\]]/g, "\\$&"));

type BlockCtx = { block: Block; selected: boolean };
const BlockContext = createContext<BlockCtx | null>(null);
export const BlockProvider = BlockContext.Provider;
export function useBlock() {
  const ctx = useContext(BlockContext);
  if (!ctx) throw new Error("Section pieces render inside a BlockProvider");
  return ctx;
}

/** Reads "items.2.quote" from a block's settings. */
export function getPath(source: unknown, path: string): unknown {
  return path.split(".").reduce<unknown>((value, key) => (value as Record<string, unknown> | undefined)?.[key], source);
}
/** A copy of the settings with one value changed at a path, copying only the arrays and objects on the way. */
export function setPath<T extends Record<string, unknown>>(source: T, path: string, value: unknown): T {
  const [head = "", ...rest] = path.split(".");
  const current = (source as Record<string, unknown>)[head];
  const next = rest.length === 0 ? value
    : Array.isArray(current) ? current.map((item, index) => (String(index) === rest[0] ? (rest.length === 1 ? value : setPath(item, rest.slice(1).join("."), value)) : item))
      : setPath((current ?? {}) as Record<string, unknown>, rest.join("."), value);
  return { ...source, [head]: next };
}

/** A picture's address: built-in files as they are, uploads looked up in this browser's media store. */
export function useMediaUrl(ref: string) {
  const render = useContext(RenderContext);
  const uploads = useContext(MediaContext);
  const media = render?.media ?? uploads;
  const [url, setUrl] = useState(() => (ref && !isUpload(ref) ? ref : ""));
  useEffect(() => {
    let live = true;
    if (!ref) setUrl("");
    else if (!isUpload(ref)) setUrl(ref);
    else media?.url(ref).then((value) => { if (live) setUrl(value ?? ""); });
    return () => { live = false; };
  }, [ref, media]);
  return url;
}

export function SiteImage({ src, alt, className, eager }: { src: string; alt: string; className?: string; eager?: boolean }) {
  const url = useMediaUrl(src);
  if (!url) return <div aria-hidden="true" className={cn("bg-[color-mix(in_srgb,var(--s-text)_10%,transparent)]", className)} />;
  // eslint-disable-next-line @next/next/no-img-element -- owner uploads are object URLs; next/image cannot optimise them
  return <img src={url} alt={alt} loading={eager ? "eager" : "lazy"} decoding="async" draggable={false} className={className} />;
}

/**
 * A picture from a setting. In the editor a selected section's pictures offer "Change photo", and a photo dragged
 * from the computer onto one replaces it.
 */
export function EditableImage({ path, alt, className, imgClassName, eager }: { path: string; alt: string; className?: string; imgClassName?: string; eager?: boolean }) {
  const { mode, pickMedia, dropMedia } = useRender();
  const { block, selected } = useBlock();
  const [over, setOver] = useState(false);
  const src = String(getPath(block.props, path) ?? "");
  if (mode !== "edit") return <div className={cn("relative", className)}><SiteImage src={src} alt={alt} className={cn("size-full", imgClassName)} eager={eager} /></div>;
  return (
    <div
      className={cn("group/img relative", className)}
      onDragOver={(event) => { if ([...event.dataTransfer.types].includes("Files")) { event.preventDefault(); setOver(true); } }}
      onDragLeave={() => setOver(false)}
      onDrop={(event) => {
        const file = event.dataTransfer.files?.[0];
        setOver(false);
        if (file && file.type.startsWith("image/")) { event.preventDefault(); event.stopPropagation(); dropMedia?.(block.id, path, file); }
      }}
    >
      <SiteImage src={src} alt={alt} className={cn("size-full", imgClassName)} eager={eager} />
      {over ? <div className="absolute inset-0 grid place-items-center bg-[rgb(37_99_235/0.35)] text-[14px] font-medium text-white">Drop to use this photo</div> : null}
      {pickMedia ? (
        <button
          type="button"
          onClick={(event) => { event.stopPropagation(); pickMedia(block.id, path, "image"); }}
          className={cn(
            "absolute bottom-3 right-3 z-[2] rounded-full bg-white/95 px-3 py-1.5 text-[12.5px] font-medium text-neutral-900 shadow-md transition-opacity [font-family:var(--admin-font-text,system-ui)]",
            selected ? "opacity-100" : "opacity-0 group-hover/img:opacity-100 focus-visible:opacity-100",
          )}
        >
          Change photo
        </button>
      ) : null}
    </div>
  );
}

/**
 * Words the owner can click and type over, in the editor. Elsewhere plain text. An empty optional line is hidden
 * until its section is selected, then shows what belongs there.
 */
export function Editable({ path, as: Tag = "span", className, placeholder, multiline }: { path: string; as?: ElementType; className?: string; placeholder?: string; multiline?: boolean }) {
  const { mode, edit } = useRender();
  const { block, selected } = useBlock();
  const value = String(getPath(block.props, path) ?? "");
  const ref = useRef<HTMLElement>(null);
  const editable = mode === "edit" && Boolean(edit);
  useLayoutEffect(() => {
    const element = ref.current;
    if (element && editable && element.textContent !== value) element.textContent = value;
  }, [value, editable, selected]);
  if (!editable) return value ? <Tag className={cn("whitespace-pre-line", className)}>{value}</Tag> : null;
  if (!value && !selected) return null;
  return (
    <Tag
      ref={ref}
      contentEditable="plaintext-only"
      suppressContentEditableWarning
      spellCheck
      role="textbox"
      aria-multiline={multiline ? "true" : undefined}
      aria-label={placeholder ?? path}
      data-edit-field={path}
      data-placeholder={placeholder ?? "Type here"}
      className={cn(
        "cursor-text whitespace-pre-line rounded-[2px] outline-none transition-shadow focus:shadow-[0_0_0_2px_rgb(59_130_246/0.55)]",
        "empty:before:pointer-events-none empty:before:opacity-45 empty:before:content-[attr(data-placeholder)]",
        className,
      )}
      onInput={(event: React.FormEvent<HTMLElement>) => edit!(block.id, path, event.currentTarget.textContent ?? "")}
      onBlur={(event: React.FocusEvent<HTMLElement>) => edit!(block.id, path, (event.currentTarget.textContent ?? "").replace(/\n{3,}/g, "\n\n"))}
      onKeyDown={(event: React.KeyboardEvent<HTMLElement>) => {
        if ((event.key === "Enter" && !multiline) || event.key === "Escape") { event.preventDefault(); event.currentTarget.blur(); }
      }}
    />
  );
}

/** Space above and below a section: the theme's spacing (compact, regular, airy) times the section's choice. */
const padTop: Record<Spacing, string> = {
  none: "pt-0", s: "pt-[calc(var(--site-space)*1.25rem)] @3xl:pt-[calc(var(--site-space)*1.75rem)]",
  m: "pt-[calc(var(--site-space)*2.25rem)] @3xl:pt-[calc(var(--site-space)*3rem)]",
  l: "pt-[calc(var(--site-space)*3rem)] @3xl:pt-[calc(var(--site-space)*4.75rem)]",
  xl: "pt-[calc(var(--site-space)*4.25rem)] @3xl:pt-[calc(var(--site-space)*7rem)]",
};
const padBottom: Record<Spacing, string> = {
  none: "pb-0", s: "pb-[calc(var(--site-space)*1.25rem)] @3xl:pb-[calc(var(--site-space)*1.75rem)]",
  m: "pb-[calc(var(--site-space)*2.25rem)] @3xl:pb-[calc(var(--site-space)*3rem)]",
  l: "pb-[calc(var(--site-space)*3rem)] @3xl:pb-[calc(var(--site-space)*4.75rem)]",
  xl: "pb-[calc(var(--site-space)*4.25rem)] @3xl:pb-[calc(var(--site-space)*7rem)]",
};

/** Fades or lifts a section in as it scrolls into view (visitors only; the editor shows everything at once). */
function useReveal(active: boolean) {
  const ref = useRef<HTMLElement>(null);
  const [shown, setShown] = useState(!active);
  useEffect(() => {
    if (!active || !ref.current || typeof IntersectionObserver === "undefined") { setShown(true); return; }
    const observer = new IntersectionObserver(([entry]) => { if (entry?.isIntersecting) { setShown(true); observer.disconnect(); } }, { rootMargin: "0px 0px -10% 0px" });
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [active]);
  return { ref, shown };
}

/** A section's outer box: its surface colours, spacing, anchor, and when it is hidden. */
export function Section({ children, className, style }: { children: ReactNode; className?: string; style?: CSSProperties }) {
  const { doc, mode } = useRender();
  const { block } = useBlock();
  const { surface, paddingTop, paddingBottom, hideOnMobile, hideOnDesktop, anchor, animation, align } = block.style;
  const { ref, shown } = useReveal(mode === "preview" && animation !== "none");
  const vars = surfaceVariables(doc.theme.palette.colors, surface) as CSSProperties;
  return (
    <section
      ref={ref}
      id={anchor || undefined}
      data-section={block.type}
      data-variant={block.variant}
      data-align={align}
      style={{ ...vars, ...style }}
      className={cn(
        "relative bg-[var(--s-bg)] text-[var(--s-text)]",
        padTop[paddingTop], padBottom[paddingBottom],
        mode !== "edit" && hideOnMobile && "@max-3xl:hidden",
        mode !== "edit" && hideOnDesktop && "@3xl:hidden",
        animation !== "none" && "transition-[opacity,translate] duration-700 ease-out",
        !shown && "opacity-0", !shown && animation === "rise" && "translate-y-8",
        className,
      )}
    >
      {children}
    </section>
  );
}

const widths = { narrow: "max-w-[46rem]", regular: "max-w-[80rem]", full: "max-w-none" } as const;
/** The section's content width and side margins. `bleed` drops the side margins (photos edge to edge). */
export function Container({ children, className, bleed, width }: { children: ReactNode; className?: string; bleed?: boolean; width?: keyof typeof widths }) {
  const { block } = useBlock();
  return <div className={cn("mx-auto w-full", widths[width ?? block.style.width], !bleed && "px-5 @3xl:px-10 @6xl:px-14", className)}>{children}</div>;
}

export const typeScale = {
  eyebrow: "text-[11.5px] font-semibold uppercase tracking-[0.18em] text-[var(--s-muted)] [font-family:var(--site-font-body)]",
  display: "text-[34px] font-[500] leading-[1.04] tracking-[-0.02em] text-balance text-[var(--s-heading)] [font-family:var(--site-font-heading)] @3xl:text-[52px] @6xl:text-[64px]",
  h2: "text-[26px] font-[500] leading-[1.1] tracking-[-0.015em] text-balance text-[var(--s-heading)] [font-family:var(--site-font-heading)] @3xl:text-[36px]",
  h3: "text-[18px] font-[500] leading-[1.25] text-[var(--s-heading)] [font-family:var(--site-font-heading)] @3xl:text-[20px]",
  lead: "text-[15.5px] leading-[1.6] text-pretty text-[var(--s-muted)] [font-family:var(--site-font-body)] @3xl:text-[17px]",
  body: "text-[15px] leading-[1.65] text-[var(--s-text)] [font-family:var(--site-font-body)]",
  small: "text-[13px] leading-[1.5] text-[var(--s-muted)] [font-family:var(--site-font-body)]",
};

/** The theme's button look: solid, outline or soft; square, rounded or pill. */
export function buttonClass(theme: Theme, kind: "primary" | "secondary" = "primary") {
  const shape = { square: "rounded-none", rounded: "rounded-[8px]", pill: "rounded-full" }[theme.buttons.shape];
  const base = "inline-flex min-h-11 items-center justify-center gap-2 px-6 py-2.5 text-[14px] font-medium tracking-[0.01em] no-underline transition-[background-color,color,border-color,filter] duration-200 [font-family:var(--site-font-body)]";
  // Words' colours are marked important: inside the admin, its base rule for links (a and a:hover, colour: inherit)
  // outweighs a single class, and a button's words are not the colour of the text around it.
  if (kind === "secondary") return cn(base, shape, "border border-[color-mix(in_srgb,var(--s-text)_45%,transparent)] text-[var(--s-text)]! hover:border-[var(--s-text)]");
  return cn(base, shape, {
    solid: "bg-[var(--s-btn)] text-[var(--s-btn-text)]! hover:brightness-[1.12]",
    outline: "border-[1.5px] border-[var(--s-btn)] text-[var(--s-text)]! hover:bg-[var(--s-btn)] hover:text-[var(--s-btn-text)]!",
    soft: "bg-[color-mix(in_srgb,var(--s-btn)_15%,transparent)] text-[var(--s-text)]! hover:bg-[color-mix(in_srgb,var(--s-btn)_25%,transparent)]",
  }[theme.buttons.style]);
}

/** A link inside the site: in the editor it only selects; for visitors it opens pages, products and collections. */
export function SiteLink({ link, className, children, label, style }: { link: string; className?: string; children: ReactNode; label?: string; style?: CSSProperties }) {
  const { mode, navigate } = useRender();
  const external = /^(https?:|mailto:|tel:)/.test(link);
  const onClick = (event: MouseEvent) => {
    event.preventDefault();
    if (mode === "preview" && link) navigate(link);
  };
  return (
    <a href={external ? link : link ? "#" : undefined} aria-label={label} onClick={onClick} className={className} style={style}
      target={external && mode === "preview" ? "_blank" : undefined} rel={external ? "noreferrer" : undefined}>
      {children}
    </a>
  );
}

/** A button from two settings (its words and where it goes). No words: no button. */
export function SiteButton({ labelPath, linkPath, kind = "primary", className }: { labelPath: string; linkPath: string; kind?: "primary" | "secondary"; className?: string }) {
  const { doc, mode } = useRender();
  const { block, selected } = useBlock();
  const label = String(getPath(block.props, labelPath) ?? "");
  const link = String(getPath(block.props, linkPath) ?? "");
  if (!label && !(mode === "edit" && selected)) return null;
  const classes = cn(buttonClass(doc.theme, kind), className);
  if (mode === "edit") return <span className={classes}><Editable path={labelPath} placeholder="Button words" /></span>;
  return <SiteLink link={link} className={classes}>{label}</SiteLink>;
}

/** The eyebrow, heading and text most sections open with, plus an optional link to the right on wide screens. */
export function SectionIntro({ className, aside, center }: { className?: string; aside?: ReactNode; center?: boolean }) {
  const { block, selected } = useBlock();
  const { mode } = useRender();
  const centred = center ?? block.style.align === "center";
  const has = (key: string) => Boolean(block.props[key]) || (mode === "edit" && selected);
  if (!has("eyebrow") && !has("title") && !has("text") && !aside) return null;
  return (
    <div className={cn("mb-8 flex flex-col gap-4 @3xl:mb-11 @3xl:flex-row @3xl:items-end @3xl:justify-between", centred && "items-center text-center @3xl:flex-col @3xl:items-center", className)}>
      <div className={cn("flex max-w-[44rem] flex-col gap-3", centred && "items-center")}>
        <Editable path="eyebrow" as="p" className={typeScale.eyebrow} placeholder="Small line above" />
        <Editable path="title" as="h2" className={typeScale.h2} placeholder="Heading" />
        <Editable path="text" as="p" className={typeScale.lead} placeholder="A line or two of text" multiline />
      </div>
      {aside}
    </div>
  );
}

const icons: Record<string, LucideIcon> = {
  truck: Truck, "shield-check": ShieldCheck, hammer: Hammer, "rotate-ccw": RotateCcw, leaf: Leaf, sofa: Sofa, "credit-card": CreditCard,
  headphones: Headphones, sparkles: Sparkles, "badge-percent": BadgePercent, clock: Clock, "map-pin": MapPin, gift: Gift, star: Star,
  heart: Heart, package: Package, ruler: Ruler, palette: Palette, house: House, phone: Phone, mail: Mail, "message-circle": MessageCircle,
  award: Award, "thumbs-up": ThumbsUp,
};
export function SiteIcon({ name, className }: { name: string; className?: string }) {
  const Icon = icons[name] ?? Sparkles;
  return <Icon aria-hidden="true" strokeWidth={1.5} className={className} />;
}
export const iconComponent = (name: string) => icons[name] ?? Sparkles;

export function Stars({ value, className }: { value: number; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-0.5", className)} role="img" aria-label={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} aria-hidden="true" strokeWidth={1.5} className={cn("size-3.5", n <= Math.round(value) ? "fill-current" : "opacity-35")} />
      ))}
    </span>
  );
}

export function Price({ value, compareAt, className }: { value: number; compareAt: number | null; className?: string }) {
  return (
    <span className={cn("inline-flex flex-wrap items-baseline gap-x-2 [font-family:var(--site-font-body)]", className)}>
      <span className="font-medium text-[var(--s-text)]">{formatPrice(value)}</span>
      {compareAt ? <s className="text-[0.88em] text-[var(--s-muted)]">{formatPrice(compareAt)}</s> : null}
      {compareAt ? <span className="text-[0.82em] font-semibold text-[var(--s-text)]">{Math.round((1 - value / compareAt) * 100)}% off</span> : null}
    </span>
  );
}

export const radiusClass = "rounded-[var(--site-radius)]";

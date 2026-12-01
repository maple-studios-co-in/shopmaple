"use client";
/** Contact and store sections: sign-up, contact, stores, questions, call to action, spacing, and the shop's own
 * pages (the product listing and the product page). */
import { useMemo, useState, type FormEvent } from "react";
import { ChevronDown, Clock, Heart, Mail, MapPin, Minus, Phone, Plus, ShoppingBag, SlidersHorizontal } from "lucide-react";
import { productsFor, specialSources, type ProductSort } from "@/NewAdmin/lib/catalog";
import { cn } from "@/NewAdmin/lib/cn";
import { ProductCard, cardOptions } from "./product-card";
import {
  Container, Editable, EditableImage, Price, Section, SectionIntro, SiteButton, SiteIcon, SiteImage, SiteLink, Stars,
  buttonClass, radiusClass, typeScale, useBlock, useRender,
} from "./kit";

const str = (value: unknown) => (typeof value === "string" ? value : "");
const num = (value: unknown, fallback: number) => (typeof value === "number" && Number.isFinite(value) ? value : fallback);
const list = (value: unknown) => (Array.isArray(value) ? (value as Record<string, unknown>[]) : []);
const field = "h-12 w-full min-w-0 border border-[color-mix(in_srgb,var(--s-text)_28%,transparent)] bg-[color-mix(in_srgb,var(--s-bg)_88%,#fff)] px-4 text-[15px] text-[var(--site-ink)] outline-none placeholder:text-[color-mix(in_srgb,var(--site-ink)_55%,transparent)] focus:border-[var(--s-text)] [font-family:var(--site-font-body)]";

function SignupForm({ center }: { center?: boolean }) {
  const { block } = useBlock();
  const { doc, mode, notify } = useRender();
  const shape = { square: "rounded-none", rounded: "rounded-[8px]", pill: "rounded-full" }[doc.theme.buttons.shape];
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (mode === "preview") notify?.("Thanks for signing up (sample: sign-ups are saved once the store is connected)");
  };
  return (
    <form onSubmit={submit} className={cn("flex w-full max-w-[30rem] flex-col gap-2.5 @xl:flex-row", center && "mx-auto")}>
      <label className="sr-only" htmlFor={`email-${block.id}`}>Email address</label>
      <input id={`email-${block.id}`} type="email" required placeholder={str(block.props.placeholder) || "Your email address"} className={cn(field, shape)} readOnly={mode === "edit"} />
      <button type="submit" className={cn(buttonClass(doc.theme), "h-12 shrink-0")}>{mode === "edit" ? <Editable path="buttonLabel" placeholder="Button" /> : str(block.props.buttonLabel) || "Sign up"}</button>
    </form>
  );
}

export function NewsletterBlock() {
  const { block } = useBlock();
  if (block.variant === "split") {
    return (
      <Section>
        <Container className="grid items-center gap-10 @3xl:grid-cols-2 @3xl:gap-16">
          <EditableImage path="image" alt="" className={cn("aspect-[4/3] overflow-hidden", radiusClass)} imgClassName="object-cover" />
          <div className="flex flex-col gap-4">
            <Editable path="eyebrow" as="p" className={typeScale.eyebrow} placeholder="Small line above" />
            <Editable path="title" as="h2" className={typeScale.h2} placeholder="Heading" />
            <Editable path="text" as="p" className={typeScale.lead} placeholder="Why sign up" multiline />
            <SignupForm />
            <Editable path="note" as="p" className={typeScale.small} placeholder="Small print" />
          </div>
        </Container>
      </Section>
    );
  }
  return (
    <Section>
      <Container width={block.variant === "minimal" ? "narrow" : "regular"} className="flex flex-col items-center gap-4 text-center">
        <Editable path="eyebrow" as="p" className={typeScale.eyebrow} placeholder="Small line above" />
        <Editable path="title" as="h2" className={typeScale.h2} placeholder="Heading" />
        <Editable path="text" as="p" className={cn(typeScale.lead, "max-w-[34rem]")} placeholder="Why sign up" multiline />
        <div className="w-full pt-2"><SignupForm center /></div>
        <Editable path="note" as="p" className={typeScale.small} placeholder="Small print" />
      </Container>
    </Section>
  );
}

export function ContactBlock() {
  const { block } = useBlock();
  const { doc, mode, notify } = useRender();
  const ways: [typeof Phone, string, string][] = [[Phone, "phone", "Phone"], [Mail, "email", "Email"], [MapPin, "address", "Address"], [Clock, "hours", "Opening hours"]];
  const details = ways.map(([Icon, key, label]) => (
    <div key={key} className={cn("flex items-start gap-3.5", block.variant === "cards" && cn("flex-col bg-[var(--s-card)] p-6", radiusClass))}>
      <Icon aria-hidden="true" className="mt-0.5 size-5 shrink-0" strokeWidth={1.5} />
      <span className="flex flex-col gap-0.5">
        <span className={typeScale.eyebrow}>{label}</span>
        <Editable path={key} className="text-[15.5px] [font-family:var(--site-font-body)]" placeholder={label} multiline={key === "address"} />
      </span>
    </div>
  ));
  if (block.variant === "cards") {
    return (
      <Section>
        <Container>
          <SectionIntro />
          <div className="grid gap-4 @xl:grid-cols-2 @5xl:grid-cols-4">{details}</div>
        </Container>
      </Section>
    );
  }
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (mode === "preview") notify?.("Message sent (sample: messages arrive once the store is connected)");
  };
  return (
    <Section>
      <Container className="grid gap-12 @3xl:grid-cols-[1fr_1.15fr] @3xl:gap-20">
        <div className="flex flex-col gap-4">
          <Editable path="eyebrow" as="p" className={typeScale.eyebrow} placeholder="Small line above" />
          <Editable path="title" as="h2" className={typeScale.h2} placeholder="Heading" />
          <Editable path="text" as="p" className={typeScale.lead} placeholder="A line about getting in touch" multiline />
          <div className="mt-4 flex flex-col gap-6">{details}</div>
        </div>
        {block.props.showForm !== false ? (
          <form onSubmit={submit} className={cn("flex flex-col gap-4 bg-[var(--s-card)] p-6 @3xl:p-9", radiusClass)}>
            {[["name", "Your name", "text"], ["email", "Email", "email"], ["phone", "Phone (optional)", "tel"]].map(([key, label, type]) => (
              <label key={key} className="flex flex-col gap-1.5 text-[13px] font-medium">
                {label}
                <input type={type} required={key !== "phone"} readOnly={mode === "edit"} className={field} />
              </label>
            ))}
            <label className="flex flex-col gap-1.5 text-[13px] font-medium">
              Message
              <textarea rows={5} required readOnly={mode === "edit"} className={cn(field, "h-auto py-3")} />
            </label>
            <button type="submit" className={cn(buttonClass(doc.theme), "mt-2 self-start")}>Send message</button>
          </form>
        ) : null}
      </Container>
    </Section>
  );
}

export function StoresBlock() {
  const { block } = useBlock();
  const items = list(block.props.items);
  if (block.variant === "list") {
    return (
      <Section>
        <Container width="narrow">
          <SectionIntro center={false} />
          <ul className="divide-y divide-[var(--s-line)] border-y border-[var(--s-line)]">
            {items.map((_, i) => (
              <li key={i} className="grid gap-2 py-6 @xl:grid-cols-[10rem_1fr_auto] @xl:items-baseline @xl:gap-6">
                <Editable path={`items.${i}.city`} className="text-[20px] font-[500] [font-family:var(--site-font-heading)]" placeholder="City" />
                <Editable path={`items.${i}.address`} className={typeScale.body} placeholder="Address" multiline />
                <Editable path={`items.${i}.hours`} className={typeScale.small} placeholder="Hours" />
              </li>
            ))}
          </ul>
        </Container>
      </Section>
    );
  }
  return (
    <Section>
      <Container>
        <SectionIntro />
        <div className="grid gap-6 @xl:grid-cols-2 @5xl:grid-cols-3">
          {items.map((_, i) => (
            <article key={i} className="flex flex-col gap-4">
              <EditableImage path={`items.${i}.image`} alt="" className={cn("aspect-[4/3] overflow-hidden", radiusClass)} imgClassName="object-cover" />
              <Editable path={`items.${i}.city`} as="h3" className={typeScale.h3} placeholder="City" />
              <div className="flex flex-col gap-2 text-[14.5px] [font-family:var(--site-font-body)]">
                <span className="flex gap-2.5"><MapPin aria-hidden="true" className="mt-0.5 size-4 shrink-0" strokeWidth={1.5} /><Editable path={`items.${i}.address`} placeholder="Address" multiline /></span>
                <span className="flex gap-2.5"><Clock aria-hidden="true" className="mt-0.5 size-4 shrink-0" strokeWidth={1.5} /><Editable path={`items.${i}.hours`} placeholder="Hours" /></span>
                <span className="flex gap-2.5"><Phone aria-hidden="true" className="mt-0.5 size-4 shrink-0" strokeWidth={1.5} /><Editable path={`items.${i}.phone`} placeholder="Phone" /></span>
              </div>
            </article>
          ))}
        </div>
      </Container>
    </Section>
  );
}

function Question({ i, open, toggle }: { i: number; open: boolean; toggle: () => void }) {
  const { mode } = useRender();
  const editing = mode === "edit";
  return (
    <div className="border-b border-[var(--s-line)]">
      <div className="flex w-full items-center justify-between gap-6 py-5 text-left">
        <Editable path={`items.${i}.question`} as="h3" className="flex-1 text-[16.5px] font-medium [font-family:var(--site-font-heading)]" placeholder="Question" />
        <button type="button" aria-expanded={open || editing} aria-label={open ? "Hide the answer" : "Show the answer"} onClick={(e) => { e.stopPropagation(); toggle(); }} className="grid size-8 shrink-0 place-items-center rounded-full border border-[var(--s-line)]">
          {open || editing ? <Minus aria-hidden="true" className="size-4" /> : <Plus aria-hidden="true" className="size-4" />}
        </button>
      </div>
      {open || editing ? <Editable path={`items.${i}.answer`} as="p" className={cn(typeScale.lead, "pb-6 pr-12")} placeholder="Answer" multiline /> : null}
    </div>
  );
}

export function FaqBlock() {
  const { block } = useBlock();
  const items = list(block.props.items);
  const [open, setOpen] = useState<number | null>(0);
  const questions = (
    <div className="border-t border-[var(--s-line)]">
      {items.map((_, i) => <Question key={i} i={i} open={open === i} toggle={() => setOpen(open === i ? null : i)} />)}
    </div>
  );
  if (block.variant === "columns") {
    return (
      <Section>
        <Container className="grid gap-8 @3xl:grid-cols-[0.8fr_1.2fr] @3xl:gap-16">
          <div className="flex flex-col gap-4">
            <Editable path="eyebrow" as="p" className={typeScale.eyebrow} placeholder="Small line above" />
            <Editable path="title" as="h2" className={typeScale.h2} placeholder="Heading" />
            <Editable path="text" as="p" className={typeScale.lead} placeholder="A line of text" multiline />
            <div className="pt-2"><SiteButton labelPath="ctaLabel" linkPath="ctaLink" kind="secondary" /></div>
          </div>
          {questions}
        </Container>
      </Section>
    );
  }
  return (
    <Section>
      <Container>
        <SectionIntro center={block.style.align === "center"} />
        {questions}
        <div className="mt-8"><SiteButton labelPath="ctaLabel" linkPath="ctaLink" kind="secondary" /></div>
      </Container>
    </Section>
  );
}

export function CtaBlock() {
  const { block } = useBlock();
  const words = (center: boolean, light = false) => (
    <div className={cn("flex flex-col gap-4", center && "items-center text-center", light && "text-white [--s-heading:#fff] [--s-muted:rgb(255_255_255/0.86)] [--s-text:#fff] [--s-btn:#fff] [--s-btn-text:#111]")}>
      <Editable path="eyebrow" as="p" className={typeScale.eyebrow} placeholder="Small line above" />
      <Editable path="title" as="h2" className={typeScale.h2} placeholder="Heading" />
      <Editable path="text" as="p" className={cn(typeScale.lead, "max-w-[36rem]")} placeholder="A line of text" multiline />
      <div className={cn("flex flex-wrap gap-3 pt-2", center && "justify-center")}>
        <SiteButton labelPath="ctaLabel" linkPath="ctaLink" />
        <SiteButton labelPath="cta2Label" linkPath="cta2Link" kind="secondary" />
      </div>
    </div>
  );
  if (block.variant === "photo") {
    const overlay = num(block.props.overlay, 45) / 100;
    return (
      <Section className="flex min-h-[420px] items-center overflow-hidden">
        <EditableImage path="image" alt="" className="absolute inset-0" imgClassName="size-full object-cover" />
        <div aria-hidden="true" className="pointer-events-none absolute inset-0" style={{ background: `rgb(0 0 0 / ${overlay})` }} />
        <Container className="relative z-[1] py-16" width="regular">{words(true, true)}</Container>
      </Section>
    );
  }
  if (block.variant === "boxed") {
    return (
      <Section>
        <Container>
          <div className={cn("bg-[var(--s-card)] px-6 py-12 @3xl:px-16 @3xl:py-16", radiusClass)}>{words(true)}</div>
        </Container>
      </Section>
    );
  }
  return <Section><Container>{words(block.style.align === "center")}</Container></Section>;
}

export function DividerBlock() {
  const { block } = useBlock();
  const size = { s: "h-6", m: "h-12", l: "h-24" }[str(block.props.size)] ?? "h-12";
  return (
    <Section>
      <Container className={cn("flex items-center", size)}>
        {block.variant === "line" ? <hr className="w-full border-0 border-t border-[var(--s-line)]" /> : null}
      </Container>
    </Section>
  );
}

const sortLabels: [ProductSort, string][] = [["featured", "Featured"], ["price-asc", "Price, low to high"], ["price-desc", "Price, high to low"], ["rating", "Best rated"]];
const shopCols: Record<number, string> = { 2: "@3xl:grid-cols-2", 3: "@3xl:grid-cols-3", 4: "@3xl:grid-cols-3 @6xl:grid-cols-4", 5: "@3xl:grid-cols-3 @6xl:grid-cols-5" };

export function ShopCatalogBlock() {
  const { block } = useBlock();
  const { catalog, route } = useRender();
  const p = block.props;
  const [source, setSource] = useState(route.collectionId ?? "all");
  const [sort, setSort] = useState<ProductSort>("featured");
  const [maxPrice, setMaxPrice] = useState<number | null>(null);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const active = route.collectionId && source === "all" ? route.collectionId : source;
  const products = useMemo(() => productsFor(catalog, active, 500, sort).filter((product) => maxPrice === null || product.price <= maxPrice), [catalog, active, sort, maxPrice]);
  const shown = products.slice(0, num(p.perPage, 12));
  const options = cardOptions(p);
  const sources = [...specialSources.filter((s) => s.id === "all"), ...catalog.collections.map((c) => ({ id: c.id, title: c.title })), ...specialSources.filter((s) => s.id !== "all")];
  const bands = [[30000, "Under ₹30,000"], [60000, "Under ₹60,000"], [100000, "Under ₹1,00,000"]] as const;
  const sidebar = block.variant === "sidebar";
  const filters = p.showFilters !== false ? (
    <div className={cn("flex gap-8", sidebar ? "flex-col" : "flex-wrap items-start gap-x-10 gap-y-4")}>
      <fieldset className="flex flex-col gap-2.5">
        <legend className={cn(typeScale.eyebrow, "mb-2.5")}>Category</legend>
        <div className={cn("flex gap-2", sidebar ? "flex-col" : "flex-wrap")}>
          {sources.map((s) => (
            <button key={s.id} type="button" onClick={() => setSource(s.id)} aria-pressed={active === s.id}
              className={cn("text-left text-[14.5px] [font-family:var(--site-font-body)]", sidebar ? "hover:underline" : cn("border px-3.5 py-1.5", radiusClass), active === s.id ? "font-semibold" + (sidebar ? " underline" : " border-[var(--s-text)]") : "text-[var(--s-muted)]" + (sidebar ? "" : " border-[var(--s-line)]"))}>
              {s.title}
            </button>
          ))}
        </div>
      </fieldset>
      <fieldset className="flex flex-col gap-2.5">
        <legend className={cn(typeScale.eyebrow, "mb-2.5")}>Price</legend>
        <div className={cn("flex gap-2", sidebar ? "flex-col" : "flex-wrap")}>
          {[[null, "Any price"] as const, ...bands].map(([value, label]) => (
            <label key={label} className="flex items-center gap-2.5 text-[14.5px] [font-family:var(--site-font-body)]">
              <input type="radio" name={`price-${block.id}`} checked={maxPrice === value} onChange={() => setMaxPrice(value)} className="size-4 accent-[var(--s-btn)]" />
              {label}
            </label>
          ))}
        </div>
      </fieldset>
    </div>
  ) : null;
  return (
    <Section>
      <Container>
        <div className="mb-8 flex flex-col gap-3 border-b border-[var(--s-line)] pb-8">
          <Editable path="title" as="h1" className={typeScale.h2} placeholder="Shop heading" />
          <Editable path="text" as="p" className={typeScale.lead} placeholder="A line about the shop" multiline />
        </div>
        <div className={cn("grid gap-8", sidebar && filters && "@4xl:grid-cols-[13rem_1fr] @4xl:gap-12")}>
          {filters ? (
            <>
              <button type="button" onClick={() => setFiltersOpen((o) => !o)} className={cn("flex items-center gap-2 text-[14px] font-medium", sidebar ? "@4xl:hidden" : "hidden")} aria-expanded={filtersOpen}>
                <SlidersHorizontal aria-hidden="true" className="size-4" /> Filters
              </button>
              <aside className={cn(sidebar ? cn("@4xl:block", filtersOpen ? "block" : "hidden") : "block")}>{filters}</aside>
            </>
          ) : null}
          <div className="flex min-w-0 flex-col gap-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              {p.showCount !== false ? <p className={typeScale.small}>{products.length} {products.length === 1 ? "product" : "products"}</p> : <span />}
              {p.showSort !== false ? (
                <label className="flex items-center gap-2 text-[13.5px] [font-family:var(--site-font-body)]">
                  Sort by
                  <span className="relative">
                    <select value={sort} onChange={(e) => setSort(e.target.value as ProductSort)} className={cn("h-10 appearance-none border border-[var(--s-line)] bg-transparent pl-3 pr-9 text-[13.5px] text-[var(--s-text)]", radiusClass)}>
                      {sortLabels.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                    </select>
                    <ChevronDown aria-hidden="true" className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2" />
                  </span>
                </label>
              ) : null}
            </div>
            {shown.length ? (
              <div className={cn("grid grid-cols-2 gap-x-4 gap-y-9 @3xl:gap-x-6", shopCols[num(p.columns, 3)] ?? shopCols[3])}>
                {shown.map((product) => <ProductCard key={product.id} product={product} options={options} />)}
              </div>
            ) : <p className={cn(typeScale.lead, "py-16 text-center")}>No products match these filters.</p>}
            {products.length > shown.length ? <p className={cn(typeScale.small, "text-center")}>Showing {shown.length} of {products.length}</p> : null}
          </div>
        </div>
      </Container>
    </Section>
  );
}

export function ProductDetailBlock() {
  const { block } = useBlock();
  const { catalog, route, doc, mode, notify } = useRender();
  const p = block.props;
  const product = catalog.products.find((item) => item.id === (route.productId ?? p.previewProduct)) ?? catalog.products[0];
  const [image, setImage] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [tab, setTab] = useState<"details" | "care">("details");
  if (!product) return null;
  const collection = catalog.collections.find((c) => c.id === product.category);
  const promises = list(p.promises);
  const stacked = block.variant === "stacked";
  const gallery = stacked ? (
    <div className="grid gap-3 @3xl:grid-cols-2">
      {product.images.map((src, i) => <SiteImage key={src} src={src} alt={i === 0 ? product.title : ""} className={cn("aspect-[4/5] w-full object-cover", radiusClass)} eager={i === 0} />)}
    </div>
  ) : (
    <div className="flex flex-col gap-3 @3xl:flex-row-reverse">
      <SiteImage src={product.images[image] ?? product.images[0] ?? ""} alt={product.title} className={cn("aspect-[4/5] min-w-0 flex-1 object-cover", radiusClass)} eager />
      <div className="flex gap-3 @3xl:w-20 @3xl:flex-col">
        {product.images.map((src, i) => (
          <button key={src} type="button" aria-label={`Photo ${i + 1}`} aria-pressed={image === i} onClick={(e) => { e.stopPropagation(); setImage(i); }} className={cn("w-20 overflow-hidden border-2", radiusClass, image === i ? "border-[var(--s-text)]" : "border-transparent")}>
            <SiteImage src={src} alt="" className="aspect-square w-full object-cover" />
          </button>
        ))}
      </div>
    </div>
  );
  return (
    <Section>
      <Container>
        {p.showBreadcrumbs !== false ? (
          <nav aria-label="Breadcrumb" className="mb-6 flex flex-wrap items-center gap-2 text-[13px] text-[var(--s-muted)] [font-family:var(--site-font-body)]">
            <SiteLink link={`page:${doc.homepageId}`} className="no-underline hover:underline">Home</SiteLink><span aria-hidden="true">/</span>
            <SiteLink link="collection:all" className="no-underline hover:underline">Shop</SiteLink><span aria-hidden="true">/</span>
            {collection ? <><SiteLink link={`collection:${collection.id}`} className="no-underline hover:underline">{collection.title}</SiteLink><span aria-hidden="true">/</span></> : null}
            <span className="text-[var(--s-text)]">{product.title}</span>
          </nav>
        ) : null}
        <div className={cn("grid gap-10", !stacked && "@4xl:grid-cols-[1.2fr_1fr] @4xl:gap-14")}>
          {gallery}
          <div className={cn("flex flex-col gap-5", !stacked && "@4xl:sticky @4xl:top-28 @4xl:self-start", stacked && "mx-auto w-full max-w-[40rem]")}>
            <div className="flex items-start justify-between gap-4">
              <h1 className={typeScale.h2}>{product.title}</h1>
              {p.showWishlist !== false ? (
                <button type="button" aria-label="Save to wishlist" onClick={() => mode === "preview" && notify?.("Saved to your wishlist (sample)")} className="grid size-11 shrink-0 place-items-center rounded-full border border-[var(--s-line)]"><Heart aria-hidden="true" className="size-5" strokeWidth={1.5} /></button>
              ) : null}
            </div>
            {p.showRating !== false ? <span className="flex items-center gap-2 text-[13.5px] text-[var(--s-muted)]"><Stars value={product.rating} /> {product.rating} · {product.reviews} reviews</span> : null}
            <Price value={product.price} compareAt={product.compareAt} className="text-[22px]" />
            <p className={typeScale.lead}>{product.description}</p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              {p.showQuantity !== false ? (
                <div className={cn("flex h-12 items-center border border-[var(--s-line)]", radiusClass)}>
                  <button type="button" aria-label="One fewer" onClick={() => setQuantity((q) => Math.max(1, q - 1))} className="grid h-full w-11 place-items-center"><Minus aria-hidden="true" className="size-4" /></button>
                  <span className="w-8 text-center tabular-nums" aria-live="polite">{quantity}</span>
                  <button type="button" aria-label="One more" onClick={() => setQuantity((q) => Math.min(9, q + 1))} className="grid h-full w-11 place-items-center"><Plus aria-hidden="true" className="size-4" /></button>
                </div>
              ) : null}
              <button type="button" onClick={() => mode === "preview" && notify?.(`${quantity} × ${product.title} added to the cart (sample)`)} className={cn(buttonClass(doc.theme), "h-12 flex-1")}>
                <ShoppingBag aria-hidden="true" className="size-4" /> Add to cart
              </button>
            </div>
            {promises.length ? (
              <ul className="flex flex-col gap-2.5 border-y border-[var(--s-line)] py-5">
                {promises.map((promise, i) => (
                  <li key={i} className="flex items-center gap-3 text-[14px] [font-family:var(--site-font-body)]">
                    <SiteIcon name={str(promise.icon)} className="size-5 shrink-0" />
                    <Editable path={`promises.${i}.text`} placeholder="A promise" />
                  </li>
                ))}
              </ul>
            ) : null}
            {p.showDetails !== false ? (
              <div className="flex flex-col gap-3">
                <div role="tablist" aria-label="About this piece" className="flex gap-6 border-b border-[var(--s-line)]">
                  {(["details", "care"] as const).map((key) => (
                    <button key={key} type="button" role="tab" aria-selected={tab === key} onClick={() => setTab(key)} className={cn("-mb-px border-b-2 pb-2.5 text-[14px] font-medium capitalize", tab === key ? "border-[var(--s-text)]" : "border-transparent text-[var(--s-muted)]")}>{key === "details" ? "Details" : "Care"}</button>
                  ))}
                </div>
                <p className={typeScale.small}>{tab === "details" ? "Solid wood frame, hand-finished joinery, made to order in our workshop. Fabric and finish options are shown once the catalogue is connected." : "Dust with a soft dry cloth. Keep out of direct sunlight and away from heat. Blot spills at once; do not rub."}</p>
              </div>
            ) : null}
          </div>
        </div>
      </Container>
    </Section>
  );
}

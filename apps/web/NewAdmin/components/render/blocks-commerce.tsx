"use client";
/** Intro and shopping sections: hero, slideshow, products, featured product, categories and offers. */
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import { productsFor, sourceTitle, type ProductSort } from "@/NewAdmin/lib/catalog";
import { cn } from "@/NewAdmin/lib/cn";
import { CardOptions, ProductCard, cardOptions } from "./product-card";
import {
  Container, Editable, EditableImage, Price, Section, SectionIntro, SiteButton, SiteImage, SiteLink, Stars,
  buttonClass, radiusClass, typeScale, useBlock, useRender,
} from "./kit";

const heights: Record<string, string> = { auto: "", medium: "min-h-[420px] @3xl:min-h-[500px]", tall: "min-h-[520px] @3xl:min-h-[640px]", screen: "min-h-[86vh]" };
const num = (value: unknown, fallback: number) => (typeof value === "number" && Number.isFinite(value) ? value : fallback);
const str = (value: unknown) => (typeof value === "string" ? value : "");
const list = (value: unknown) => (Array.isArray(value) ? (value as Record<string, unknown>[]) : []);

function Buttons({ center, n = ["", "2"] }: { center?: boolean; n?: string[] }) {
  return (
    <div className={cn("flex flex-wrap gap-3", center && "justify-center")}>
      {n.map((suffix, i) => <SiteButton key={suffix} labelPath={`cta${suffix}Label`} linkPath={`cta${suffix}Link`} kind={i === 0 ? "primary" : "secondary"} />)}
    </div>
  );
}

function HeroWords({ center, large = true }: { center?: boolean; large?: boolean }) {
  return (
    <div className={cn("flex flex-col gap-5", center && "items-center text-center")}>
      <Editable path="eyebrow" as="p" className={typeScale.eyebrow} placeholder="Small line above" />
      <Editable path="title" as="h1" className={large ? typeScale.display : typeScale.h2} placeholder="Your big heading" />
      <Editable path="text" as="p" className={cn(typeScale.lead, "max-w-[36rem]")} placeholder="A sentence or two" multiline />
      <div className="pt-2"><Buttons center={center} /></div>
    </div>
  );
}

export function HeroBlock() {
  const { block } = useBlock();
  const p = block.props;
  const overlay = num(p.overlay, 40) / 100;
  const height = heights[str(p.height)] ?? "";
  const left = str(p.imageSide) === "left";
  if (block.variant === "cover" || block.variant === "centered") {
    const center = block.variant === "centered";
    return (
      <Section className={cn("flex overflow-hidden", height || "min-h-[520px]")}>
        <EditableImage path="image" alt={str(p.imageAlt)} className="absolute inset-0" imgClassName="size-full object-cover" eager />
        <div aria-hidden="true" className="pointer-events-none absolute inset-0" style={{ background: center ? `rgb(0 0 0 / ${overlay})` : `linear-gradient(90deg, rgb(0 0 0 / ${Math.min(0.9, overlay + 0.2)}) 0%, rgb(0 0 0 / ${overlay * 0.6}) 55%, rgb(0 0 0 / ${overlay * 0.25}) 100%)` }} />
        <Container className={cn("relative z-[1] flex py-16 @3xl:py-24", center ? "items-center justify-center" : "items-end")} width="regular">
          <div className={cn("max-w-[42rem] text-white [--s-heading:#fff] [--s-muted:rgb(255_255_255/0.86)] [--s-text:#fff]", center && "mx-auto")}>
            <HeroWords center={center} />
          </div>
        </Container>
      </Section>
    );
  }
  if (block.variant === "minimal") {
    return (
      <Section>
        <Container width="narrow" className="text-center"><HeroWords center /></Container>
      </Section>
    );
  }
  if (block.variant === "collage") {
    return (
      <Section>
        <Container className={cn("grid items-center gap-10 @3xl:grid-cols-2 @3xl:gap-16", height)}>
          <div className={cn(left && "@3xl:order-2")}><HeroWords /></div>
          <div className={cn("relative mx-auto w-full max-w-[34rem] pb-16 pr-12 @3xl:pb-20", left && "@3xl:order-1")}>
            <EditableImage path="image" alt={str(p.imageAlt)} className={cn("aspect-[4/5] overflow-hidden", radiusClass)} imgClassName="object-cover" eager />
            <EditableImage path="image2" alt="" className={cn("absolute bottom-0 right-0 aspect-square w-[48%] overflow-hidden border-[6px] border-[var(--s-bg)]", radiusClass)} imgClassName="object-cover" />
          </div>
        </Container>
      </Section>
    );
  }
  return (
    <Section>
      <Container className="grid items-center gap-8 @3xl:grid-cols-[1fr_1.05fr] @3xl:gap-14">
        <div className={cn("py-4", left && "@3xl:order-2")}><HeroWords /></div>
        <EditableImage path="image" alt={str(p.imageAlt)} className={cn("overflow-hidden", radiusClass, height || "min-h-[360px]", "aspect-[4/3] @3xl:aspect-auto", left && "@3xl:order-1")} imgClassName="absolute inset-0 object-cover" eager />
      </Container>
    </Section>
  );
}

export function SlideshowBlock() {
  const { block } = useBlock();
  const { mode } = useRender();
  const slides = list(block.props.slides);
  const [index, setIndex] = useState(0);
  const count = slides.length;
  const autoplay = block.props.autoplay === true && mode === "preview" && count > 1;
  useEffect(() => {
    if (!autoplay) return;
    const timer = setInterval(() => setIndex((i) => (i + 1) % count), num(block.props.interval, 6) * 1000);
    return () => clearInterval(timer);
  }, [autoplay, count, block.props.interval]);
  const current = Math.min(index, Math.max(0, count - 1));
  const overlay = num(block.props.overlay, 35) / 100;
  const framed = block.variant === "framed";
  const height = heights[str(block.props.height)] || heights.tall;
  return (
    <Section>
      <Container bleed={!framed} width={framed ? "regular" : "full"}>
        <div className={cn("relative overflow-hidden", height, framed && radiusClass)} aria-roledescription="carousel">
          {slides.map((slide, i) => (
            <div key={i} aria-hidden={i !== current} className={cn("absolute inset-0 flex transition-opacity duration-700", i === current ? "z-[1] opacity-100" : "pointer-events-none opacity-0")}>
              <EditableImage path={`slides.${i}.image`} alt={str(slide.title)} className="absolute inset-0" imgClassName="size-full object-cover" eager={i === 0} />
              <div aria-hidden="true" className="pointer-events-none absolute inset-0" style={{ background: `linear-gradient(90deg, rgb(0 0 0 / ${Math.min(0.9, overlay + 0.2)}), rgb(0 0 0 / ${overlay * 0.3}))` }} />
              <div className="relative z-[1] mx-auto flex w-full max-w-[80rem] items-end px-6 pb-16 pt-24 @3xl:px-14 @3xl:pb-20">
                <div className="flex max-w-[40rem] flex-col gap-4 text-white [--s-heading:#fff] [--s-muted:rgb(255_255_255/0.86)] [--s-text:#fff]">
                  <Editable path={`slides.${i}.eyebrow`} as="p" className={typeScale.eyebrow} placeholder="Small line above" />
                  <Editable path={`slides.${i}.title`} as="h2" className={typeScale.display} placeholder="Slide heading" />
                  <Editable path={`slides.${i}.text`} as="p" className={typeScale.lead} placeholder="A line of text" multiline />
                  <div className="pt-2"><SiteButton labelPath={`slides.${i}.ctaLabel`} linkPath={`slides.${i}.ctaLink`} /></div>
                </div>
              </div>
            </div>
          ))}
          {count > 1 ? (
            <div className="absolute bottom-5 right-5 z-[2] flex items-center gap-2 @3xl:bottom-8 @3xl:right-10">
              <button type="button" aria-label="Previous slide" onClick={(e) => { e.stopPropagation(); setIndex((current - 1 + count) % count); }} className="grid size-10 place-items-center rounded-full bg-white/90 text-neutral-900"><ArrowLeft className="size-4" aria-hidden="true" /></button>
              <span className="min-w-12 text-center text-[13px] text-white tabular-nums">{current + 1} / {count}</span>
              <button type="button" aria-label="Next slide" onClick={(e) => { e.stopPropagation(); setIndex((current + 1) % count); }} className="grid size-10 place-items-center rounded-full bg-white/90 text-neutral-900"><ArrowRight className="size-4" aria-hidden="true" /></button>
            </div>
          ) : null}
        </div>
      </Container>
    </Section>
  );
}

const gridCols: Record<number, string> = { 2: "@3xl:grid-cols-2", 3: "@3xl:grid-cols-3", 4: "@3xl:grid-cols-3 @5xl:grid-cols-4", 5: "@3xl:grid-cols-3 @5xl:grid-cols-5", 6: "@3xl:grid-cols-4 @5xl:grid-cols-6" };

function ViewAll() {
  const { block, selected } = useBlock();
  const { mode } = useRender();
  if (!block.props.ctaLabel && !(mode === "edit" && selected)) return null;
  return (
    <SiteLink link={str(block.props.ctaLink)} className="inline-flex shrink-0 items-center gap-1.5 border-b border-current pb-0.5 text-[14px] font-medium text-[var(--s-text)] no-underline">
      {mode === "edit" ? <Editable path="ctaLabel" placeholder="Link words" /> : str(block.props.ctaLabel)} <ArrowUpRight aria-hidden="true" className="size-4" />
    </SiteLink>
  );
}

function Rail({ children, label }: { children: React.ReactNode; label: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const scroll = (direction: number) => ref.current?.scrollBy({ left: direction * ref.current.clientWidth * 0.8, behavior: "smooth" });
  return (
    <div className="relative">
      <div ref={ref} role="list" aria-label={label} className="-mx-5 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-2 [scrollbar-width:none] @3xl:-mx-10 @3xl:gap-6 @3xl:px-10 @6xl:-mx-14 @6xl:px-14">{children}</div>
      <div className="mt-5 hidden justify-end gap-2 @3xl:flex">
        <button type="button" aria-label="Scroll back" onClick={() => scroll(-1)} className="grid size-10 place-items-center rounded-full border border-[var(--s-line)] text-[var(--s-text)] hover:border-[var(--s-text)]"><ArrowLeft className="size-4" aria-hidden="true" /></button>
        <button type="button" aria-label="Scroll on" onClick={() => scroll(1)} className="grid size-10 place-items-center rounded-full border border-[var(--s-line)] text-[var(--s-text)] hover:border-[var(--s-text)]"><ArrowRight className="size-4" aria-hidden="true" /></button>
      </div>
    </div>
  );
}

export function ProductGridBlock() {
  const { block } = useBlock();
  const { catalog } = useRender();
  const p = block.props;
  const products = productsFor(catalog, str(p.source) || "all", num(p.count, 8), (str(p.sort) || "featured") as ProductSort);
  const options = cardOptions(p);
  const empty = products.length === 0 ? <p className={typeScale.small}>No products in “{sourceTitle(catalog, str(p.source))}” yet.</p> : null;
  if (block.variant === "rail") {
    return (
      <Section>
        <Container>
          <SectionIntro aside={<ViewAll />} />
          {empty ?? <Rail label={str(p.title) || "Products"}>{products.map((product) => <div role="listitem" key={product.id} className="w-[68%] shrink-0 snap-start @xl:w-[42%] @3xl:w-[31%] @5xl:w-[23.5%]"><ProductCard product={product} options={options} /></div>)}</Rail>}
        </Container>
      </Section>
    );
  }
  if (block.variant === "feature") {
    return (
      <Section>
        <Container>
          <SectionIntro aside={<ViewAll />} />
          <div className="grid gap-6 @3xl:grid-cols-2">
            <SiteLink link={str(p.featureLink)} className={cn("relative block min-h-[380px] overflow-hidden", radiusClass)}>
              <EditableImage path="featureImage" alt={str(p.featureTitle)} className="absolute inset-0" imgClassName="size-full object-cover" />
              <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/55 to-transparent" />
              <Editable path="featureTitle" as="p" className="absolute bottom-6 left-6 right-6 text-[26px] font-[500] leading-tight text-white [font-family:var(--site-font-heading)]" placeholder="Words on the photo" />
            </SiteLink>
            <div className="grid grid-cols-2 gap-4 @3xl:gap-6">{products.slice(0, 4).map((product) => <ProductCard key={product.id} product={product} options={{ ...options, imageRatio: "square" }} />)}</div>
          </div>
        </Container>
      </Section>
    );
  }
  return (
    <Section>
      <Container>
        <SectionIntro aside={<ViewAll />} />
        {empty ?? <div className={cn("grid grid-cols-2 gap-x-4 gap-y-9 @3xl:gap-x-6", gridCols[num(p.columns, 4)] ?? gridCols[4])}>{products.map((product) => <ProductCard key={product.id} product={product} options={options} />)}</div>}
      </Container>
    </Section>
  );
}

export function FeaturedProductBlock() {
  const { block } = useBlock();
  const { catalog, doc } = useRender();
  const p = block.props;
  const product = catalog.products.find((item) => item.id === p.productId) ?? catalog.products[0];
  if (!product) return <Section><Container><p className={typeScale.small}>Choose a product in the panel.</p></Container></Section>;
  const words = (
    <div className="flex flex-col gap-4">
      <Editable path="eyebrow" as="p" className={typeScale.eyebrow} placeholder="Small line above" />
      <TitleOr fallback={product.title} />
      {p.showRating !== false ? <span className="flex items-center gap-2 text-[13px] text-[var(--s-muted)]"><Stars value={product.rating} /> {product.rating} · {product.reviews} reviews</span> : null}
      <TextOr fallback={product.description} />
      {p.showPrice !== false ? <Price value={product.price} compareAt={product.compareAt} className="text-[19px]" /> : null}
      <div className="pt-2">
        <SiteLink link={`product:${product.id}`} className={buttonClass(doc.theme)}>{str(p.ctaLabel) || "View the piece"}</SiteLink>
      </div>
    </div>
  );
  if (block.variant === "banner") {
    return (
      <Section className="flex min-h-[560px] items-end overflow-hidden">
        <EditableImage path="image" alt="" className="absolute inset-0" imgClassName="size-full object-cover" />
        <Container className="relative z-[1] py-10" width="regular">
          <div className={cn("max-w-[26rem] bg-[var(--site-base)] p-6 shadow-[0_20px_60px_-20px_rgb(0_0_0/0.45)] [--s-heading:var(--site-ink)] [--s-muted:color-mix(in_srgb,var(--site-ink)_72%,var(--site-base))] [--s-text:var(--site-ink)] @3xl:p-8", radiusClass)}>
            <SiteImage src={product.images[0] ?? ""} alt={product.title} className={cn("mb-5 aspect-[4/3] w-full object-cover", radiusClass)} />
            {words}
          </div>
        </Container>
      </Section>
    );
  }
  return (
    <Section>
      <Container className="grid items-center gap-10 @3xl:grid-cols-[1.15fr_1fr] @3xl:gap-16">
        <div className="grid grid-cols-[1fr_0.42fr] gap-3">
          <SiteImage src={product.images[0] ?? ""} alt={product.title} className={cn("aspect-[4/5] size-full object-cover", radiusClass)} />
          <SiteImage src={product.images[1] ?? product.images[0] ?? ""} alt="" className={cn("aspect-[2/5] size-full self-end object-cover", radiusClass)} />
        </div>
        {words}
      </Container>
    </Section>
  );
}
function TitleOr({ fallback }: { fallback: string }) {
  const { block } = useBlock();
  const { mode } = useRender();
  if (mode === "edit") return <Editable path="title" as="h2" className={typeScale.h2} placeholder={fallback} />;
  return <h2 className={typeScale.h2}>{str(block.props.title) || fallback}</h2>;
}
function TextOr({ fallback }: { fallback: string }) {
  const { block } = useBlock();
  const { mode } = useRender();
  if (mode === "edit") return <Editable path="text" as="p" className={typeScale.lead} placeholder={fallback} multiline />;
  return <p className={typeScale.lead}>{str(block.props.text) || fallback}</p>;
}

const tileCols: Record<number, string> = { 2: "@3xl:grid-cols-2", 3: "@3xl:grid-cols-3", 4: "@3xl:grid-cols-4", 5: "@3xl:grid-cols-5", 6: "@3xl:grid-cols-3 @5xl:grid-cols-6" };
export function CollectionTilesBlock() {
  const { block } = useBlock();
  const items = list(block.props.items);
  if (block.variant === "circles") {
    return (
      <Section>
        <Container>
          <SectionIntro />
          <div className="-mx-5 flex gap-5 overflow-x-auto px-5 pb-2 [scrollbar-width:none] @3xl:mx-0 @3xl:justify-center @3xl:gap-8 @3xl:px-0">
            {items.map((item, i) => (
              <SiteLink key={i} link={str(item.link)} className="group/tile flex w-[104px] shrink-0 flex-col items-center gap-3 text-center no-underline @3xl:w-[132px]">
                <EditableImage path={`items.${i}.image`} alt="" className="aspect-square w-full overflow-hidden rounded-full" imgClassName="object-cover transition-transform duration-500 group-hover/tile:scale-105" />
                <Editable path={`items.${i}.label`} className="text-[14px] font-medium text-[var(--s-heading)] [font-family:var(--site-font-heading)]" placeholder="Name" />
              </SiteLink>
            ))}
          </div>
        </Container>
      </Section>
    );
  }
  if (block.variant === "bento") {
    return (
      <Section>
        <Container>
          <SectionIntro />
          <div className="grid grid-cols-2 gap-3 @3xl:auto-rows-[220px] @3xl:grid-cols-4 @3xl:gap-5">
            {items.map((item, i) => (
              <SiteLink key={i} link={str(item.link)} className={cn("group/tile relative block min-h-[180px] overflow-hidden no-underline", radiusClass, i === 0 && "col-span-2 row-span-2 min-h-[300px]")}>
                <EditableImage path={`items.${i}.image`} alt="" className="absolute inset-0" imgClassName="size-full object-cover transition-transform duration-700 group-hover/tile:scale-105" />
                <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
                <Editable path={`items.${i}.label`} className={cn("absolute bottom-4 left-4 font-[500] text-white [font-family:var(--site-font-heading)]", i === 0 ? "text-[26px]" : "text-[17px]")} placeholder="Name" />
              </SiteLink>
            ))}
          </div>
        </Container>
      </Section>
    );
  }
  return (
    <Section>
      <Container>
        <SectionIntro />
        <div className={cn("grid grid-cols-2 gap-x-4 gap-y-7 @3xl:gap-x-6", tileCols[num(block.props.columns, 3)] ?? tileCols[3])}>
          {items.map((item, i) => (
            <SiteLink key={i} link={str(item.link)} className="group/tile flex flex-col gap-3 no-underline">
              <EditableImage path={`items.${i}.image`} alt="" className={cn("aspect-[4/5] overflow-hidden", radiusClass)} imgClassName="object-cover transition-transform duration-700 group-hover/tile:scale-[1.04]" />
              <span className="flex items-center justify-between gap-2">
                <Editable path={`items.${i}.label`} className="text-[16px] font-medium text-[var(--s-heading)] [font-family:var(--site-font-heading)] @3xl:text-[18px]" placeholder="Name" />
                <ArrowUpRight aria-hidden="true" className="size-4 shrink-0 text-[var(--s-muted)] transition-transform group-hover/tile:-translate-y-0.5 group-hover/tile:translate-x-0.5" />
              </span>
            </SiteLink>
          ))}
        </div>
      </Container>
    </Section>
  );
}

function useCountdown(endsAt: string, live: boolean) {
  const target = new Date(`${endsAt}T23:59:59`).getTime();
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!live) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [live]);
  const left = Math.max(0, Number.isFinite(target) ? target - now : 0);
  return { days: Math.floor(left / 86_400_000), hours: Math.floor(left / 3_600_000) % 24, minutes: Math.floor(left / 60_000) % 60, seconds: Math.floor(left / 1000) % 60, over: left === 0 };
}

export function PromoBlock() {
  const { block, selected } = useBlock();
  const { mode } = useRender();
  const p = block.props;
  const countdown = useCountdown(str(p.endsAt), mode === "preview" && block.variant === "countdown");
  const code = str(p.code);
  if (block.variant === "strip") {
    return (
      <Section>
        <Container className="flex flex-col items-center justify-center gap-3 text-center @3xl:flex-row @3xl:gap-6">
          <Editable path="eyebrow" as="p" className={typeScale.eyebrow} placeholder="Small line" />
          <Editable path="title" as="p" className="text-[18px] font-[500] text-[var(--s-heading)] [font-family:var(--site-font-heading)]" placeholder="The offer" />
          {code || (mode === "edit" && selected) ? <span className="border border-dashed border-current px-3 py-1 text-[13px] font-semibold tracking-[0.12em]">{mode === "edit" ? <Editable path="code" placeholder="CODE" /> : code}</span> : null}
          <SiteButton labelPath="ctaLabel" linkPath="ctaLink" kind="secondary" className="min-h-9 py-1.5" />
        </Container>
      </Section>
    );
  }
  if (block.variant === "split") {
    const offers = list(p.offers);
    return (
      <Section>
        <Container>
          <SectionIntro />
          <div className="grid gap-5 @3xl:grid-cols-2">
            {offers.map((offer, i) => (
              <div key={i} className={cn("relative flex min-h-[320px] items-end overflow-hidden @3xl:min-h-[400px]", radiusClass)}>
                <EditableImage path={`offers.${i}.image`} alt="" className="absolute inset-0" imgClassName="size-full object-cover" />
                <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/65 via-black/15 to-transparent" />
                <div className="relative z-[1] flex flex-col gap-3 p-6 text-white [--s-heading:#fff] [--s-muted:rgb(255_255_255/0.85)] [--s-text:#fff] [--s-btn:#fff] [--s-btn-text:#111] @3xl:p-8">
                  <Editable path={`offers.${i}.eyebrow`} as="p" className={typeScale.eyebrow} placeholder="Small line above" />
                  <Editable path={`offers.${i}.title`} as="h3" className="text-[24px] font-[500] leading-tight [font-family:var(--site-font-heading)] @3xl:text-[30px]" placeholder="Offer heading" />
                  <div className="pt-1"><SiteButton labelPath={`offers.${i}.ctaLabel`} linkPath={`offers.${i}.ctaLink`} /></div>
                </div>
              </div>
            ))}
          </div>
        </Container>
      </Section>
    );
  }
  if (block.variant === "countdown") {
    const units: [string, number][] = [["Days", countdown.days], ["Hours", countdown.hours], ["Minutes", countdown.minutes], ["Seconds", countdown.seconds]];
    return (
      <Section className="overflow-hidden">
        <Container className="grid items-center gap-10 @3xl:grid-cols-[1.1fr_1fr]">
          <div className="flex flex-col gap-4">
            <Editable path="eyebrow" as="p" className={typeScale.eyebrow} placeholder="Small line above" />
            <Editable path="title" as="h2" className={typeScale.h2} placeholder="Sale heading" />
            <Editable path="text" as="p" className={typeScale.lead} placeholder="What's on sale" multiline />
            {code || (mode === "edit" && selected) ? <p className="text-[14px]">Use code <span className="ml-1 border border-dashed border-current px-2.5 py-1 font-semibold tracking-[0.12em]">{mode === "edit" ? <Editable path="code" placeholder="CODE" /> : code}</span></p> : null}
            <div className="pt-2"><SiteButton labelPath="ctaLabel" linkPath="ctaLink" /></div>
          </div>
          <div className="flex flex-col gap-5">
            <div className="grid grid-cols-4 gap-2 @3xl:gap-3" role="timer" aria-label="Time left in the sale">
              {units.map(([label, value]) => (
                <div key={label} className={cn("flex flex-col items-center gap-1 border border-[var(--s-line)] py-4 @3xl:py-6", radiusClass)}>
                  <span className="text-[30px] font-[500] tabular-nums leading-none text-[var(--s-heading)] [font-family:var(--site-font-heading)] @3xl:text-[44px]">{String(value).padStart(2, "0")}</span>
                  <span className="text-[11px] uppercase tracking-[0.14em] text-[var(--s-muted)]">{label}</span>
                </div>
              ))}
            </div>
            <EditableImage path="image" alt="" className={cn("hidden aspect-[16/9] overflow-hidden @3xl:block", radiusClass)} imgClassName="object-cover" />
          </div>
        </Container>
      </Section>
    );
  }
  const overlay = num(p.overlay, 35) / 100;
  return (
    <Section>
      <Container>
        <div className={cn("relative flex min-h-[380px] items-center overflow-hidden @3xl:min-h-[460px]", radiusClass)}>
          <EditableImage path="image" alt="" className="absolute inset-0" imgClassName="size-full object-cover" />
          <div aria-hidden="true" className="pointer-events-none absolute inset-0" style={{ background: `linear-gradient(90deg, rgb(0 0 0 / ${Math.min(0.9, overlay + 0.25)}), rgb(0 0 0 / ${overlay * 0.2}))` }} />
          <div className="relative z-[1] flex max-w-[34rem] flex-col gap-4 p-7 text-white [--s-heading:#fff] [--s-muted:rgb(255_255_255/0.86)] [--s-text:#fff] [--s-btn:#fff] [--s-btn-text:#111] @3xl:p-14">
            <Editable path="eyebrow" as="p" className={typeScale.eyebrow} placeholder="Small line above" />
            <Editable path="title" as="h2" className={typeScale.h2} placeholder="Offer heading" />
            <Editable path="text" as="p" className={typeScale.lead} placeholder="The details" multiline />
            <div className="pt-2"><SiteButton labelPath="ctaLabel" linkPath="ctaLink" /></div>
          </div>
        </div>
      </Container>
    </Section>
  );
}

export type { CardOptions };

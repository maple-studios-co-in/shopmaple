"use client";
/** Story and trust sections: photo and text, features, steps, text, gallery, video and reviews. */
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Check, Instagram, Play, Quote } from "lucide-react";
import { cn } from "@/NewAdmin/lib/cn";
import {
  Container, Editable, EditableImage, Section, SectionIntro, SiteButton, SiteIcon, SiteImage, SiteLink, Stars,
  radiusClass, typeScale, useBlock, useMediaUrl, useRender,
} from "./kit";

const str = (value: unknown) => (typeof value === "string" ? value : "");
const num = (value: unknown, fallback: number) => (typeof value === "number" && Number.isFinite(value) ? value : fallback);
const list = (value: unknown) => (Array.isArray(value) ? (value as Record<string, unknown>[]) : []);
const cols: Record<number, string> = { 2: "@3xl:grid-cols-2", 3: "@3xl:grid-cols-3", 4: "@3xl:grid-cols-2 @5xl:grid-cols-4", 5: "@3xl:grid-cols-3 @5xl:grid-cols-5", 6: "@3xl:grid-cols-3 @5xl:grid-cols-6" };

export function ImageTextBlock() {
  const { block } = useBlock();
  const points = list(block.props.points);
  const words = (
    <div className="flex flex-col gap-4">
      <Editable path="eyebrow" as="p" className={typeScale.eyebrow} placeholder="Small line above" />
      <Editable path="title" as="h2" className={typeScale.h2} placeholder="Heading" />
      <Editable path="text" as="p" className={typeScale.lead} placeholder="Tell the story" multiline />
      {points.length > 0 ? (
        <ul className="mt-1 flex flex-col gap-2.5">
          {points.map((_, i) => (
            <li key={i} className="flex items-start gap-3 text-[15px] [font-family:var(--site-font-body)]">
              <Check aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-[var(--s-btn)]" strokeWidth={2} />
              <Editable path={`points.${i}.text`} placeholder="A point" />
            </li>
          ))}
        </ul>
      ) : null}
      <div className="pt-3"><SiteButton labelPath="ctaLabel" linkPath="ctaLink" /></div>
    </div>
  );
  if (block.variant === "overlap") {
    return (
      <Section>
        <Container>
          <div className="relative grid @3xl:grid-cols-12">
            <EditableImage path="image" alt={str(block.props.imageAlt)} className={cn("aspect-[4/3] overflow-hidden @3xl:col-span-8 @3xl:aspect-[16/10]", radiusClass)} imgClassName="object-cover" />
            <div className={cn("relative -mt-16 mx-4 bg-[var(--s-card)] p-7 shadow-[0_30px_80px_-30px_rgb(0_0_0/0.35)] @3xl:absolute @3xl:right-0 @3xl:top-1/2 @3xl:col-span-6 @3xl:m-0 @3xl:w-[46%] @3xl:-translate-y-1/2 @3xl:p-12", radiusClass)}>{words}</div>
          </div>
        </Container>
      </Section>
    );
  }
  const imageFirst = block.variant === "image-left";
  return (
    <Section>
      <Container className="grid items-center gap-10 @3xl:grid-cols-2 @3xl:gap-16">
        <EditableImage path="image" alt={str(block.props.imageAlt)} className={cn("aspect-[4/5] overflow-hidden @3xl:aspect-[5/6]", radiusClass, !imageFirst && "@3xl:order-2")} imgClassName="object-cover" />
        {words}
      </Container>
    </Section>
  );
}

export function FeaturesBlock() {
  const { block } = useBlock();
  const items = list(block.props.items);
  const columns = cols[num(block.props.columns, 4)] ?? cols[4];
  if (block.variant === "numbers") {
    return (
      <Section>
        <Container>
          <SectionIntro />
          <div className={cn("grid grid-cols-2 gap-x-6 gap-y-10", columns)}>
            {items.map((_, i) => (
              <div key={i} className="flex flex-col gap-2 border-t border-[var(--s-line)] pt-5">
                <Editable path={`items.${i}.title`} className="text-[40px] font-[500] leading-none tracking-[-0.02em] text-[var(--s-heading)] [font-family:var(--site-font-heading)] @3xl:text-[56px]" placeholder="25+" />
                <Editable path={`items.${i}.text`} className={typeScale.small} placeholder="What it counts" />
              </div>
            ))}
          </div>
        </Container>
      </Section>
    );
  }
  if (block.variant === "cards") {
    return (
      <Section>
        <Container>
          <SectionIntro />
          <div className={cn("grid gap-4 @xl:grid-cols-2 @3xl:gap-6", columns)}>
            {items.map((item, i) => (
              <div key={i} className={cn("flex flex-col gap-3 bg-[var(--s-card)] p-6 @3xl:p-8", radiusClass)}>
                <span className="grid size-11 place-items-center rounded-full bg-[color-mix(in_srgb,var(--s-btn)_14%,transparent)] text-[var(--s-text)]"><SiteIcon name={str(item.icon)} className="size-5" /></span>
                <Editable path={`items.${i}.title`} as="h3" className={typeScale.h3} placeholder="Heading" />
                <Editable path={`items.${i}.text`} as="p" className={typeScale.small} placeholder="A line about it" multiline />
              </div>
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
        <div className={cn("grid grid-cols-2 gap-x-5 gap-y-7", columns)}>
          {items.map((item, i) => (
            <div key={i} className="flex items-start gap-3.5">
              <SiteIcon name={str(item.icon)} className="mt-0.5 size-7 shrink-0 text-[var(--s-text)]" />
              <div className="flex flex-col gap-1">
                <Editable path={`items.${i}.title`} className="text-[15px] font-medium text-[var(--s-heading)] [font-family:var(--site-font-heading)]" placeholder="Heading" />
                <Editable path={`items.${i}.text`} className={typeScale.small} placeholder="A line about it" />
              </div>
            </div>
          ))}
        </div>
      </Container>
    </Section>
  );
}

export function StepsBlock() {
  const { block } = useBlock();
  const items = list(block.props.items);
  if (block.variant === "timeline") {
    return (
      <Section>
        <Container width="narrow">
          <SectionIntro center={false} />
          <ol className="relative ml-2 border-l border-[var(--s-line)]">
            {items.map((_, i) => (
              <li key={i} className="relative pb-10 pl-8 last:pb-0">
                <span aria-hidden="true" className="absolute -left-[7px] top-1.5 size-3.5 rounded-full border-2 border-[var(--s-bg)] bg-[var(--s-btn)]" />
                <Editable path={`items.${i}.title`} as="p" className="text-[22px] font-[500] text-[var(--s-heading)] [font-family:var(--site-font-heading)]" placeholder="Year" />
                <Editable path={`items.${i}.text`} as="p" className={cn(typeScale.lead, "mt-1")} placeholder="What happened" multiline />
              </li>
            ))}
          </ol>
        </Container>
      </Section>
    );
  }
  return (
    <Section>
      <Container>
        <SectionIntro />
        <ol className={cn("grid gap-8 @xl:grid-cols-2", items.length >= 4 ? "@5xl:grid-cols-4" : "@5xl:grid-cols-3")}>
          {items.map((_, i) => (
            <li key={i} className="flex flex-col gap-3">
              <span className="grid size-10 place-items-center rounded-full border border-[var(--s-text)] text-[14px] font-medium tabular-nums">{i + 1}</span>
              <Editable path={`items.${i}.title`} as="h3" className={typeScale.h3} placeholder="Step" />
              <Editable path={`items.${i}.text`} as="p" className={typeScale.small} placeholder="What happens" multiline />
            </li>
          ))}
        </ol>
      </Container>
    </Section>
  );
}

export function RichTextBlock() {
  const { block } = useBlock();
  if (block.variant === "quote") {
    return (
      <Section>
        <Container width="narrow" className="flex flex-col items-center gap-6 text-center">
          <Quote aria-hidden="true" className="size-9 text-[var(--s-muted)]" strokeWidth={1.25} />
          <Editable path="title" as="blockquote" className="text-[24px] font-[400] italic leading-[1.35] text-[var(--s-heading)] [font-family:var(--site-font-heading)] @3xl:text-[32px]" placeholder="A quote" multiline />
          <Editable path="author" as="p" className={typeScale.eyebrow} placeholder="Who said it" />
          <SiteButton labelPath="ctaLabel" linkPath="ctaLink" kind="secondary" />
        </Container>
      </Section>
    );
  }
  if (block.variant === "split") {
    return (
      <Section>
        <Container className="grid gap-6 @3xl:grid-cols-[0.8fr_1.2fr] @3xl:gap-16">
          <div className="flex flex-col gap-3">
            <Editable path="eyebrow" as="p" className={typeScale.eyebrow} placeholder="Small line above" />
            <Editable path="title" as="h2" className={typeScale.h2} placeholder="Heading" />
          </div>
          <div className="flex flex-col gap-5">
            <Editable path="text" as="p" className={cn(typeScale.body, "text-[16px] @3xl:text-[17px]")} placeholder="Your text" multiline />
            <div><SiteButton labelPath="ctaLabel" linkPath="ctaLink" /></div>
          </div>
        </Container>
      </Section>
    );
  }
  const center = block.style.align === "center";
  return (
    <Section>
      <Container className={cn("flex flex-col gap-4", center && "items-center text-center")}>
        <Editable path="eyebrow" as="p" className={typeScale.eyebrow} placeholder="Small line above" />
        <Editable path="title" as="h2" className={typeScale.h2} placeholder="Heading" />
        <Editable path="text" as="p" className={cn(typeScale.lead, "max-w-[40rem]")} placeholder="Your text" multiline />
        <div className="pt-2"><SiteButton labelPath="ctaLabel" linkPath="ctaLink" /></div>
      </Container>
    </Section>
  );
}

export function GalleryBlock() {
  const { block } = useBlock();
  const images = list(block.props.images);
  if (block.variant === "instagram") {
    return (
      <Section>
        <Container width="full">
          <SectionIntro aside={
            <SiteLink link={str(block.props.ctaLink)} className="inline-flex items-center gap-2 text-[14px] font-medium text-[var(--s-text)] no-underline">
              <Instagram aria-hidden="true" className="size-4" /> <Editable path="handle" placeholder="@yourstore" />
            </SiteLink>
          } />
          <div className="grid grid-cols-3 gap-1.5 @3xl:grid-cols-6 @3xl:gap-2.5">
            {images.slice(0, 12).map((image, i) => (
              <SiteLink key={i} link={str(image.link) || str(block.props.ctaLink)} className="group/ig relative block aspect-square overflow-hidden">
                <EditableImage path={`images.${i}.image`} alt={str(image.alt)} className="absolute inset-0" imgClassName="size-full object-cover transition-transform duration-500 group-hover/ig:scale-105" />
              </SiteLink>
            ))}
          </div>
          <div className="mt-8 flex justify-center"><SiteButton labelPath="ctaLabel" linkPath="ctaLink" kind="secondary" /></div>
        </Container>
      </Section>
    );
  }
  if (block.variant === "mosaic") {
    return (
      <Section>
        <Container>
          <SectionIntro />
          <div className="columns-2 gap-3 @3xl:columns-3 @3xl:gap-5">
            {images.map((image, i) => (
              <EditableImage key={i} path={`images.${i}.image`} alt={str(image.alt)} className={cn("mb-3 break-inside-avoid overflow-hidden @3xl:mb-5", radiusClass, i % 3 === 0 ? "aspect-[3/4]" : i % 3 === 1 ? "aspect-square" : "aspect-[4/5]")} imgClassName="object-cover" />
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
        <div className={cn("grid grid-cols-2 gap-3 @3xl:gap-5", cols[num(block.props.columns, 3)] ?? cols[3])}>
          {images.map((image, i) => (
            <EditableImage key={i} path={`images.${i}.image`} alt={str(image.alt)} className={cn("aspect-[4/5] overflow-hidden", radiusClass)} imgClassName="object-cover" />
          ))}
        </div>
      </Container>
    </Section>
  );
}

function Film({ className }: { className?: string }) {
  const { block } = useBlock();
  const { mode, pickMedia } = useRender();
  const src = useMediaUrl(str(block.props.src));
  const poster = useMediaUrl(str(block.props.poster));
  const ref = useRef<HTMLVideoElement>(null);
  const autoplay = block.props.autoplay === true && mode === "preview";
  const [playing, setPlaying] = useState(autoplay);
  useEffect(() => { if (autoplay) ref.current?.play().catch(() => setPlaying(false)); }, [autoplay, src]);
  return (
    <div className={cn("relative overflow-hidden bg-black", className)}>
      {src ? <video ref={ref} src={src} poster={poster || undefined} muted loop playsInline preload="metadata" className="absolute inset-0 size-full object-cover" onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} /> : null}
      {!playing && mode !== "edit" ? (
        <button type="button" aria-label="Play the film" onClick={() => ref.current?.play()} className="absolute left-1/2 top-1/2 grid size-16 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-neutral-900"><Play aria-hidden="true" className="ml-1 size-6" /></button>
      ) : null}
      {mode === "edit" && pickMedia ? (
        <button type="button" onClick={(e) => { e.stopPropagation(); pickMedia(block.id, "src", "video"); }} className="absolute bottom-3 right-3 z-[2] rounded-full bg-white/95 px-3 py-1.5 text-[12.5px] font-medium text-neutral-900 shadow-md">Change film</button>
      ) : null}
    </div>
  );
}

export function VideoBlock() {
  const { block } = useBlock();
  if (block.variant === "framed") {
    return (
      <Section>
        <Container className="grid items-center gap-10 @3xl:grid-cols-[1.3fr_1fr] @3xl:gap-14">
          <Film className={cn("aspect-video", radiusClass)} />
          <div className="flex flex-col gap-4">
            <Editable path="title" as="h2" className={typeScale.h2} placeholder="Heading" />
            <Editable path="text" as="p" className={typeScale.lead} placeholder="A line about the film" multiline />
            <div className="pt-2"><SiteButton labelPath="ctaLabel" linkPath="ctaLink" /></div>
          </div>
        </Container>
      </Section>
    );
  }
  return (
    <Section className="relative flex min-h-[520px] items-end overflow-hidden @3xl:min-h-[640px]">
      <Film className="absolute inset-0" />
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent" />
      <Container className="relative z-[1] pb-14 @3xl:pb-20" width="regular">
        <div className="flex max-w-[38rem] flex-col gap-4 text-white [--s-heading:#fff] [--s-muted:rgb(255_255_255/0.86)] [--s-text:#fff] [--s-btn:#fff] [--s-btn-text:#111]">
          <Editable path="title" as="h2" className={typeScale.display} placeholder="Heading" />
          <Editable path="text" as="p" className={typeScale.lead} placeholder="A line about the film" multiline />
          <div className="pt-2"><SiteButton labelPath="ctaLabel" linkPath="ctaLink" /></div>
        </div>
      </Container>
    </Section>
  );
}

function ReviewCard({ i, large }: { i: number; large?: boolean }) {
  const { block } = useBlock();
  const item = list(block.props.items)[i] ?? {};
  return (
    <figure className={cn("flex h-full flex-col gap-4 bg-[var(--s-card)] p-6 @3xl:p-7", radiusClass, large && "items-center bg-transparent p-0 text-center @3xl:p-0")}>
      {block.props.showRating !== false ? <Stars value={num(item.rating, 5)} className="text-[var(--s-text)]" /> : null}
      <blockquote className={cn("flex-1", large ? "text-[22px] leading-[1.4] [font-family:var(--site-font-heading)] @3xl:text-[30px]" : "text-[15.5px] leading-[1.6] [font-family:var(--site-font-body)]")}>
        <Editable path={`items.${i}.quote`} placeholder="The review" multiline />
      </blockquote>
      <figcaption className="flex items-center gap-3">
        {item.image ? <SiteImage src={str(item.image)} alt="" className="size-10 rounded-full object-cover" /> : null}
        <span className="flex flex-col text-left">
          <Editable path={`items.${i}.name`} className="text-[14px] font-medium" placeholder="Name" />
          <Editable path={`items.${i}.place`} className={typeScale.small} placeholder="City" />
        </span>
      </figcaption>
    </figure>
  );
}

export function TestimonialsBlock() {
  const { block } = useBlock();
  const items = list(block.props.items);
  const [index, setIndex] = useState(0);
  if (block.variant === "spotlight") {
    const current = Math.min(index, Math.max(0, items.length - 1));
    return (
      <Section>
        <Container width="narrow" className="flex flex-col items-center gap-8">
          <SectionIntro center />
          {items.length ? <ReviewCard key={current} i={current} large /> : null}
          {items.length > 1 ? (
            <div className="flex items-center gap-3">
              <button type="button" aria-label="Previous review" onClick={(e) => { e.stopPropagation(); setIndex((current - 1 + items.length) % items.length); }} className="grid size-10 place-items-center rounded-full border border-[var(--s-line)]"><ArrowLeft aria-hidden="true" className="size-4" /></button>
              <span className="text-[13px] tabular-nums text-[var(--s-muted)]">{current + 1} / {items.length}</span>
              <button type="button" aria-label="Next review" onClick={(e) => { e.stopPropagation(); setIndex((current + 1) % items.length); }} className="grid size-10 place-items-center rounded-full border border-[var(--s-line)]"><ArrowRight aria-hidden="true" className="size-4" /></button>
            </div>
          ) : null}
        </Container>
      </Section>
    );
  }
  if (block.variant === "wall") {
    return (
      <Section>
        <Container>
          <SectionIntro />
          <div className="columns-1 gap-5 @xl:columns-2 @5xl:columns-3">
            {items.map((_, i) => <div key={i} className="mb-5 break-inside-avoid"><ReviewCard i={i} /></div>)}
          </div>
        </Container>
      </Section>
    );
  }
  return (
    <Section>
      <Container>
        <SectionIntro />
        <div className={cn("grid gap-5 @xl:grid-cols-2", items.length >= 4 ? "@5xl:grid-cols-4" : "@5xl:grid-cols-3")}>
          {items.map((_, i) => <ReviewCard key={i} i={i} />)}
        </div>
      </Container>
    </Section>
  );
}

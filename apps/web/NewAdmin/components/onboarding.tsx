"use client";
/**
 * Setting up the store, in three steps with the store taking shape beside them: a name (and a logo, if there is
 * one), colours (named palettes, palettes from the logo, or the owner's own), and the pages it should start with.
 * Odoo's setup also asks for the type of website and a theme; here those are fixed (an online store, Maple's theme).
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Check, ImagePlus, Loader2, Sparkles, Store, X } from "lucide-react";
import { palettesFromColors } from "@/NewAdmin/lib/color";
import { imageColors, prepareImage, type MediaStore } from "@/NewAdmin/lib/media";
import type { SiteDoc } from "@/NewAdmin/lib/model";
import { palettePresets, type Palette, type PaletteColors } from "@/NewAdmin/lib/palettes";
import { sampleCatalog } from "@/NewAdmin/lib/catalog";
import { createSiteFromSetup, featureChoices, pageChoices, type SetupAnswers } from "@/NewAdmin/lib/setup";
import { Button } from "@/NewAdmin/components/ui/button";
import { Input } from "@/NewAdmin/components/ui/input";
import { NativeCheckbox } from "@/NewAdmin/components/ui/native-checkbox";
import { cn } from "@/NewAdmin/lib/cn";
import { Announcement, BlockView, SiteHeader, SiteRoot, useSiteFonts } from "./render/site";
import { useMediaUrl } from "./render/kit";
import { ColorEditor, ContrastCheck, PaletteGrid } from "./editor/palette-picker";

type Step = "welcome" | "name" | "colors" | "pages" | "building";
const steps: { id: Step; label: string }[] = [{ id: "name", label: "Your store" }, { id: "colors", label: "Colours" }, { id: "pages", label: "Pages" }];

/** The homepage's first sections, drawn as the owner answers. */
function LivePreview({ doc, media }: { doc: SiteDoc; media: MediaStore }) {
  useSiteFonts(doc);
  const home = doc.pages[0]!;
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(720);
  useEffect(() => {
    const element = box.current;
    if (!element || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(([entry]) => setWidth(entry?.contentRect.width ?? 720));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  const scale = width / 1280;
  return (
    <div ref={box} data-setup-preview className="relative h-full w-full overflow-hidden rounded-[14px] bg-white shadow-[0_30px_80px_-30px_rgb(0_0_0/0.5)] ring-1 ring-black/10">
      <div className="flex h-8 items-center gap-1.5 border-b border-black/5 bg-[#f3f2ef] px-3">
        {["#ff5f57", "#febc2e", "#28c840"].map((c) => <span key={c} className="size-2.5 rounded-full" style={{ background: c }} />)}
        <span className="mx-auto rounded-md bg-white px-3 py-0.5 text-[11px] text-neutral-500">yourstore.com</span>
      </div>
      <div aria-hidden="true" inert className="pointer-events-none absolute left-0 top-8" style={{ width: 1280, transform: `scale(${scale})`, transformOrigin: "top left" }}>
        <SiteRoot ctx={{ doc, catalog: sampleCatalog, mode: "thumbnail", route: { pageId: home.id }, media, navigate: () => {} }}>
          <Announcement />
          <SiteHeader />
          {home.blocks.slice(0, 4).map((block) => <BlockView key={block.id} block={block} />)}
        </SiteRoot>
      </div>
    </div>
  );
}

function LogoDrop({ logo, media, onChange, onColors }: { logo: string; media: MediaStore; onChange: (ref: string) => void; onColors: (palettes: Palette[]) => void }) {
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const url = useMediaUrl(logo);
  useEffect(() => {
    if (!url) { onColors([]); return; }
    let live = true;
    imageColors(url).then((colors) => { if (live) onColors(palettesFromColors(colors)); }).catch(() => { if (live) onColors([]); });
    return () => { live = false; };
  }, [url]); // eslint-disable-line react-hooks/exhaustive-deps
  const take = async (file: File | undefined) => {
    if (!file || !file.type.startsWith("image/")) return;
    setBusy(true);
    onChange(await media.put(await prepareImage(file), file.name));
    setBusy(false);
  };
  return (
    <div onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); take(event.dataTransfer.files[0]); }}
      className="flex items-center gap-4 rounded-[12px] border border-dashed border-[var(--admin-line)] bg-card p-4">
      <div className="grid h-16 w-28 shrink-0 place-items-center overflow-hidden rounded-md bg-[var(--admin-surface-sunken)]">
        {/* eslint-disable-next-line @next/next/no-img-element -- object URL of the upload */}
        {busy ? <Loader2 aria-hidden="true" className="size-5 animate-spin" /> : url ? <img src={url} alt="Your logo" className="max-h-14 max-w-[104px] object-contain" /> : <ImagePlus aria-hidden="true" className="size-6 text-[var(--admin-text-muted)]" />}
      </div>
      <div className="flex flex-col gap-1">
        <p className="text-[13.5px] font-medium">{url ? "Logo added" : "Have a logo? (optional)"}</p>
        <p className="text-[12.5px] text-[var(--admin-text-muted)]">{url ? "We'll suggest colours from it in the next step." : "Drop it here. We'll suggest colours that match it."}</p>
        <div className="flex gap-3">
          <button type="button" onClick={() => input.current?.click()} className="text-[12.5px] font-medium text-[var(--admin-accent)] hover:underline">{url ? "Change" : "Choose a file"}</button>
          {url ? <button type="button" onClick={() => onChange("")} className="text-[12.5px] text-[var(--admin-text-muted)] hover:underline">Remove</button> : null}
        </div>
        <input ref={input} type="file" accept="image/*" className="sr-only" tabIndex={-1} aria-hidden="true" onChange={(event) => { take(event.target.files?.[0]); event.target.value = ""; }} />
      </div>
    </div>
  );
}

export function Onboarding({ media, onDone, buildDelayMs, onCancel }: { media: MediaStore; onDone: (doc: SiteDoc) => void; buildDelayMs: number; onCancel?: () => void }) {
  const [step, setStep] = useState<Step>("welcome");
  const [name, setName] = useState("");
  const [tagline, setTagline] = useState("");
  const [logo, setLogo] = useState("");
  const [logoPalettes, setLogoPalettes] = useState<Palette[]>([]);
  const [palette, setPalette] = useState<{ id: string; colors: PaletteColors }>({ id: palettePresets[0]!.id, colors: palettePresets[0]!.colors });
  const [customising, setCustomising] = useState(false);
  const [pages, setPages] = useState(() => pageChoices.filter((c) => c.suggested).map((c) => c.id as string));
  const [features, setFeatures] = useState(() => Object.fromEntries(featureChoices.map((f) => [f.id, f.suggested])) as SetupAnswers["features"]);
  const [built, setBuilt] = useState(0);
  const nameInput = useRef<HTMLInputElement>(null);
  const answers: SetupAnswers = { storeName: name.trim() || "Your store", tagline, logo, paletteId: palette.id, paletteColors: palette.colors, pages, features };
  const previewDoc = useMemo(() => createSiteFromSetup(answers), [answers.storeName, tagline, logo, palette, pages.join(), features.announcement, features.newsletter, features.whatsapp]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (step === "name") nameInput.current?.focus(); }, [step]);

  const build = () => {
    setStep("building");
    const tasks = 4;
    if (buildDelayMs <= 0) { onDone(createSiteFromSetup({ ...answers, storeName: name.trim() || "My store" })); return; }
    for (let i = 1; i <= tasks; i++) setTimeout(() => setBuilt(i), (buildDelayMs / (tasks + 1)) * i);
    setTimeout(() => onDone(createSiteFromSetup({ ...answers, storeName: name.trim() || "My store" })), buildDelayMs);
  };

  if (step === "welcome") {
    return (
      <div className="grid min-h-dvh place-items-center bg-[var(--admin-canvas)] p-6">
        <div className="flex max-w-[560px] flex-col items-center gap-6 text-center">
          <span aria-hidden="true" className="grid size-14 place-items-center rounded-[16px] bg-[var(--admin-accent)] text-white"><Store className="size-7" /></span>
          <div className="flex flex-col gap-3">
            <h1 className="font-display text-[40px] leading-[1.05]">Let's build your online store</h1>
            <p className="text-[15px] leading-relaxed text-[var(--admin-text-muted)]">Three quick steps: your store's name, its colours and its pages. You'll see it take shape as you go, and you can change everything later.</p>
          </div>
          <ol className="flex flex-wrap justify-center gap-2 text-[13px]">
            {steps.map((s, i) => <li key={s.id} className="rounded-full bg-card px-3 py-1.5 shadow-[var(--admin-shadow-s)]">{i + 1}. {s.label}</li>)}
          </ol>
          <div className="flex gap-3">
            <Button type="button" size="lg" onClick={() => setStep("name")}>Get started <ArrowRight aria-hidden="true" /></Button>
            {onCancel ? <Button type="button" size="lg" variant="outline" onClick={onCancel}>Back to my store</Button> : null}
          </div>
          <p className="text-[12px] text-[var(--admin-text-muted)]">Takes about two minutes. Nothing goes online until you publish.</p>
        </div>
      </div>
    );
  }

  if (step === "building") {
    const tasks = ["Applying your colours", `Creating ${3 + pages.length} pages`, "Adding sample products", "Setting up your menu"];
    return (
      <div className="grid min-h-dvh place-items-center bg-[var(--admin-canvas)] p-6">
        <div className="flex w-full max-w-[420px] flex-col gap-6">
          <h1 className="flex items-center gap-3 text-[24px] font-semibold"><Sparkles aria-hidden="true" className="size-6 text-[var(--admin-accent)]" /> Building {name.trim() || "your store"}…</h1>
          <ul className="flex flex-col gap-3" aria-live="polite">
            {tasks.map((task, i) => (
              <li key={task} className="flex items-center gap-3 text-[14.5px]">
                <span className={cn("grid size-6 place-items-center rounded-full", built > i ? "bg-[var(--admin-success)] text-white" : "bg-[var(--admin-surface-sunken)]")}>
                  {built > i ? <Check aria-hidden="true" className="size-3.5" /> : <Loader2 aria-hidden="true" className="size-3.5 animate-spin text-[var(--admin-text-muted)]" />}
                </span>
                <span className={cn(built > i ? "text-[var(--admin-ink)]" : "text-[var(--admin-text-muted)]")}>{task}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    );
  }

  const index = steps.findIndex((s) => s.id === step);
  const next = () => setStep(steps[index + 1]?.id ?? "pages");
  const back = () => (index === 0 ? setStep("welcome") : setStep(steps[index - 1]!.id));
  return (
    <div className="grid min-h-dvh bg-[var(--admin-canvas)] lg:grid-cols-[minmax(420px,520px)_1fr]">
      <section className="flex min-h-dvh flex-col border-r border-[var(--admin-line-medium)] bg-[var(--admin-surface)]">
        <div className="flex items-center justify-between px-8 pt-7">
          <ol aria-label="Steps" className="flex items-center gap-2">
            {steps.map((s, i) => (
              <li key={s.id} className="flex items-center gap-2">
                <span aria-current={s.id === step ? "step" : undefined} className={cn("flex items-center gap-1.5 text-[12.5px] font-medium", i <= index ? "text-[var(--admin-ink)]" : "text-[var(--admin-text-muted)]")}>
                  <span className={cn("grid size-5 place-items-center rounded-full text-[11px]", i < index ? "bg-[var(--admin-success)] text-white" : i === index ? "bg-[var(--admin-accent)] text-white" : "bg-[var(--admin-surface-sunken)]")}>{i < index ? <Check aria-hidden="true" className="size-3" /> : i + 1}</span>
                  {s.label}
                </span>
                {i < steps.length - 1 ? <span aria-hidden="true" className="h-px w-5 bg-[var(--admin-line-medium)]" /> : null}
              </li>
            ))}
          </ol>
          {onCancel ? <button type="button" aria-label="Leave the setup" onClick={onCancel} className="grid size-8 place-items-center rounded-md hover:bg-[var(--admin-neutral-bg)]"><X aria-hidden="true" className="size-4" /></button> : null}
        </div>
        <form onSubmit={(event) => { event.preventDefault(); if (step === "pages") build(); else next(); }} className="flex flex-1 flex-col gap-6 overflow-y-auto px-8 py-8">
          {step === "name" ? (
            <>
              <div className="flex flex-col gap-2">
                <h1 className="font-display text-[30px] leading-tight">What's your store called?</h1>
                <p className="text-[14px] text-[var(--admin-text-muted)]">It goes in the header, the footer and the browser tab.</p>
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="store-name" className="text-[13px] font-medium">Store name</label>
                <Input ref={nameInput} id="store-name" value={name} maxLength={60} placeholder="e.g. Oak & Thread" onChange={(event) => setName(event.target.value)} className="h-11 text-[15px]" autoComplete="organization" />
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="store-tagline" className="text-[13px] font-medium">A line about it <span className="font-normal text-[var(--admin-text-muted)]">(optional)</span></label>
                <Input id="store-tagline" value={tagline} maxLength={120} placeholder="e.g. Furniture made by hand, to last" onChange={(event) => setTagline(event.target.value)} className="h-11 text-[15px]" />
              </div>
              <LogoDrop logo={logo} media={media} onChange={setLogo} onColors={setLogoPalettes} />
            </>
          ) : null}
          {step === "colors" ? (
            <>
              <div className="flex flex-col gap-2">
                <h1 className="font-display text-[30px] leading-tight">Pick your colours</h1>
                <p className="text-[14px] text-[var(--admin-text-muted)]">Every section, button and link uses these five colours. Text colours are chosen for you so everything stays easy to read.</p>
              </div>
              <PaletteGrid value={palette} extra={logoPalettes} columns={3} onSelect={(p) => { setPalette({ id: p.id, colors: p.colors }); setCustomising(false); }} />
              <div className="flex flex-col gap-3 rounded-[10px] border border-[var(--admin-line-medium)] bg-card p-4">
                <button type="button" onClick={() => setCustomising((c) => !c)} aria-expanded={customising} className="self-start text-[13px] font-medium text-[var(--admin-accent)] hover:underline">{customising ? "Hide my own colours" : "Or choose my own colours"}</button>
                {customising ? <ColorEditor colors={palette.colors} onChange={(colors) => setPalette({ id: "custom", colors })} /> : null}
                <ContrastCheck colors={palette.colors} onFix={(colors) => setPalette({ id: "custom", colors })} />
              </div>
            </>
          ) : null}
          {step === "pages" ? (
            <>
              <div className="flex flex-col gap-2">
                <h1 className="font-display text-[30px] leading-tight">Choose your pages</h1>
                <p className="text-[14px] text-[var(--admin-text-muted)]">Home, Shop and the product page are always included. Each page comes filled in, ready for your words.</p>
              </div>
              <fieldset className="flex flex-col gap-2">
                <legend className="mb-2 text-[12px] font-semibold uppercase tracking-[0.1em] text-[var(--admin-text-muted)]">Pages</legend>
                {pageChoices.map((choice) => (
                  <label key={choice.id} className="flex cursor-pointer items-start gap-3 rounded-[10px] border border-[var(--admin-line-medium)] bg-card p-3.5 has-[:checked]:border-[var(--admin-accent)]">
                    <NativeCheckbox className="mt-0.5" checked={pages.includes(choice.id)} onChange={(event) => setPages((current) => event.target.checked ? [...current, choice.id] : current.filter((id) => id !== choice.id))} />
                    <span className="flex flex-col"><span className="text-[13.5px] font-medium">{choice.label}</span><span className="text-[12.5px] text-[var(--admin-text-muted)]">{choice.description}</span></span>
                  </label>
                ))}
              </fieldset>
              <fieldset className="flex flex-col gap-2">
                <legend className="mb-2 text-[12px] font-semibold uppercase tracking-[0.1em] text-[var(--admin-text-muted)]">Extras</legend>
                {featureChoices.map((feature) => (
                  <label key={feature.id} className="flex cursor-pointer items-start gap-3 rounded-[10px] border border-[var(--admin-line-medium)] bg-card p-3.5 has-[:checked]:border-[var(--admin-accent)]">
                    <NativeCheckbox className="mt-0.5" checked={features[feature.id]} onChange={(event) => setFeatures((current) => ({ ...current, [feature.id]: event.target.checked }))} />
                    <span className="flex flex-col"><span className="text-[13.5px] font-medium">{feature.label}</span><span className="text-[12.5px] text-[var(--admin-text-muted)]">{feature.description}</span></span>
                  </label>
                ))}
              </fieldset>
            </>
          ) : null}
          <div className="mt-auto flex items-center justify-between gap-3 pt-4">
            <Button type="button" variant="ghost" onClick={back}><ArrowLeft aria-hidden="true" /> Back</Button>
            {step === "pages"
              ? <Button type="submit" size="lg"><Sparkles aria-hidden="true" /> Build my store</Button>
              : <Button type="submit" size="lg">Continue <ArrowRight aria-hidden="true" /></Button>}
          </div>
        </form>
      </section>
      {/* Beside the form on wide screens, under it on narrow ones. */}
      <section aria-label="Preview of your store" className="flex min-w-0 flex-col gap-4 p-4 lg:sticky lg:top-0 lg:h-dvh lg:p-8 xl:p-12">
        <p className="hidden text-[12px] font-semibold uppercase tracking-[0.12em] text-[var(--admin-text-muted)] lg:block">Your store, as you set it up</p>
        <div className="h-[420px] min-h-0 min-w-0 lg:h-auto lg:flex-1"><LivePreview doc={previewDoc} media={media} /></div>
      </section>
    </div>
  );
}


"use client";
/** The Theme panel: colours, fonts, buttons, shape and spacing, header, footer, store details and WhatsApp. One
 * place for what Odoo spreads over its Theme tab, its header and footer options and its website settings. */
import { useEffect, useState } from "react";
import { ImagePlus, Loader2 } from "lucide-react";
import { palettesFromColors } from "@/NewAdmin/lib/color";
import { fontById, fontPairs, siteFonts } from "@/NewAdmin/lib/fonts";
import { imageColors, type MediaStore } from "@/NewAdmin/lib/media";
import { SURFACES, surfaceLabels, type Surface, type Theme } from "@/NewAdmin/lib/model";
import { surfaceColors, type Palette } from "@/NewAdmin/lib/palettes";
import { Input } from "@/NewAdmin/components/ui/input";
import { Switch } from "@/NewAdmin/components/ui/switch";
import { Textarea } from "@/NewAdmin/components/ui/textarea";
import { cn } from "@/NewAdmin/lib/cn";
import { buttonClass, useMediaUrl, RenderProvider } from "../render/kit";
import { Field, LinkPicker, Segmented, help, label, select } from "./fields";
import { ColorEditor, ContrastCheck, PaletteGrid, SurfacePreview } from "./palette-picker";
import { Group } from "./panels";
import type { SiteEditor } from "./use-site-editor";

export type ThemeSection = "colors" | "fonts" | "buttons" | "header" | "footer" | "store";

type DeepPartial<T> = { [K in keyof T]?: T[K] extends Record<string, unknown> ? DeepPartial<T[K]> : T[K] };

function SurfacePicker({ value, onChange, name, colors }: { value: Surface; onChange: (surface: Surface) => void; name: string; colors: Theme["palette"]["colors"] }) {
  return (
    <div role="radiogroup" aria-label={name} className="grid grid-cols-5 gap-1.5">
      {SURFACES.map((surface) => {
        const s = surfaceColors(colors, surface);
        return (
          <button key={surface} type="button" role="radio" aria-checked={value === surface} aria-label={`${surfaceLabels[surface]}: ${name}`} title={surfaceLabels[surface]} onClick={() => onChange(surface)}
            className={cn("h-9 rounded-[6px] text-[11px] font-semibold ring-1 ring-black/10", value === surface && "ring-2 ring-[var(--admin-accent)] ring-offset-1")} style={{ background: s.bg, color: s.text }}>Aa</button>
        );
      })}
    </div>
  );
}

function Toggle({ text, checked, onChange, hint }: { text: string; checked: boolean; onChange: (on: boolean) => void; hint?: string }) {
  return (
    <div className="flex flex-col gap-1">
      <label className="flex items-center justify-between gap-3 text-[13px]">{text}<Switch checked={checked} onCheckedChange={onChange} aria-label={text} /></label>
      {hint ? <p className={help}>{hint}</p> : null}
    </div>
  );
}

function LogoField({ editor, onPick }: { editor: SiteEditor; onPick: () => void }) {
  const url = useMediaUrl(editor.doc.store.logo);
  return (
    <div className="flex items-center gap-3">
      <button type="button" onClick={onPick} aria-label={editor.doc.store.logo ? "Change the logo" : "Add a logo"} className="grid h-14 w-24 place-items-center overflow-hidden rounded-md border border-dashed border-[var(--admin-line)] bg-card">
        {/* eslint-disable-next-line @next/next/no-img-element -- uploads are object URLs */}
        {url ? <img src={url} alt="" className="max-h-12 max-w-[88px] object-contain" /> : <ImagePlus aria-hidden="true" className="size-5 text-[var(--admin-text-muted)]" />}
      </button>
      <div className="flex flex-col items-start gap-1">
        <button type="button" onClick={onPick} className="text-[12.5px] font-medium text-[var(--admin-accent)] hover:underline">{editor.doc.store.logo ? "Change logo" : "Add your logo"}</button>
        {editor.doc.store.logo ? <button type="button" onClick={() => editor.dispatch({ type: "store/update", patch: { logo: "" } })} className="text-[12px] text-[var(--admin-text-muted)] hover:underline">Use the store name instead</button> : <p className={help}>Without a logo, the store's name is shown.</p>}
      </div>
    </div>
  );
}

export function ThemePanel({ editor, media, focus, onPickLogo }: { editor: SiteEditor; media: MediaStore; focus: ThemeSection | null; onPickLogo: () => void }) {
  const { doc } = editor;
  const theme = doc.theme;
  const colors = theme.palette.colors;
  const set = (patch: DeepPartial<Theme>, key?: string) => editor.dispatch({ type: "theme/update", patch, coalesceKey: key });
  const store = (patch: Partial<SiteEditor["doc"]["store"]>, key?: string) => editor.dispatch({ type: "store/update", patch, coalesceKey: key });
  const [logoPalettes, setLogoPalettes] = useState<Palette[]>([]);
  const [reading, setReading] = useState(false);
  const logoUrl = useMediaUrl(doc.store.logo);
  useEffect(() => {
    if (!logoUrl) { setLogoPalettes([]); return; }
    let live = true;
    setReading(true);
    imageColors(logoUrl).then((found) => { if (live) setLogoPalettes(palettesFromColors(found)); }).catch(() => { if (live) setLogoPalettes([]); }).finally(() => { if (live) setReading(false); });
    return () => { live = false; };
  }, [logoUrl]);
  useEffect(() => {
    if (!focus) return;
    document.getElementById(`theme-${focus}`)?.scrollIntoView?.({ block: "start", behavior: "smooth" });
  }, [focus]);
  const pair = fontPairs.find((p) => p.heading === theme.fonts.heading && p.body === theme.fonts.body);
  return (
    <div className="flex flex-col">
      <div id="theme-colors"><Group title="Colours">
        <SurfacePreview colors={colors} />
        <ContrastCheck colors={colors} onFix={(fixed) => set({ palette: { id: "custom", colors: fixed } })} />
        {reading ? <p className={cn(help, "flex items-center gap-2")}><Loader2 aria-hidden="true" className="size-3.5 animate-spin" /> Reading your logo's colours…</p> : null}
        <PaletteGrid value={theme.palette} extra={logoPalettes} onSelect={(palette) => set({ palette: { id: palette.id, colors: palette.colors } })} />
        <details className="group rounded-md border border-[var(--admin-line-medium)] bg-card">
          <summary className="cursor-pointer list-none px-3 py-2.5 text-[12.5px] font-medium">Fine-tune each colour</summary>
          <div className="border-t border-[var(--admin-line-soft)] p-3"><ColorEditor colors={colors} onChange={(next) => set({ palette: { id: "custom", colors: next } }, "palette:custom")} /></div>
        </details>
      </Group></div>
      <div id="theme-fonts"><Group title="Fonts">
        <div role="radiogroup" aria-label="Font pairs" className="grid grid-cols-2 gap-2">
          {fontPairs.map((p) => (
            <button key={p.id} type="button" role="radio" aria-checked={pair?.id === p.id} aria-label={`${p.label} fonts`} onClick={() => set({ fonts: { heading: p.heading, body: p.body } })}
              className={cn("flex flex-col gap-0.5 rounded-[8px] border p-2.5 text-left", pair?.id === p.id ? "border-[var(--admin-accent)] ring-1 ring-[var(--admin-accent)]" : "border-[var(--admin-line-medium)] bg-card hover:border-[var(--admin-line)]")}>
              <span className="text-[18px] leading-tight" style={{ fontFamily: fontById(p.heading).family }}>{p.label}</span>
              <span className="text-[11.5px] text-[var(--admin-text-muted)]" style={{ fontFamily: fontById(p.body).family }}>{p.note}</span>
            </button>
          ))}
        </div>
        <Field title="Headings" htmlFor="font-heading">
          <select id="font-heading" className={select} value={theme.fonts.heading} onChange={(event) => set({ fonts: { heading: event.target.value } })}>{siteFonts.map((f) => <option key={f.id} value={f.id}>{f.label}</option>)}</select>
        </Field>
        <Field title="Reading text" htmlFor="font-body">
          <select id="font-body" className={select} value={theme.fonts.body} onChange={(event) => set({ fonts: { body: event.target.value } })}>{siteFonts.map((f) => <option key={f.id} value={f.id}>{f.label}</option>)}</select>
        </Field>
      </Group></div>
      <div id="theme-buttons"><Group title="Buttons and shapes">
        <Field title="Button style"><Segmented label="Button style" value={theme.buttons.style} options={[["solid", "Solid"], ["outline", "Outline"], ["soft", "Soft"]]} onChange={(style) => set({ buttons: { style } })} /></Field>
        <Field title="Button shape"><Segmented label="Button shape" value={theme.buttons.shape} options={[["square", "Square"], ["rounded", "Rounded"], ["pill", "Pill"]]} onChange={(shape) => set({ buttons: { shape } })} /></Field>
        <RenderProvider value={{ doc, catalog: editor.ctx.catalog, mode: "thumbnail", route: { pageId: editor.page.id }, navigate: () => {} }}>
          <div className="flex flex-wrap items-center gap-2 rounded-md bg-card p-3 ring-1 ring-black/5" style={{ ["--s-btn" as string]: surfaceColors(colors, "base").buttonBg, ["--s-btn-text" as string]: surfaceColors(colors, "base").buttonText, ["--s-text" as string]: surfaceColors(colors, "base").text, ["--site-font-body" as string]: fontById(theme.fonts.body).family }}>
            <span className={buttonClass(theme)}>Shop now</span>
            <span className={buttonClass(theme, "secondary")}>Our story</span>
          </div>
        </RenderProvider>
        <Field title="Corners of photos and cards"><Segmented label="Corners" value={theme.corners} options={[["sharp", "Sharp"], ["soft", "Soft"], ["round", "Round"]]} onChange={(corners) => set({ corners })} /></Field>
        <Field title="Space between sections"><Segmented label="Space between sections" value={theme.spacing} options={[["compact", "Compact"], ["regular", "Regular"], ["airy", "Airy"]]} onChange={(spacing) => set({ spacing })} /></Field>
        <Field title="Page width" hint="Boxed frames the whole site on wide screens."><Segmented label="Page width" value={theme.pageWidth} options={[["full", "Full"], ["boxed", "Boxed"]]} onChange={(pageWidth) => set({ pageWidth })} /></Field>
      </Group></div>
      <div id="theme-header"><Group title="Header and menu">
        <Field title="Layout"><Segmented label="Header layout" value={theme.header.layout} options={[["classic", "Classic"], ["centered", "Centred"], ["minimal", "Minimal"]]} onChange={(layout) => set({ header: { layout } })} /></Field>
        <p className={cn(help, "-mt-2")}>{{ classic: "Logo left, menu in the middle, icons right.", centered: "Logo in the middle, menu below.", minimal: "Logo and icons; the menu opens from a button." }[theme.header.layout]}</p>
        <Field title="Background"><SurfacePicker name="Header background" value={theme.header.surface} colors={colors} onChange={(surface) => set({ header: { surface } })} /></Field>
        <Toggle text="Stays at the top while scrolling" checked={theme.header.sticky} onChange={(sticky) => set({ header: { sticky } })} />
        <Toggle text="Search" checked={theme.header.showSearch} onChange={(showSearch) => set({ header: { showSearch } })} />
        <Toggle text="Account" checked={theme.header.showAccount} onChange={(showAccount) => set({ header: { showAccount } })} />
        <Toggle text="Wishlist" checked={theme.header.showWishlist} onChange={(showWishlist) => set({ header: { showWishlist } })} />
        <Toggle text="Cart" checked={theme.header.showCart} onChange={(showCart) => set({ header: { showCart } })} />
        <div className="mt-1 flex flex-col gap-3 rounded-md border border-[var(--admin-line-medium)] bg-card p-3">
          <Toggle text="Announcement bar" hint="A slim line above the header for offers and news." checked={theme.header.announcement.enabled} onChange={(enabled) => set({ header: { announcement: { enabled } } })} />
          {theme.header.announcement.enabled ? (
            <>
              <Field title="Words" htmlFor="announcement-text"><Input id="announcement-text" value={theme.header.announcement.text} onChange={(event) => set({ header: { announcement: { text: event.target.value } } }, "announcement:text")} className="h-9 text-[13px]" /></Field>
              <Field title="Goes to"><LinkPicker value={theme.header.announcement.link} onChange={(link) => set({ header: { announcement: { link } } })} doc={doc} catalog={editor.ctx.catalog} /></Field>
              <Field title="Colour"><SurfacePicker name="Announcement colour" value={theme.header.announcement.surface} colors={colors} onChange={(surface) => set({ header: { announcement: { surface } } })} /></Field>
            </>
          ) : null}
        </div>
      </Group></div>
      <div id="theme-footer"><Group title="Footer">
        <Field title="Layout"><Segmented label="Footer layout" value={theme.footer.layout} options={[["columns", "Columns"], ["simple", "Simple"]]} onChange={(layout) => set({ footer: { layout } })} /></Field>
        <Field title="Background"><SurfacePicker name="Footer background" value={theme.footer.surface} colors={colors} onChange={(surface) => set({ footer: { surface } })} /></Field>
        <Field title="About the store" htmlFor="footer-about"><Textarea id="footer-about" rows={3} value={theme.footer.about} onChange={(event) => set({ footer: { about: event.target.value } }, "footer:about")} className="text-[13px]" /></Field>
        <Toggle text="Email sign-up" checked={theme.footer.showNewsletter} onChange={(showNewsletter) => set({ footer: { showNewsletter } })} />
        <Toggle text="Payment methods" checked={theme.footer.showPayments} onChange={(showPayments) => set({ footer: { showPayments } })} />
        {(["instagram", "facebook", "youtube", "pinterest"] as const).map((key) => (
          <Field key={key} title={key[0]!.toUpperCase() + key.slice(1)} htmlFor={`social-${key}`}>
            <Input id={`social-${key}`} value={theme.footer.social[key]} placeholder={`https://${key}.com/yourstore`} onChange={(event) => set({ footer: { social: { [key]: event.target.value } } }, `social:${key}`)} className="h-9 text-[13px]" />
          </Field>
        ))}
        <Field title="Copyright line" htmlFor="footer-copyright"><Input id="footer-copyright" value={theme.footer.copyright} onChange={(event) => set({ footer: { copyright: event.target.value } }, "footer:copyright")} className="h-9 text-[13px]" /></Field>
      </Group></div>
      <div id="theme-store"><Group title="Store details">
        <Field title="Logo"><LogoField editor={editor} onPick={onPickLogo} /></Field>
        {doc.store.logo ? (
          <Field title="Logo height" htmlFor="logo-height">
            <div className="flex items-center gap-3"><input id="logo-height" type="range" min={20} max={80} value={doc.store.logoHeight} onChange={(event) => store({ logoHeight: Number(event.target.value) }, "store:logoHeight")} className="flex-1 accent-[var(--admin-accent)]" /><span className="w-12 text-right text-[12.5px] tabular-nums">{doc.store.logoHeight}px</span></div>
          </Field>
        ) : null}
        <Field title="Store name" htmlFor="store-name-theme"><Input id="store-name-theme" value={doc.store.name} onChange={(event) => store({ name: event.target.value || " " }, "store:name")} className="h-9 text-[13px]" /></Field>
        <Field title="Tagline" htmlFor="store-tagline"><Input id="store-tagline" value={doc.store.tagline} onChange={(event) => store({ tagline: event.target.value }, "store:tagline")} className="h-9 text-[13px]" /></Field>
        <Field title="Email" htmlFor="store-email"><Input id="store-email" type="email" value={doc.store.email} onChange={(event) => store({ email: event.target.value }, "store:email")} className="h-9 text-[13px]" /></Field>
        <Field title="Phone" htmlFor="store-phone"><Input id="store-phone" value={doc.store.phone} onChange={(event) => store({ phone: event.target.value }, "store:phone")} className="h-9 text-[13px]" /></Field>
        <Field title="Address" htmlFor="store-address"><Textarea id="store-address" rows={2} value={doc.store.address} onChange={(event) => store({ address: event.target.value }, "store:address")} className="text-[13px]" /></Field>
        <div className="flex flex-col gap-3 rounded-md border border-[var(--admin-line-medium)] bg-card p-3">
          <Toggle text="WhatsApp chat button" hint="A green button in the corner that opens a chat with you." checked={theme.whatsapp.enabled} onChange={(enabled) => set({ whatsapp: { enabled } })} />
          {theme.whatsapp.enabled ? (
            <>
              <Field title="WhatsApp number" hint="With country code, e.g. 91 98765 43210" htmlFor="wa-number"><Input id="wa-number" inputMode="tel" value={theme.whatsapp.number} onChange={(event) => set({ whatsapp: { number: event.target.value } }, "wa:number")} className="h-9 text-[13px]" /></Field>
              <Field title="First message" htmlFor="wa-message"><Input id="wa-message" value={theme.whatsapp.message} onChange={(event) => set({ whatsapp: { message: event.target.value } }, "wa:message")} className="h-9 text-[13px]" /></Field>
            </>
          ) : null}
        </div>
        <p className={help}>Pictures you upload stay in this browser until the store is connected to its backend.</p>
      </Group></div>
    </div>
  );
}


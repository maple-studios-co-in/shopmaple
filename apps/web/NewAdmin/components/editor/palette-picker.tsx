"use client";
/** Palette choice, shared by the setup and the Theme panel: named palettes by mood, palettes from a logo, and the
 * owner's own five colours, with a readability check and a one-click fix. */
import { useEffect, useState } from "react";
import { AlertTriangle, Check, Wand2 } from "lucide-react";
import { auditPalette, fixPalette, moodLabels, paletteColorLabels, palettePresets, surfaceColors, SURFACE_KEYS, type Palette, type PaletteColorKey, type PaletteColors, type PaletteMood } from "@/NewAdmin/lib/palettes";
import { surfaceLabels } from "@/NewAdmin/lib/model";
import { cn } from "@/NewAdmin/lib/cn";

export function Swatches({ colors, className }: { colors: PaletteColors; className?: string }) {
  return (
    <span aria-hidden="true" className={cn("flex h-7 overflow-hidden rounded-[5px] ring-1 ring-black/10", className)}>
      {(["base", "light", "accent", "brand", "ink"] as const).map((key) => <span key={key} className={cn("h-full", key === "brand" ? "flex-[1.6]" : "flex-1")} style={{ background: colors[key] }} />)}
    </span>
  );
}

function PaletteOption({ palette, checked, onSelect, compact }: { palette: Palette; checked: boolean; onSelect: () => void; compact?: boolean }) {
  return (
    <button type="button" role="radio" aria-checked={checked} aria-label={palette.name} onClick={onSelect}
      className={cn("group flex flex-col gap-1.5 rounded-[8px] border p-1.5 text-left transition-colors", checked ? "border-[var(--admin-accent)] bg-[var(--admin-accent-tint)] ring-1 ring-[var(--admin-accent)]" : "border-[var(--admin-line-medium)] bg-card hover:border-[var(--admin-line)]")}>
      <Swatches colors={palette.colors} className={compact ? "h-6" : "h-8"} />
      <span className="flex items-center justify-between gap-1 px-0.5 text-[11.5px] font-medium leading-tight text-[var(--admin-ink)]">
        <span className="truncate">{palette.name}</span>
        {checked ? <Check aria-hidden="true" className="size-3.5 shrink-0 text-[var(--admin-accent)]" /> : null}
      </span>
    </button>
  );
}

const moods: PaletteMood[] = ["warm", "earthy", "cool", "bold", "soft", "neutral"];

export function PaletteGrid({ value, onSelect, extra = [], columns = 3 }: { value: { id: string; colors: PaletteColors }; onSelect: (palette: Palette) => void; extra?: Palette[]; columns?: 2 | 3 | 4 }) {
  const grid = { 2: "grid-cols-2", 3: "grid-cols-3", 4: "grid-cols-4" }[columns];
  const groups: [string, Palette[]][] = [
    ...(extra.length ? [[moodLabels.logo, extra] as [string, Palette[]]] : []),
    ...moods.map((mood) => [moodLabels[mood], palettePresets.filter((p) => p.mood === mood)] as [string, Palette[]]),
  ];
  return (
    <div role="radiogroup" aria-label="Colour palettes" className="flex flex-col gap-4">
      {groups.map(([title, palettes]) => (
        <div key={title} className="flex flex-col gap-2">
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--admin-text-muted)]">{title}</p>
          <div className={cn("grid gap-2", grid)}>
            {palettes.map((palette) => <PaletteOption key={palette.id} palette={palette} checked={value.id === palette.id} onSelect={() => onSelect(palette)} compact={columns >= 4} />)}
          </div>
        </div>
      ))}
    </div>
  );
}

/** The five colours, each editable, with what it is used for. */
export function ColorEditor({ colors, onChange }: { colors: PaletteColors; onChange: (colors: PaletteColors) => void }) {
  return (
    <div className="flex flex-col gap-2">
      {(Object.keys(paletteColorLabels) as PaletteColorKey[]).map((key) => (
        <label key={key} className="flex items-center gap-3">
          <span className="relative size-9 shrink-0 overflow-hidden rounded-[6px] ring-1 ring-black/15" style={{ background: colors[key] }}>
            <input type="color" value={colors[key]} onChange={(event) => onChange({ ...colors, [key]: event.target.value })} aria-label={paletteColorLabels[key].label} className="absolute inset-0 size-full cursor-pointer opacity-0" />
          </span>
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="text-[12.5px] font-medium">{paletteColorLabels[key].label}</span>
            <span className="truncate text-[11.5px] text-[var(--admin-text-muted)]">{paletteColorLabels[key].help}</span>
          </span>
          <HexInput value={colors[key]} label={`${paletteColorLabels[key].label} code`} onChange={(value) => onChange({ ...colors, [key]: value })} />
        </label>
      ))}
    </div>
  );
}

/** A colour typed as a code: kept as typed until it is a whole #rrggbb, then applied. */
function HexInput({ value, label, onChange }: { value: string; label: string; onChange: (value: string) => void }) {
  const [draft, setDraft] = useState(value);
  useEffect(() => setDraft(value), [value]);
  return (
    <input value={draft} aria-label={label} spellCheck={false}
      onChange={(event) => { const v = event.target.value.trim(); setDraft(v); if (/^#[0-9a-f]{6}$/i.test(v)) onChange(v.toLowerCase()); }}
      onBlur={() => setDraft(value)}
      className="h-8 w-[78px] rounded-md border border-input bg-card px-2 font-mono text-[11.5px] uppercase" />
  );
}

/** How each kind of section looks in these colours, like Odoo's colour combinations. */
export function SurfacePreview({ colors }: { colors: PaletteColors }) {
  return (
    <div className="grid grid-cols-5 gap-1.5">
      {SURFACE_KEYS.map((surface) => {
        const s = surfaceColors(colors, surface);
        return (
          <div key={surface} className="flex flex-col gap-1 rounded-[6px] p-2 ring-1 ring-black/10" style={{ background: s.bg, color: s.text }} title={`${surfaceLabels[surface]} sections`}>
            <span className="text-[13px] font-semibold leading-none">Aa</span>
            <span className="h-1 w-3/4 rounded-full opacity-60" style={{ background: s.muted }} />
            <span className="mt-1 h-3 w-full rounded-[3px]" style={{ background: s.buttonBg }} />
            <span className="mt-0.5 text-[9.5px] leading-none opacity-80">{surfaceLabels[surface]}</span>
          </div>
        );
      })}
    </div>
  );
}

/** Lists readability problems in plain words and offers to fix them. */
export function ContrastCheck({ colors, onFix }: { colors: PaletteColors; onFix: (colors: PaletteColors) => void }) {
  const issues = auditPalette(colors);
  if (!issues.length) {
    return <p className="flex items-center gap-2 text-[12px] text-[var(--admin-success)]"><Check aria-hidden="true" className="size-3.5" /> Every section is easy to read in these colours.</p>;
  }
  return (
    <div role="status" className="flex flex-col gap-2 rounded-md bg-[var(--admin-warning-bg)] p-3 text-[12px] text-[var(--admin-warning)]">
      <p className="flex items-center gap-2 font-medium"><AlertTriangle aria-hidden="true" className="size-4" /> Some text may be hard to read</p>
      <ul className="list-disc pl-5">{issues.map((issue) => <li key={issue.surface}>{issue.message}</li>)}</ul>
      <button type="button" onClick={() => onFix(fixPalette(colors))} className="inline-flex items-center gap-1.5 self-start rounded-md bg-[var(--admin-ink)] px-3 py-1.5 font-medium text-white"><Wand2 aria-hidden="true" className="size-3.5" /> Fix the colours for me</button>
    </div>
  );
}

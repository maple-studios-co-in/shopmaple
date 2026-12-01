/**
 * Colour palettes for the store. Like Odoo's five theme colours, a palette is five colours: brand (buttons, links),
 * accent (badges, highlights), light (soft sections), base (the page) and ink (text). Every section is drawn on one
 * of five "surfaces" made from them, and its text and button colours are chosen for contrast, so a shop owner cannot
 * pick a combination that is hard to read.
 */
import { contrastRatio, luminance, mix } from "./color";

export type PaletteColors = { brand: string; accent: string; light: string; base: string; ink: string };
export type PaletteColorKey = keyof PaletteColors;
export type PaletteMood = "warm" | "earthy" | "cool" | "bold" | "soft" | "neutral" | "logo" | "custom";
export type Palette = { id: string; name: string; mood: PaletteMood; colors: PaletteColors };

export const SURFACE_KEYS = ["base", "soft", "accent", "brand", "dark"] as const;
export type SurfaceKey = (typeof SURFACE_KEYS)[number];

export const paletteColorLabels: Record<PaletteColorKey, { label: string; help: string }> = {
  brand: { label: "Main colour", help: "Buttons, links and highlights" },
  accent: { label: "Accent", help: "Badges and accent sections" },
  light: { label: "Soft background", help: "Alternate sections" },
  base: { label: "Page background", help: "Behind most of the page" },
  ink: { label: "Text", help: "Headings and reading text" },
};

export const moodLabels: Record<PaletteMood, string> = {
  warm: "Warm", earthy: "Earthy", cool: "Cool", bold: "Bold", soft: "Soft", neutral: "Neutral", logo: "From your logo", custom: "Your own",
};

const preset = (id: string, name: string, mood: PaletteMood, brand: string, accent: string, light: string, base: string, ink: string): Palette =>
  ({ id, name, mood, colors: { brand, accent, light, base, ink } });

/** Ready-made palettes, Maple's own first. Named and grouped by mood (Odoo's 54 presets are unnamed swatches). */
export const palettePresets: Palette[] = [
  preset("maple-classic", "Maple Classic", "warm", "#741a14", "#e1d9d0", "#f0eae3", "#faf8f4", "#29251f"),
  preset("walnut-linen", "Walnut & Linen", "warm", "#5b3a29", "#d9c3a5", "#f3ece2", "#fbf8f3", "#241a14"),
  preset("espresso-cream", "Espresso & Cream", "warm", "#3b2a20", "#d8b48a", "#f4ece3", "#fcf9f5", "#1f1611"),
  preset("desert-sand", "Desert Sand", "warm", "#8a5a2b", "#e6d2b5", "#f7efe4", "#fdfaf5", "#2a1f14"),
  preset("terracotta", "Terracotta", "earthy", "#a8432a", "#e9c46a", "#f6ede4", "#fffaf5", "#2b1d16"),
  preset("sage-studio", "Sage Studio", "earthy", "#4f6f52", "#d8c9a7", "#eef1ea", "#fbfcf8", "#1f2a22"),
  preset("olive-grove", "Olive Grove", "earthy", "#5f6b2d", "#e3d5b8", "#f3f1e6", "#fcfbf6", "#23261a"),
  preset("forest-cabin", "Forest Cabin", "earthy", "#2f4f3a", "#c8a165", "#edf0ea", "#fafbf8", "#18221b"),
  preset("ocean-teak", "Ocean & Teak", "cool", "#1f5f7a", "#d9a46c", "#e9f1f4", "#f9fbfc", "#14232b"),
  preset("midnight-blue", "Midnight Blue", "cool", "#1d2f5c", "#c9a96e", "#e8ebf3", "#f8f9fc", "#121828"),
  preset("coastal", "Coastal", "cool", "#2a6f97", "#a9d6e5", "#eaf4f8", "#fbfdfe", "#102a3a"),
  preset("mint-fresh", "Mint Fresh", "cool", "#2f6f5e", "#bfe3d4", "#eef7f3", "#fbfdfc", "#15291f"),
  preset("charcoal-brass", "Charcoal & Brass", "bold", "#2b2b2b", "#b8893a", "#f2efe9", "#fbfaf7", "#161616"),
  preset("mustard-navy", "Mustard & Navy", "bold", "#2e4a62", "#e0a526", "#f5efe0", "#fdfbf5", "#1d2630"),
  preset("emerald", "Emerald", "bold", "#0f5c4a", "#f0c987", "#e9f3ef", "#fafcfb", "#0f231d"),
  preset("burnt-orange", "Burnt Orange", "bold", "#b4501f", "#f2d0a9", "#fbf0e6", "#fffaf5", "#2b1a10"),
  preset("sunset", "Sunset", "bold", "#c2410c", "#fcd9a8", "#fff3e8", "#fffbf7", "#2a160c"),
  preset("plum-velvet", "Plum Velvet", "bold", "#5a2a4f", "#e8c4d2", "#f6eef2", "#fdfafb", "#24131f"),
  preset("blush-clay", "Blush Clay", "soft", "#9c4f4f", "#f2c6b4", "#fbefea", "#fffaf8", "#2e1a1a"),
  preset("rose-garden", "Rose Garden", "soft", "#b0466a", "#f4d6df", "#fcf0f3", "#fffafb", "#2c1520"),
  preset("lavender-haze", "Lavender Haze", "soft", "#5b4b8a", "#d9cff2", "#f2effa", "#fcfbfe", "#1e1830"),
  preset("nordic-grey", "Nordic Grey", "neutral", "#3d4a55", "#d6dbdf", "#eef0f2", "#fbfbfc", "#1c2228"),
  preset("ink-paper", "Ink & Paper", "neutral", "#22303c", "#e7e1d6", "#f4f1ea", "#fdfcf9", "#1b1d1f"),
  preset("monochrome", "Monochrome", "neutral", "#1a1a1a", "#d4d4d4", "#f0f0f0", "#ffffff", "#111111"),
];

export const paletteById = (id: string) => palettePresets.find((p) => p.id === id);

export type SurfaceColors = { bg: string; text: string; heading: string; muted: string; line: string; buttonBg: string; buttonText: string; card: string };

const surfaceBackground = (c: PaletteColors, surface: SurfaceKey) =>
  ({ base: c.base, soft: c.light, accent: c.accent, brand: c.brand, dark: c.ink })[surface];

/** The palette's own text colour that reads best on a background, or black/white when neither reaches 4.5:1. */
function textOn(bg: string, candidates: string[]) {
  const best = [...candidates].sort((a, b) => contrastRatio(b, bg) - contrastRatio(a, bg))[0] ?? "#000000";
  if (contrastRatio(best, bg) >= 4.5) return best;
  return contrastRatio("#000000", bg) >= contrastRatio("#ffffff", bg) ? "#000000" : "#ffffff";
}

const buttonCandidates: Record<SurfaceKey, (c: PaletteColors) => string[]> = {
  base: (c) => [c.brand, c.ink],
  soft: (c) => [c.brand, c.ink],
  accent: (c) => [c.brand, c.ink, c.base],
  brand: (c) => [c.base, c.light, c.ink],
  dark: (c) => [c.accent, c.base, c.brand],
};

/** The colours a section on this surface is drawn with. */
export function surfaceColors(c: PaletteColors, surface: SurfaceKey): SurfaceColors {
  const bg = surfaceBackground(c, surface);
  const text = textOn(bg, [c.ink, c.base]);
  const softened = mix(text, bg, 0.26);
  const muted = contrastRatio(softened, bg) >= 4.5 ? softened : text;
  const candidates = buttonCandidates[surface](c);
  const buttonBg = candidates.find((candidate) => contrastRatio(candidate, bg) >= 2) ?? candidates[0] ?? c.brand;
  const buttonText = textOn(buttonBg, [c.base, c.ink]);
  const card = surface === "base" ? mix(bg, c.light, 0.55) : mix(bg, text, 0.05);
  return { bg, text, heading: text, muted, line: mix(text, bg, 0.82), buttonBg, buttonText, card };
}

export type PaletteIssue = { surface: SurfaceKey; color: PaletteColorKey; ratio: number; message: string };

const surfaceNames: Record<SurfaceKey, string> = { base: "the page background", soft: "soft sections", accent: "accent sections", brand: "main-colour sections", dark: "dark sections" };

/**
 * Where the palette's own text colours cannot be read (below 4.5:1), and which colour causes it. The builder still
 * draws readable text there (black or white), but tells the owner and offers a fix.
 */
export function auditPalette(c: PaletteColors): PaletteIssue[] {
  const issues: PaletteIssue[] = [];
  for (const surface of SURFACE_KEYS) {
    const bg = surfaceBackground(c, surface);
    const ratio = Math.max(contrastRatio(c.ink, bg), contrastRatio(c.base, bg));
    if (ratio >= 4.5) continue;
    const l = luminance(bg);
    const owner: PaletteColorKey = surface === "dark" ? "ink" : l > 0.4 ? "ink" : l < 0.1 ? "base" : ({ base: "base", soft: "light", accent: "accent", brand: "brand" } as const)[surface];
    issues.push({ surface, color: owner, ratio: Math.round(ratio * 100) / 100, message: `Text on ${surfaceNames[surface]} is hard to read (${ratio.toFixed(1)}:1, needs 4.5:1).` });
  }
  return issues;
}

/** Moves only the colours named by the audit (darker text, lighter page, a clearer section colour) until it passes. */
export function fixPalette(colors: PaletteColors): PaletteColors {
  let c = { ...colors };
  for (let round = 0; round < 40; round++) {
    const issues = auditPalette(c);
    if (issues.length === 0) return c;
    for (const key of new Set(issues.map((issue) => issue.color))) {
      const value = c[key];
      if (key === "ink") c = { ...c, ink: mix(value, "#000000", 0.12) };
      else if (key === "base") c = { ...c, base: mix(value, "#ffffff", 0.25) };
      else c = { ...c, [key]: luminance(value) > 0.21 ? mix(value, "#ffffff", 0.1) : mix(value, "#000000", 0.1) };
    }
  }
  return c;
}

/** The palette as CSS custom properties, set on the site's root element. */
export function paletteVariables(c: PaletteColors): Record<string, string> {
  return { "--site-brand": c.brand, "--site-accent": c.accent, "--site-light": c.light, "--site-base": c.base, "--site-ink": c.ink };
}

/** A surface's colours as CSS custom properties, set on a section. */
export function surfaceVariables(c: PaletteColors, surface: SurfaceKey): Record<string, string> {
  const s = surfaceColors(c, surface);
  return {
    "--s-bg": s.bg, "--s-text": s.text, "--s-heading": s.heading, "--s-muted": s.muted, "--s-line": s.line,
    "--s-btn": s.buttonBg, "--s-btn-text": s.buttonText, "--s-card": s.card,
  };
}

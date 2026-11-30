/**
 * Colour maths for the site builder: WCAG contrast, readable text on any colour, mixing, and the main colours of a
 * logo or photo (for "colours from your logo" during setup).
 */
import { fixPalette, type Palette, type PaletteColors } from "./palettes";

export type RGB = { r: number; g: number; b: number };

/** "#abc" or "#aabbcc" (the # optional); anything else is null. */
export function parseHex(value: string): RGB | null {
  const match = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(value.trim());
  if (!match) return null;
  const body = match[1] ?? "";
  const hex = body.length === 3 ? [...body].map((c) => c + c).join("") : body;
  const n = Number.parseInt(hex, 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

const clamp = (v: number) => Math.min(255, Math.max(0, Math.round(v)));
export const toHex = ({ r, g, b }: RGB) => `#${[r, g, b].map((v) => clamp(v).toString(16).padStart(2, "0")).join("")}`;
const rgb = (hex: string) => parseHex(hex) ?? { r: 0, g: 0, b: 0 };

/** WCAG relative luminance (sRGB). */
export function luminance(hex: string) {
  const { r, g, b } = rgb(hex);
  const channel = (v: number) => {
    const c = v / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

/** WCAG contrast ratio, 1 to 21. Body text needs 4.5. */
export function contrastRatio(a: string, b: string) {
  const x = luminance(a), y = luminance(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

/** Whichever of the two text colours reads better on the background. */
export function readableOn(bg: string, light = "#ffffff", dark = "#111111") {
  return contrastRatio(light, bg) >= contrastRatio(dark, bg) ? light : dark;
}

/** a mixed with b; weight is how much of b (0 to 1). */
export function mix(a: string, b: string, weight: number) {
  const x = rgb(a), y = rgb(b);
  return toHex({ r: x.r + (y.r - x.r) * weight, g: x.g + (y.g - x.g) * weight, b: x.b + (y.b - x.b) * weight });
}

export function toHsl(hex: string) {
  const { r, g, b } = rgb(hex);
  const [R, G, B] = [r / 255, g / 255, b / 255];
  const max = Math.max(R, G, B), min = Math.min(R, G, B);
  const l = (max + min) / 2;
  const d = max - min;
  if (d === 0) return { h: 0, s: 0, l };
  const s = d / (1 - Math.abs(2 * l - 1));
  let h = max === R ? ((G - B) / d) % 6 : max === G ? (B - R) / d + 2 : (R - G) / d + 4;
  h = (h * 60 + 360) % 360;
  return { h, s, l };
}

const distance = (a: RGB, b: RGB) => Math.hypot(a.r - b.r, a.g - b.g, a.b - b.b);

/**
 * The main colours of an image's pixels (RGBA, as canvas getImageData gives them), most common first. See-through
 * pixels are skipped; near-identical shades are merged, so anti-aliased edges do not count as colours of their own.
 */
export function extractColors(pixels: Uint8ClampedArray, count = 5): string[] {
  const buckets = new Map<number, { n: number; r: number; g: number; b: number }>();
  const total = pixels.length / 4;
  const step = Math.max(1, Math.floor(total / 40_000));
  for (let i = 0; i < total; i += step) {
    const o = i * 4;
    if ((pixels[o + 3] ?? 0) < 128) continue;
    const r = pixels[o] ?? 0, g = pixels[o + 1] ?? 0, b = pixels[o + 2] ?? 0;
    const key = ((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3);
    const bucket = buckets.get(key) ?? { n: 0, r: 0, g: 0, b: 0 };
    bucket.n++; bucket.r += r; bucket.g += g; bucket.b += b;
    buckets.set(key, bucket);
  }
  const clusters: { n: number; c: RGB }[] = [];
  for (const bucket of [...buckets.values()].sort((x, y) => y.n - x.n)) {
    const c = { r: bucket.r / bucket.n, g: bucket.g / bucket.n, b: bucket.b / bucket.n };
    const near = clusters.find((cluster) => distance(cluster.c, c) < 40);
    if (near) {
      const n = near.n + bucket.n;
      near.c = { r: (near.c.r * near.n + c.r * bucket.n) / n, g: (near.c.g * near.n + c.g * bucket.n) / n, b: (near.c.b * near.n + c.b * bucket.n) / n };
      near.n = n;
    } else clusters.push({ n: bucket.n, c });
  }
  return clusters.sort((x, y) => y.n - x.n).slice(0, count).map((cluster) => toHex(cluster.c));
}

const isNeutral = (hex: string) => {
  const { s, l } = toHsl(hex);
  return s < 0.14 || l > 0.93 || l < 0.07;
};

/**
 * Three palettes built from an image's main colours: its strongest colour leads, the next one is the accent, and the
 * page and text colours are pale and deep shades of the lead. Each is checked and fixed so every section reads well.
 */
export function palettesFromColors(colors: string[]): Palette[] {
  const chromatic = colors.filter((c) => !isNeutral(c));
  const brand = chromatic[0] ?? colors.find((c) => luminance(c) < 0.5 && luminance(c) > 0.01) ?? "#741a14";
  const second = chromatic.find((c) => c !== brand && Math.abs(toHsl(c).h - toHsl(brand).h) > 25) ?? null;
  const darkest = [...colors].sort((a, b) => luminance(a) - luminance(b))[0];
  const ink = darkest && contrastRatio(darkest, "#ffffff") >= 12 ? darkest : mix(brand, "#000000", 0.82);
  const make = (id: string, name: string, colors: PaletteColors): Palette => ({ id, name, mood: "logo", colors: fixPalette(colors) });
  return [
    make("logo-main", "From your logo", {
      brand, accent: second ? mix(second, "#ffffff", 0.35) : mix(brand, "#ffffff", 0.72), light: mix(brand, "#ffffff", 0.9), base: "#ffffff", ink,
    }),
    make("logo-soft", "Logo, soft", {
      brand, accent: mix(brand, "#ffffff", 0.78), light: mix(brand, "#ffffff", 0.93), base: mix(brand, "#ffffff", 0.975), ink: mix(brand, "#000000", 0.78),
    }),
    make("logo-bold", "Logo, bold", {
      brand: second ? second : mix(brand, "#000000", 0.35), accent: mix(brand, "#ffffff", 0.6), light: mix(second ?? brand, "#ffffff", 0.9), base: "#fffdfa", ink: mix(second ?? brand, "#000000", 0.85),
    }),
  ];
}

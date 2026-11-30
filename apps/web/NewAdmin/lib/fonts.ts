/**
 * Fonts the owner can choose. Maple's own (DM Sans, Red Hat Display) and system fonts need nothing extra; the others
 * load from Google Fonts only when chosen (Odoo serves Google Fonts the same way). Before the builder's sites go live
 * on the store's address, chosen Google fonts should be self-hosted (NewAdmin/README.md).
 */
export type SiteFont = { id: string; label: string; family: string; kind: "sans" | "serif" | "display"; google?: string };

export const siteFonts: SiteFont[] = [
  { id: "dm-sans", label: "DM Sans", family: '"DM Sans Variable", "DM Sans", system-ui, sans-serif', kind: "sans" },
  { id: "red-hat-display", label: "Red Hat Display", family: '"Red Hat Display", system-ui, sans-serif', kind: "sans" },
  { id: "georgia", label: "Georgia", family: 'Georgia, "Times New Roman", serif', kind: "serif" },
  { id: "system", label: "System", family: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif', kind: "sans" },
  { id: "playfair", label: "Playfair Display", family: '"Playfair Display", Georgia, serif', kind: "serif", google: "Playfair+Display:ital,wght@0,400..900;1,400..900" },
  { id: "cormorant", label: "Cormorant Garamond", family: '"Cormorant Garamond", Georgia, serif', kind: "serif", google: "Cormorant+Garamond:ital,wght@0,400..700;1,400..700" },
  { id: "lora", label: "Lora", family: '"Lora", Georgia, serif', kind: "serif", google: "Lora:ital,wght@0,400..700;1,400..700" },
  { id: "fraunces", label: "Fraunces", family: '"Fraunces", Georgia, serif', kind: "serif", google: "Fraunces:opsz,wght@9..144,300..800" },
  { id: "jost", label: "Jost", family: '"Jost", system-ui, sans-serif', kind: "sans", google: "Jost:wght@300..700" },
  { id: "poppins", label: "Poppins", family: '"Poppins", system-ui, sans-serif', kind: "sans", google: "Poppins:wght@300;400;500;600;700" },
  { id: "montserrat", label: "Montserrat", family: '"Montserrat", system-ui, sans-serif', kind: "sans", google: "Montserrat:wght@300..800" },
  { id: "inter", label: "Inter", family: '"Inter", system-ui, sans-serif', kind: "sans", google: "Inter:wght@300..800" },
];

export const fontById = (id: string): SiteFont => siteFonts.find((font) => font.id === id) ?? siteFonts[0]!;

/** Font pairs offered first, so most owners choose one card instead of two lists. */
export const fontPairs = [
  { id: "maple", label: "Maple", heading: "dm-sans", body: "red-hat-display", note: "The store's own" },
  { id: "classic", label: "Classic", heading: "georgia", body: "red-hat-display", note: "Timeless serif headings" },
  { id: "editorial", label: "Editorial", heading: "playfair", body: "dm-sans", note: "Magazine-like" },
  { id: "elegant", label: "Elegant", heading: "cormorant", body: "jost", note: "Light and refined" },
  { id: "warm", label: "Warm", heading: "fraunces", body: "dm-sans", note: "Soft, friendly serif" },
  { id: "modern", label: "Modern", heading: "montserrat", body: "inter", note: "Clean and geometric" },
  { id: "friendly", label: "Friendly", heading: "poppins", body: "poppins", note: "Round and approachable" },
  { id: "simple", label: "Simple", heading: "inter", body: "inter", note: "Plain and clear" },
] as const;

/** The Google Fonts stylesheet for the chosen fonts that need one, or null. */
export function googleFontsHref(ids: string[]) {
  const families = [...new Set(ids)].map((id) => fontById(id).google).filter(Boolean);
  if (families.length === 0) return null;
  return `https://fonts.googleapis.com/css2?${families.map((f) => `family=${f}`).join("&")}&display=swap`;
}

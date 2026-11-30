import assert from "node:assert/strict";
import { test } from "node:test";
import { contrastRatio, extractColors, mix, palettesFromColors, parseHex, readableOn } from "../lib/color";
import { auditPalette, fixPalette, palettePresets, surfaceColors } from "../lib/palettes";
import { SURFACES } from "../lib/model";

// The site builder's colours (28 Nov 2026: "we would give an option to select color palette during onboarding").
// Expected values come from the WCAG 2.x definitions, not from the helpers under test: black on white is 21:1 and
// #777777 on white is the well-known 4.48:1 that just fails AA.

test("colour maths follows WCAG: contrast, readable text, hex parsing", () => {
  assert.equal(Number(contrastRatio("#000000", "#ffffff").toFixed(2)), 21);
  assert.equal(Number(contrastRatio("#777777", "#ffffff").toFixed(2)), 4.48);
  assert.equal(contrastRatio("#741a14", "#faf8f4"), contrastRatio("#faf8f4", "#741a14"), "contrast does not depend on order");
  assert.equal(readableOn("#741a14"), "#ffffff", "white words on Maple burgundy");
  assert.equal(readableOn("#f0eae3"), "#111111", "dark words on cream");
  assert.deepEqual(parseHex("#AbC"), { r: 0xaa, g: 0xbb, b: 0xcc }, "short hex expands");
  for (const wrong of ["red", "#12345", "#ggg", ""]) assert.equal(parseHex(wrong), null, wrong);
  assert.equal(mix("#000000", "#ffffff", 0.5), "#808080");
});

test("a logo's main colours are found, ignoring see-through pixels, most common first", () => {
  const pixels: number[] = [];
  const add = (hex: string, count: number, alpha = 255) => {
    const { r, g, b } = parseHex(hex)!;
    for (let i = 0; i < count; i++) pixels.push(r, g, b, alpha);
  };
  add("#c0392b", 550); // the logo's red
  add("#ffffff", 300); // its white ground
  add("#1f2a44", 100); // navy lettering
  add("#00ff00", 50, 0); // fully transparent: must not count
  const colors = extractColors(new Uint8ClampedArray(pixels), 4);
  const near = (a: string, b: string) => {
    const x = parseHex(a)!, y = parseHex(b)!;
    return Math.hypot(x.r - y.r, x.g - y.g, x.b - y.b) < 24;
  };
  assert.ok(near(colors[0]!, "#c0392b"), `most common first, got ${colors.join(" ")}`);
  assert.ok(colors.some((c) => near(c, "#1f2a44")), "the navy is found");
  assert.ok(!colors.some((c) => near(c, "#00ff00")), "transparent pixels are ignored");

  const suggestions = palettesFromColors(colors);
  assert.ok(suggestions.length >= 3, "a few palettes to choose from");
  assert.ok(near(suggestions[0]!.colors.brand, "#c0392b"), "the logo's strongest colour leads the first palette");
  for (const palette of suggestions) assert.deepEqual(auditPalette(palette.colors), [], `${palette.name} reads well everywhere`);
});

test("every ready-made palette reads well on every kind of section", () => {
  assert.ok(palettePresets.length >= 20, "plenty of choice");
  assert.equal(new Set(palettePresets.map((p) => p.id)).size, palettePresets.length, "ids are unique");
  assert.equal(palettePresets[0]!.id, "maple-classic", "Maple's own colours come first");
  assert.deepEqual(palettePresets[0]!.colors, { brand: "#741a14", accent: "#e1d9d0", light: "#f0eae3", base: "#faf8f4", ink: "#29251f" });
  for (const palette of palettePresets) {
    assert.ok(palette.name.trim(), "named");
    assert.deepEqual(auditPalette(palette.colors), [], palette.name);
    for (const surface of SURFACES) {
      const c = surfaceColors(palette.colors, surface);
      assert.ok(contrastRatio(c.text, c.bg) >= 4.5, `${palette.name} ${surface} text`);
      assert.ok(contrastRatio(c.muted, c.bg) >= 4.5, `${palette.name} ${surface} small text`);
      assert.ok(contrastRatio(c.buttonText, c.buttonBg) >= 4.5, `${palette.name} ${surface} button words`);
    }
  }
});

test("a palette whose text colour is too pale is flagged, and the fix darkens only that colour", () => {
  const pale = { brand: "#741a14", accent: "#e1d9d0", light: "#f0eae3", base: "#ffffff", ink: "#9a9a9a" };
  const issues = auditPalette(pale);
  assert.ok(issues.length > 0, "flagged");
  assert.ok(issues.some((issue) => issue.color === "ink"), "the text colour is named as the cause");
  const fixed = fixPalette(pale);
  assert.deepEqual(auditPalette(fixed), [], "the fix passes");
  assert.equal(fixed.brand, pale.brand, "the brand colour is kept");
  assert.ok(contrastRatio(fixed.ink, fixed.base) > contrastRatio(pale.ink, pale.base), "text is darker");
});

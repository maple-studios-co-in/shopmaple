import assert from "node:assert/strict";
import { test } from "node:test";
import { blockDefinitions, createBlock, blockDefinition } from "../lib/blocks";
import { normalizeSite, siteDocSchema, type SiteDoc } from "../lib/model";
import { palettePresets } from "../lib/palettes";
import { createSiteFromSetup, pageChoices } from "../lib/setup";
import { sampleCatalog } from "../lib/catalog";

// The onboarding's answers make the first version of the store (28 Nov 2026: e-commerce only, Maple's theme, the
// owner's palette). These checks name what a shop owner sees after "Build my store".

const sage = palettePresets.find((p) => p.name === "Sage Studio")!;
const build = (pages = ["about", "faq", "contact"], features = { announcement: true, newsletter: true, whatsapp: false }) =>
  createSiteFromSetup({ storeName: "Oak & Thread", tagline: "Furniture made to last", paletteId: sage.id, paletteColors: sage.colors, pages, features });

test("the store is built from the answers: name, colours, pages and menu", () => {
  const site = build();
  assert.equal(site.store.name, "Oak & Thread");
  assert.equal(site.store.tagline, "Furniture made to last");
  assert.deepEqual(site.theme.palette.colors, sage.colors);
  assert.equal(site.theme.palette.id, sage.id);
  const slugs = site.pages.map((p) => p.slug);
  assert.deepEqual(slugs, ["", "shop", "product", "about-us", "faq", "contact"]);
  assert.equal(site.homepageId, site.pages[0]!.id, "Home is the homepage");
  assert.deepEqual(site.menu.map((item) => item.label), ["Shop", "About us", "FAQ", "Contact"]);
  assert.ok(site.theme.header.announcement.enabled, "announcement bar chosen");
  assert.equal(site.theme.whatsapp.enabled, false);
  assert.ok(siteDocSchema.safeParse(site).success, "a valid site document");
});

test("the homepage is a complete Maple store page, and no block id repeats", () => {
  const site = build();
  const home = site.pages[0]!;
  assert.equal(home.blocks[0]!.type, "hero", "opens on a hero");
  for (const kind of ["product-grid", "collection-tiles", "newsletter"]) assert.ok(home.blocks.some((b) => b.type === kind), kind);
  const without = build(["about"], { announcement: false, newsletter: false, whatsapp: true });
  assert.ok(!without.pages[0]!.blocks.some((b) => b.type === "newsletter"), "no newsletter when it was turned off");
  assert.equal(without.theme.whatsapp.enabled, true);
  const ids = site.pages.flatMap((p) => p.blocks.map((b) => b.id));
  assert.equal(new Set(ids).size, ids.length);
  // The shop and product pages are the store's own templates.
  assert.equal(site.pages.find((p) => p.kind === "shop")!.blocks[0]!.type, "shop-catalog");
  assert.equal(site.pages.find((p) => p.kind === "product")!.blocks[0]!.type, "product-detail");
  assert.ok(pageChoices.some((choice) => choice.id === "faq" && choice.label === "FAQ"));
});

test("every block and every layout of it can be added with working defaults", () => {
  assert.ok(blockDefinitions.length >= 18, "a full library");
  const ctx = { storeName: "Oak & Thread", catalog: sampleCatalog };
  for (const definition of blockDefinitions) {
    assert.ok(definition.variants.length >= 1, definition.type);
    for (const variant of definition.variants) {
      const block = createBlock(definition.type, variant.id, ctx);
      assert.equal(block.variant, variant.id);
      for (const field of definition.fields) {
        if (field.showIf && !field.showIf(block.props, variant.id)) continue;
        assert.ok(field.key in block.props, `${definition.type}/${variant.id} has a default for ${field.key}`);
      }
    }
  }
  assert.equal(blockDefinition("no-such-block"), undefined);
});

test("a saved site is repaired on load: unknown blocks dropped, missing settings filled in", () => {
  const site = build();
  const raw = structuredClone(site) as unknown as { pages: { blocks: Record<string, unknown>[] }[] };
  raw.pages[0]!.blocks = [
    { id: "b1", type: "hero", variant: "split", props: { title: "Hello" }, style: {} },
    { id: "b2", type: "no-such-block", variant: "x", props: {}, style: {} },
  ];
  const repaired = normalizeSite(raw) as SiteDoc;
  assert.ok(repaired, "repaired, not rejected");
  assert.equal(repaired.pages[0]!.blocks.length, 1);
  const hero = repaired.pages[0]!.blocks[0]!;
  assert.equal(hero.props.title, "Hello", "what was typed is kept");
  assert.equal(typeof hero.props.ctaLabel, "string", "missing settings come from the defaults");
  assert.equal(hero.style.surface, "base");
  assert.equal(normalizeSite({ nonsense: true }), null, "something that is not a site is refused");
});

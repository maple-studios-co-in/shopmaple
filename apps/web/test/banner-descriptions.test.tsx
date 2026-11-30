import assert from "node:assert/strict";
import { test } from "node:test";
import React, { act } from "react";
import { renderToReadableStream, renderToStaticMarkup } from "react-dom/server";
import { JSDOM } from "jsdom";
import {
  authoredArticleSchema, contentPageSchema, homeCollectionTileSchema, homeDetailsSchema, instagramPostSchema, landingBannerKeys,
  storefrontContentSchema, templateMediaItemSchema, type StorefrontContent,
} from "@shopmaple/contracts";
import { CampaignBanner, type CampaignKey } from "../components/campaign-banner";
import { CategoryLanding } from "../components/category-landing";
import { ContentPage } from "../components/content-page";
import { ShopProvider } from "../components/shop-provider";
import Home from "../app/page";
import { defaultStorefrontContent } from "../lib/content-defaults";
import { defaultHomeDetails } from "../lib/home-details-defaults";
import { resolveHomeMerchandising } from "../lib/home-merchandising-defaults";

// Owner, 30 Nov 2026: "until and unless the description is written the person is not able to upload the banner because the
// banner which we have has sometimes the text already written so fix this issue across the website over all banners".
// A banner's picture may now go without a description; where the banner still needs a name, its own words, its title or
// its page give it one, so nothing on the page is left unnamed.

const upload = (letter: string) => `/media/uploads/${letter.repeat(64)}.webp`;
const fresh = () => structuredClone(defaultStorefrontContent) as StorefrontContent;
const parse = (html: string) => new JSDOM(html).window.document;
type Campaign = StorefrontContent["campaigns"][number];
async function drawCampaign(campaign: CampaignKey, edit: (value: Campaign) => void, layout?: "strip") {
  const content = fresh();
  edit(content.campaigns.find((item) => item.key === campaign)!);
  const stream = await renderToReadableStream(await CampaignBanner({ campaign, layout, content: { ...content, version: 3, campaignsAvailable: true } as never }));
  return parse(await new Response(stream).text());
}
/** A finished banner staff uploaded, its words already painted on it, with no description written. */
const finishedBanner = () => ({ desktopImage: upload("a"), mobileImage: upload("b"), alt: "" });
/** The words a campaign shows, which name its banner when the picture has no description. */
const wordsOf = (campaign: Campaign) => campaign.label.trim() || campaign.headline.filter((line) => line.trim()).join(" ");

test("every banner may go without a picture description; other pictures still need one", () => {
  // Campaign banners, the announcement strip included: the whole document saves.
  for (const key of ["sofas-hero", "landing-announcement", "landing-dining-table", "outdoors-hero"] as const) {
    const draft = fresh();
    draft.campaigns.find((item) => item.key === key)!.artwork = finishedBanner();
    assert.ok(storefrontContentSchema.safeParse(draft).success, `${key} saves without a description`);
  }
  // A page's banner, with or without its button's words.
  const page = { slug: "care-guide", title: "Care guide", description: "", body: "", banner: { desktopImage: "/media/a.webp", mobileImage: "/media/b.webp", alt: "", href: "/contact", label: "" } };
  assert.ok(contentPageSchema.safeParse(page).success);
  assert.ok(storefrontContentSchema.safeParse({ ...fresh(), pages: [page] }).success);
  // The category pages' banners on the Artwork screen.
  for (const key of landingBannerKeys) assert.ok(templateMediaItemSchema.safeParse({ key, image: upload("c"), mobileImage: upload("d"), alt: "" }).success, key);
  // The Nimbus collection slides and the homepage's tiles.
  const slide = { heading: "Terra", tagline: "Warm wood", features: ["One", "Two", "Three", "Four"], cta: "Explore", href: "/collections/terra", image: upload("e"), alt: "" };
  assert.ok(homeDetailsSchema.safeParse({ ...defaultHomeDetails, nimbus: { ...defaultHomeDetails.nimbus, slides: [slide] } }).success);
  assert.ok(homeCollectionTileSchema.safeParse({ key: "diwali", title: "Diwali offers", collectionHandle: "sale", image: upload("f"), alt: "", enabled: true }).success);
  // Pictures that are not banners keep their description: a page photo, an Instagram post, an article's cover.
  assert.ok(templateMediaItemSchema.safeParse({ key: "menu-living-feature", image: upload("g"), alt: "A living room" }).success);
  assert.equal(templateMediaItemSchema.safeParse({ key: "menu-living-feature", image: upload("g"), alt: "" }).success, false);
  const post = { href: "https://www.instagram.com/p/abc/", src: upload("h"), alt: "A sofa by a window" };
  assert.ok(instagramPostSchema.safeParse(post).success);
  assert.equal(instagramPostSchema.safeParse({ ...post, alt: "" }).success, false);
  const article = { blog: "news", handle: "a-room", title: "A room", excerpt: "", blocks: [{ id: "intro", type: "paragraph", text: "Hello." }], cover: { src: upload("i"), alt: "An oak chair" } };
  assert.ok(authoredArticleSchema.safeParse(article).success);
  assert.equal(authoredArticleSchema.safeParse({ ...article, cover: { ...article.cover, alt: "" } }).success, false);
  // A description, when written, still keeps out control characters.
  assert.equal(templateMediaItemSchema.safeParse({ key: "sofas-outdoor-banner", image: upload("c"), mobileImage: upload("d"), alt: "a\u0001b" }).success, false);
  assert.equal(homeCollectionTileSchema.safeParse({ key: "diwali", title: "Diwali offers", collectionHandle: "sale", image: upload("f"), alt: "a\u0007b", enabled: true }).success, false);
});

test("a campaign banner without a description: decoration beside its words, described by its words when they are hidden", async () => {
  const withWords = await drawCampaign("sofas-hero", (value) => { value.artwork = finishedBanner(); });
  assert.ok(withWords.querySelector(".campaign-copy h2"), "the banner's words show");
  assert.deepEqual([...withWords.querySelectorAll("[data-artwork] img")].map((img) => img.getAttribute("alt")), ["", ""], "and already speak for the picture");
  let campaign!: Campaign;
  const pictureOnly = await drawCampaign("sofas-hero", (value) => {
    value.artwork = finishedBanner();
    value.look = { words: false, button: false, shade: "none", tone: "light", size: "medium", font: "modern" };
    campaign = value;
  });
  const name = wordsOf(campaign);
  assert.ok(name.length > 0);
  assert.deepEqual([...pictureOnly.querySelectorAll("[data-artwork] img")].map((img) => img.getAttribute("alt")), [name, name], "the picture carries the campaign's words");
  assert.equal(pictureOnly.querySelector("a.campaign-scene")?.getAttribute("aria-label"), name, "and so does the banner's link");
  const described = await drawCampaign("sofas-hero", (value) => { value.artwork = { ...finishedBanner(), alt: "Sofas: up to 40% off" }; });
  assert.equal(described.querySelector("[data-artwork] img")?.getAttribute("alt"), "Sofas: up to 40% off", "a written description is used as it is");
});

test("the announcement strip's whole banner without a description is named by the campaign's words", async () => {
  let campaign!: Campaign;
  const doc = await drawCampaign("landing-announcement", (value) => { value.artwork = { ...finishedBanner(), display: "banner" }; campaign = value; }, "strip");
  const img = doc.querySelector(".campaign-whole-picture img")!;
  const expected = wordsOf(campaign) || campaign.supporting?.trim() || "";
  assert.ok(expected.length > 0);
  assert.equal(img.getAttribute("alt"), expected, "the picture is described by the campaign's words");
  assert.equal(doc.querySelector("section")!.getAttribute("aria-label"), expected);
});

test("a page banner without a description is named by its page's title, or left to its button's words", () => {
  const page = { slug: "care-guide", title: "Care guide", description: "", body: "Text.", banner: { desktopImage: "/media/a.webp", mobileImage: "/media/b.webp", alt: "", href: "/contact", label: "" } };
  const bare = parse(renderToStaticMarkup(<ContentPage page={page} />)).querySelector("a.content-page-banner")!;
  assert.equal(bare.querySelector("img")?.getAttribute("alt"), "Care guide");
  const withButton = parse(renderToStaticMarkup(<ContentPage page={{ ...page, banner: { ...page.banner, label: "Book a visit" } }} />)).querySelector("a.content-page-banner")!;
  assert.equal(withButton.querySelector("img")?.getAttribute("alt"), "", "the button's words name the link");
  assert.equal(withButton.querySelector("span")?.textContent, "Book a visit");
});

test("a category page's banner without a description is named for its page", async () => {
  const media = [{ key: "sofas-outdoor-banner" as const, image: upload("a"), mobileImage: upload("b"), alt: "" }];
  const content = { ...defaultStorefrontContent, templateMedia: media };
  const previous = globalThis.fetch;
  globalThis.fetch = async (input) => {
    const url = new URL(String(input));
    if (url.pathname.endsWith("/api/content/storefront")) return Response.json({ version: 3, content });
    if (url.pathname.endsWith("/api/catalogue/cards")) return Response.json({ published: true, products: [] });
    return Response.json({ code: "NOT_FOUND" }, { status: 404 });
  };
  try {
    const body = await renderToReadableStream(<ShopProvider><CategoryLanding slug="sofas" content={content} /></ShopProvider>, { progressiveChunkSize: Number.POSITIVE_INFINITY });
    await body.allReady;
    const banner = parse(await new Response(body).text()).querySelector(".landing-banner img");
    assert.equal(banner?.getAttribute("src")?.includes("a".repeat(64)), true, "the uploaded banner shows");
    assert.equal(banner?.getAttribute("alt"), "Sofas — find furniture for your space");
  } finally { globalThis.fetch = previous; }
});

test("an offer tile without a description is named by its title; a category tile shows its title already", async () => {
  const content = fresh();
  const merchandising = structuredClone(resolveHomeMerchandising(undefined));
  merchandising.offers[0] = { ...merchandising.offers[0]!, alt: "" };
  merchandising.categories[0] = { ...merchandising.categories[0]!, alt: "" };
  content.homeMerchandising = merchandising;
  const previous = globalThis.fetch;
  globalThis.fetch = async (input) => {
    const url = new URL(String(input));
    if (url.pathname.endsWith("/api/content/storefront")) return Response.json({ version: 2, content });
    if (url.pathname.endsWith("/api/catalogue/cards")) return Response.json({ products: [], published: true });
    return new Response(null, { status: 404 });
  };
  try {
    const stream = await renderToReadableStream(<ShopProvider><Home /></ShopProvider>, { progressiveChunkSize: Number.POSITIVE_INFINITY });
    await stream.allReady;
    const doc = parse(await new Response(stream).text());
    assert.equal(doc.querySelector("[data-offer-tile] img")?.getAttribute("alt"), merchandising.offers[0]!.title);
    const category = doc.querySelector("[data-category-tile]")!;
    assert.equal(category.querySelector("img")?.getAttribute("alt"), "", "its title, written beneath, names it");
    assert.equal(category.querySelector("[data-category-title]")?.textContent, merchandising.categories[0]!.title);
  } finally { globalThis.fetch = previous; }
});

test("staff save a campaign banner whose picture has its own words without writing a description (the owner's case)", async () => {
  const dom = new JSDOM('<div id="root"></div>', { url: "http://localhost:3000/admin" });
  const previousGlobals = { window: globalThis.window, document: globalThis.document, HTMLElement: globalThis.HTMLElement };
  Object.assign(globalThis, { window: dom.window, document: dom.window.document, HTMLElement: dom.window.HTMLElement, IS_REACT_ACT_ENVIRONMENT: true });
  const { createRoot } = await import("react-dom/client");
  const { ContentEditor } = await import("../components/admin/editor");
  const container = dom.window.document.getElementById("root")!;
  const root = createRoot(container);
  const initial = fresh();
  initial.campaigns.find((item) => item.key === "outdoors-hero")!.artwork = finishedBanner();
  const previousFetch = globalThis.fetch;
  const saved: StorefrontContent[] = [];
  globalThis.fetch = async (_input, init) => {
    if (init?.method === "PUT") { const body = JSON.parse(String(init.body)); saved.push(body.content); return Response.json({ version: 5, draft: body.content, publishedVersion: 2, updatedAt: null }); }
    return Response.json({ version: 4, draft: structuredClone(initial), publishedVersion: 2, updatedAt: null });
  };
  const button = (name: string) => {
    const found = [...container.querySelectorAll<HTMLButtonElement>("button")].find((item) => item.textContent?.trim() === name);
    assert.ok(found, `Missing ${name}`);
    return found;
  };
  try {
    await act(async () => root.render(<ContentEditor initialContent={structuredClone(initial)} session={{ user: { id: "staff", email: "publisher@example.invalid", role: "publisher" }, csrfToken: "a".repeat(64) }} onExpired={() => {}} />));
    await act(async () => button("Campaigns").click());
    const select = container.querySelector<HTMLSelectElement>('select[aria-label="Campaign"]')!;
    const index = [...select.options].find((option) => option.textContent === "outdoors hero")!.value;
    await act(async () => { select.value = index; select.dispatchEvent(new dom.window.Event("change", { bubbles: true })); });
    const description = container.querySelector<HTMLInputElement>('input[aria-label="Campaign picture description"]')!;
    assert.equal(description.value, "", "no description written");
    assert.match(description.closest("[data-slot='form-item']")?.textContent ?? "", /Optional/, "the field says it is optional");
    // An edit elsewhere on the banner, then Save draft: the save goes through, with no warning about the description.
    const label = container.querySelector<HTMLInputElement>('input[aria-label="Campaign button label"]')!;
    await act(async () => {
      Object.getOwnPropertyDescriptor(dom.window.HTMLInputElement.prototype, "value")!.set!.call(label, "Shop outdoor furniture");
      label.dispatchEvent(new dom.window.Event("input", { bubbles: true }));
    });
    await act(async () => button("Save draft").click());
    assert.equal(saved.length, 1, "the draft was saved");
    const campaign = saved[0]!.campaigns.find((item) => item.key === "outdoors-hero")!;
    assert.deepEqual([campaign.artwork?.alt, campaign.cta], ["", "Shop outdoor furniture"]);
    assert.ok(storefrontContentSchema.safeParse(saved[0]).success);
    assert.doesNotMatch(container.textContent ?? "", /picture description: it is empty|Add it before you save or publish/);
  } finally {
    await act(async () => root.unmount());
    globalThis.fetch = previousFetch;
    Object.assign(globalThis, previousGlobals);
  }
});

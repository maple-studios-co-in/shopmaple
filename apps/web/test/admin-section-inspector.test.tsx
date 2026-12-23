import assert from "node:assert/strict";
import { test } from "node:test";
import React, { act } from "react";
import { JSDOM } from "jsdom";
import { storefrontContentSchema } from "@shopmaple/contracts";
import { defaultStorefrontContent } from "../lib/content-defaults";

// The section inspector: Edit on a homepage section opens everything that section draws from
// (its text, its artwork, its layout and its motion) in the editor column, beside the live
// preview, instead of sending staff to the Artwork, Merchandising or Campaigns screens.
const dom = new JSDOM('<div id="root"></div>', { url: "http://localhost:3000/admin" });
Object.assign(globalThis, { window: dom.window, document: dom.window.document, HTMLElement: dom.window.HTMLElement, HTMLIFrameElement: dom.window.HTMLIFrameElement, MessageEvent: dom.window.MessageEvent, IS_REACT_ACT_ENVIRONMENT: true });
const { createRoot } = await import("react-dom/client");
const { ContentEditor } = await import("../components/admin/editor");
const { previewMessageSource } = await import("../lib/live-preview");
const container = document.getElementById("root")!;
const token = "eyJzIjoiZWRpdG9yIn0.AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA";

async function until(condition: () => boolean, what: string, limitMs = 5000) {
  const started = Date.now();
  while (!condition()) {
    if (Date.now() - started > limitMs) assert.fail(`Timed out waiting for: ${what}`);
    await act(() => new Promise((resolve) => setTimeout(resolve, 10)));
  }
}
function button(name: string, scope: ParentNode = container) {
  const found = [...scope.querySelectorAll<HTMLButtonElement>("button")].find((b) => b.getAttribute("aria-label") === name || b.textContent?.trim() === name);
  assert.ok(found, `Missing ${name} button`);
  return found;
}
async function click(name: string, scope?: ParentNode) { await act(async () => button(name, scope).click()); }
function field<T extends HTMLElement = HTMLInputElement>(label: string, scope: ParentNode = container) {
  const found = scope.querySelector<T>(`[aria-label="${label}"]`) ?? [...scope.querySelectorAll("label")].find((l) => l.textContent?.trim().startsWith(label))?.control as T | undefined;
  assert.ok(found, `Missing ${label} field`);
  return found;
}
async function type(label: string, value: string, scope?: ParentNode) {
  const input = field(label, scope);
  const proto = input instanceof dom.window.HTMLTextAreaElement ? dom.window.HTMLTextAreaElement.prototype : dom.window.HTMLInputElement.prototype;
  await act(async () => {
    Object.getOwnPropertyDescriptor(proto, "value")!.set!.call(input, value);
    input.dispatchEvent(new dom.window.Event("input", { bubbles: true }));
  });
}
const inspector = () => container.querySelector<HTMLElement>("[data-section-inspector]");
const tabs = () => [...(inspector()?.querySelectorAll('[role="tab"]') ?? [])].map((tab) => tab.textContent?.trim());
async function openTab(name: string) {
  const tab = [...inspector()!.querySelectorAll<HTMLElement>('[role="tab"]')].find((t) => t.textContent?.trim() === name);
  assert.ok(tab, `Missing ${name} tab`);
  await act(async () => tab.click());
}

async function setup() {
  const previous = globalThis.fetch;
  const root = createRoot(container);
  const puts: any[] = [];
  globalThis.fetch = async (input, init) => {
    const path = String(input), method = init?.method ?? "GET";
    const body = init?.body ? JSON.parse(String(init.body)) : undefined;
    if (path === "/api/admin/content" && method === "PUT") { puts.push(body); return Response.json({ version: body.expectedVersion + 1, draft: body.content, publishedVersion: 2, updatedAt: "2026-11-01T09:00:00Z" }); }
    if (path === "/api/admin/content/preview" && method === "POST") return Response.json({ token, version: body.expectedVersion, expiresAt: new Date(Date.now() + 15 * 60_000).toISOString() });
    if (path === "/api/admin/content") return Response.json({ version: 4, draft: structuredClone(defaultStorefrontContent), publishedVersion: 2, updatedAt: "2026-10-26T12:00:00Z" });
    if (path === "/api/admin/media?kind=video") return Response.json({ assets: [testimonialFilm], nextCursor: null });
    if (path.startsWith("/api/products?")) return Response.json({ products: ["loom", "pebble"].map((handle) => ({ id: handle, handle, title: `Product ${handle}`, description: "", category: "chairs", images: [], published: true, source: "fixture", sourceUpdatedAt: "2026-10-26T00:00:00Z", variants: [] })), total: 2, page: 1, limit: 20, mode: "preview", checkoutEnabled: false });
    return Response.json({ products: [], total: 0, page: 1, limit: 24, items: [], mode: "preview", checkoutEnabled: false });
  };
  await act(async () => root.render(
    <ContentEditor
      session={{ user: { id: "editor", email: "editor@example.test", role: "editor" }, csrfToken: "c".repeat(64) }}
      initialContent={defaultStorefrontContent}
      onExpired={() => assert.fail("Unexpected expiry")}
      livePreviewDebounceMs={30}
    />,
  ));
  await until(() => Boolean([...container.querySelectorAll("button")].find((b) => b.textContent?.trim() === "Homepage")), "the editor");
  await click("Homepage");
  return { puts, close: async () => { await act(async () => root.unmount()); globalThis.fetch = previous; } };
}
const card = (key: string) => container.querySelector<HTMLElement>(`[data-section-card="${key}"]`)!;
const filmSha = "f".repeat(64);
const testimonialFilm = { id: "film", sha256: filmSha, kind: "video", label: "Customer story", width: 720, height: 1280, bytes: 9_000_000, mimeType: "video/mp4", durationMs: 21_000, faststart: true, createdAt: "2026-11-12T00:00:00Z", publicAt: null, url: `/media/uploads/${filmSha}.mp4`, previewUrl: `/api/admin/media/${filmSha}/preview` };

test("Edit on Cities opens one inspector with its text, artwork, layout and motion, and saving keeps every change", async () => {
  const app = await setup();
  try {
    await click("Edit Cities", card("cities"));
    assert.equal(inspector()?.getAttribute("data-section-inspector"), "cities");
    assert.equal(container.querySelector("[data-section-card]"), null, "the inspector replaces the section list in the editor column");
    assert.deepEqual(tabs(), ["Content", "Media", "Layout", "Motion"]);

    await type("Cities heading", "Delivering across India");
    await openTab("Media");
    const placements = [...field<HTMLSelectElement>("Artwork placement", inspector()!).options].map((o) => o.textContent);
    assert.equal(placements.length, 18, "every city illustration, and nothing from other sections");
    assert.ok(placements.includes("Delhi city artwork"));
    await type("Desktop image URL", "/media/uploads/delhi-new.webp", inspector()!);
    await openTab("Layout");
    assert.ok(inspector()!.querySelector('[aria-label="City artwork Delhi"]'), "city order and visibility");
    await openTab("Motion");
    const autoplay = field("Automatically move city illustrations", inspector()!);
    await act(async () => autoplay.click());

    await click("Save draft");
    await until(() => app.puts.length === 1, "the save");
    const saved = app.puts[0].content;
    assert.equal(saved.homeDetails.cities.heading, "Delivering across India");
    assert.deepEqual(saved.templateMedia.map((m: { key: string; image: string }) => [m.key, m.image]), [["home-city-delhi", "/media/uploads/delhi-new.webp"]], "only Delhi's artwork is replaced");
    assert.equal(saved.motion.autoplayCities, false);
    const { homeDetails: _d, templateMedia: _t, motion: _m, ...rest } = saved;
    const { homeDetails: _dd, templateMedia: _td, motion: _md, ...untouched } = defaultStorefrontContent as typeof saved;
    assert.deepEqual(rest, JSON.parse(JSON.stringify(untouched)), "nothing else in the draft changes");

    await click("Back to sections");
    assert.equal(inspector(), null);
    await until(() => document.activeElement === button("Edit Cities", card("cities")), "focus back on the Cities card");
  } finally { await app.close(); }
});

test("product rails, banners and Instagram are edited in place, scoped to that one section", async () => {
  const app = await setup();
  try {
    await click("Edit Bestsellers", card("bestsellers"));
    assert.ok(field("Bestsellers heading", inspector()!));
    assert.ok(inspector()!.querySelector('[aria-label="Bestsellers selection"]'));
    assert.equal(inspector()!.querySelector('[aria-label="Chairs selection"]'), null, "only this section's rail");
    assert.ok(container.querySelector('[aria-label="Homepage editor"]'), "still on the Homepage screen");
    await click("Back to sections");

    await click("Edit Dining Banner", card("dining-banner"));
    assert.equal(inspector()?.getAttribute("data-section-inspector"), "dining-banner");
    assert.equal(inspector()!.querySelector('[aria-label="Campaign"]'), null, "no choosing among other campaigns");
    assert.ok(inspector()!.querySelector("[data-campaign-key='landing-dining-table']"));
    await click("Back to sections");

    await click("Edit Instagram", card("instagram"));
    assert.ok(field("Social heading", inspector()!));
    assert.deepEqual(tabs(), ["Content", "Motion"]);
  } finally { await app.close(); }
});

test("Edit in the live preview opens that section's inspector", async () => {
  const app = await setup();
  try {
    await click("Live preview");
    await until(() => Boolean(container.querySelector("iframe[data-live-preview-frame]")), "the preview frame");
    const frameWindow = container.querySelector<HTMLIFrameElement>("iframe[data-live-preview-frame]")!.contentWindow!;
    await act(async () => { dom.window.dispatchEvent(new dom.window.MessageEvent("message", { data: { source: previewMessageSource, type: "select", section: "values" }, origin: "http://localhost:3000", source: frameWindow })); });
    assert.equal(inspector()?.getAttribute("data-section-inspector"), "values");
    assert.ok(field("Quiet luxury title", inspector()!));
  } finally { await app.close(); }
});

test("the three promo banners share one inspector that edits the chosen campaign by name", async () => {
  const app = await setup();
  try {
    await click("Edit Promos", card("promos"));
    const choice = field<HTMLSelectElement>("Campaign", inspector()!);
    assert.deepEqual([...choice.options].map((o) => o.textContent), ["landing dining", "landing storage", "landing consoles"]);
    const storage = [...choice.options].find((o) => o.textContent === "landing storage")!;
    await act(async () => { choice.value = storage.value; choice.dispatchEvent(new dom.window.Event("change", { bubbles: true })); });
    await type("Campaign label", "Storage week", inspector()!);
    await click("Save draft");
    await until(() => app.puts.length === 1, "the save");
    assert.equal(app.puts[0].content.campaigns.find((c: { key: string }) => c.key === "landing-storage").label, "Storage week");
    assert.equal(app.puts[0].content.campaigns.find((c: { key: string }) => c.key === "landing-dining").label, defaultStorefrontContent.campaigns.find((c) => c.key === "landing-dining")!.label);
  } finally { await app.close(); }
});

test("while a campaign schedule is open, the inspector stays put: Back is disabled and Edit in the preview waits", async () => {
  const app = await setup();
  try {
    await click("Live preview");
    await until(() => Boolean(container.querySelector("iframe[data-live-preview-frame]")), "the preview frame");
    await click("Edit Dining Banner", card("dining-banner"));
    await click("Enable schedule", inspector()!);
    assert.equal(button("Back to sections").disabled, true);
    const frameWindow = container.querySelector<HTMLIFrameElement>("iframe[data-live-preview-frame]")!.contentWindow!;
    await act(async () => { dom.window.dispatchEvent(new dom.window.MessageEvent("message", { data: { source: previewMessageSource, type: "select", section: "values" }, origin: "http://localhost:3000", source: frameWindow })); });
    assert.equal(inspector()?.getAttribute("data-section-inspector"), "dining-banner", "the open schedule is not thrown away");
    await click("Cancel schedule edit", inspector()!);
    assert.equal(button("Back to sections").disabled, false);
  } finally { await app.close(); }
});

test("a one-panel section shows no tabs; Instagram has one heading; the inspector shows and hides the section", async () => {
  const app = await setup();
  try {
    await click("Edit Project", card("project"));
    assert.equal(inspector()!.querySelector('[role="tablist"]'), null);
    assert.ok(field("Project heading", inspector()!));
    // The enquiry band starts shown, just above the values (owner, 4 Nov 2026).
    assert.equal(field("Show on the homepage", inspector()!).checked, true);
    await act(async () => field("Show on the homepage", inspector()!).click());
    await click("Back to sections");
    assert.equal(card("project").dataset.hidden, "true", "hidden from the inspector");
    await click("Edit Project", card("project"));
    await act(async () => field("Show on the homepage", inspector()!).click());
    await click("Back to sections");
    assert.equal(card("project").dataset.hidden, undefined, "and shown again");

    await click("Edit Instagram", card("instagram"));
    assert.deepEqual([...inspector()!.querySelectorAll("h2")].map((h) => h.textContent), ["Instagram"]);
    await click("Homepage");
    assert.equal(inspector(), null, "the Homepage item returns to the section list");
  } finally { await app.close(); }
});

test("Pull Up A Chair opens its words, link, photos and descriptions, and saving keeps them valid", async () => {
  const app = await setup();
  try {
    await click("Edit Pull Up A Chair", card("editorial"));
    assert.equal(inspector()?.getAttribute("data-section-inspector"), "editorial");
    assert.deepEqual(tabs(), ["Content", "Media"], "its words and photos, then the four flip photos (owner, 12 Nov 2026)");
    assert.equal(field("Editorial title", inspector()!).value, "Pull up a chair");
    assert.equal(field("Editorial text", inspector()!).value, "There's always something worth staying for.");
    assert.equal(field("Editorial button", inspector()!).value, "Shop Dining");
    assert.equal(field("Editorial link", inspector()!).value, "/collections/dinings");
    assert.match(field("Left image description", inspector()!).value, /marble dining table/);
    assert.match(field("Right image description", inspector()!).value, /pouring coffee/);
    for (const name of ["Left image", "Right image"]) assert.ok(inspector()!.querySelector(`[role="group"] [alt="${name} preview"]`), `${name} is chosen from the media library`);
    await type("Editorial title", "Stay a while", inspector()!);
    await type("Editorial link", "/collections/chairs", inspector()!);
    await type("Right image description", "Friends at a set table", inspector()!);
    await openTab("Media");
    const placements = [...field<HTMLSelectElement>("Artwork placement", inspector()!).options].map((o) => o.textContent);
    assert.deepEqual(placements, ["Editorial flip photo 1", "Editorial flip photo 2", "Editorial flip photo 3", "Editorial flip photo 4"], "only the flip photos this section draws");
    await type("Desktop image URL", "/media/uploads/" + "d".repeat(64) + ".webp", inspector()!);
    await click("Save draft");
    await until(() => app.puts.length === 1, "the save");
    const saved = app.puts[0].content;
    assert.deepEqual(saved.homeDetails.editorial, { ...defaultStorefrontContent.homeDetails!.editorial, title: "Stay a while", href: "/collections/chairs", rightAlt: "Friends at a set table" });
    assert.deepEqual(saved.templateMedia.map((m: { key: string; image: string }) => [m.key, m.image]), [["home-editorial-flip-1", "/media/uploads/" + "d".repeat(64) + ".webp"]]);
    assert.equal(storefrontContentSchema.safeParse(saved).success, true);
  } finally { await app.close(); }
});

test("Free Games opens its words and each game's own switch, words, page and picture, and saving keeps them valid", async () => {
  const app = await setup();
  try {
    await click("Edit Free Games", card("games"));
    assert.equal(inspector()?.getAttribute("data-section-inspector"), "games");
    assert.equal(field("Games heading", inspector()!).value, "Go on, play with our furniture.");
    assert.equal(field("Games button", inspector()!).value, "Play the games");
    assert.equal(field("Game 3 name", inspector()!).value, "Don’t Wake Santa");
    assert.equal(field("Game 3 page", inspector()!).value, "santa");
    for (const n of [1, 2, 3, 4]) assert.ok(inspector()!.querySelector(`[role="group"] [alt="Game ${n} picture preview"]`), `game ${n}'s picture is chosen from the media library`);
    await type("Games heading", "Fancy a quick game?", inspector()!);
    await type("Games small label", "", inspector()!);
    await type("Game 4 line", "Mind the lamp.", inspector()!);
    const santa = field("Show game 3", inspector()!);
    assert.equal(santa.checked, true);
    await act(async () => santa.click());
    await click("Save draft");
    await until(() => app.puts.length === 1, "the save");
    const saved = app.puts[0].content.homeDetails.games;
    assert.equal(saved.heading, "Fancy a quick game?");
    assert.equal(saved.eyebrow, "");
    assert.deepEqual(saved.cards.map((item: { enabled: boolean }) => item.enabled), [true, true, false, true]);
    assert.equal(saved.cards[3].line, "Mind the lamp.");
    assert.equal(storefrontContentSchema.safeParse(app.puts[0].content).success, true);
  } finally { await app.close(); }
});

test("Find Your Feel edits its header and labels, and swaps either product through the catalogue search", async () => {
  const app = await setup();
  try {
    await click("Edit Find Your Feel", card("compare"));
    assert.equal(inspector()?.getAttribute("data-section-inspector"), "compare");
    assert.equal(field("Compare eyebrow", inspector()!).value, "Find your feel");
    assert.equal(field("Compare heading", inspector()!).value, "Two ways to unwind");
    assert.match(field("Compare lede", inspector()!).value, /^Explore distinct silhouettes/);
    assert.equal(field("Left product label", inspector()!).value, "Avelon");
    assert.equal(field("Right product label", inspector()!).value, "Caro");
    assert.match(inspector()!.querySelector("[data-compare-side='left']")!.textContent!, /avelon-chair/);
    assert.match(inspector()!.querySelector("[data-compare-side='right']")!.textContent!, /caro/);
    assert.equal(inspector()!.querySelector('[aria-label="Product catalog"]'), null, "the search opens on request");
    await type("Compare heading", "Two ways to rest", inspector()!);
    await type("Right product label", "Loom", inspector()!);
    await click("Change right product", inspector()!);
    await until(() => Boolean(inspector()!.querySelector('button[aria-label="Use Product loom as right product"]')), "the catalogue results");
    await click("Use Product loom as right product", inspector()!);
    assert.equal(inspector()!.querySelector('[aria-label="Product catalog"]'), null, "choosing closes the search");
    assert.match(inspector()!.querySelector("[data-compare-side='right']")!.textContent!, /loom/);
    await click("Save draft");
    await until(() => app.puts.length === 1, "the save");
    const saved = app.puts[0].content;
    assert.deepEqual(saved.homeDetails.compare, { ...defaultStorefrontContent.homeDetails!.compare, heading: "Two ways to rest", right: { handle: "loom", label: "Loom" } });
    assert.equal(storefrontContentSchema.safeParse(saved).success, true);
  } finally { await app.close(); }
});

test("the testimonial's Media tab chooses its film beside its poster, and saving keeps the film with its running time", async () => {
  const app = await setup();
  try {
    await click("Edit Testimonial", card("testimonial"));
    await openTab("Media");
    const place = inspector()!.querySelector<HTMLElement>('[data-template-film="home-testimonial"]');
    assert.ok(place, "the film is chosen where the testimonial is edited");
    assert.ok(inspector()!.querySelector('select[aria-label="Artwork placement"]'), "beside its poster");
    await click("Choose film", place!);
    await until(() => Boolean([...place!.querySelectorAll("button")].find((b) => b.textContent?.includes("Use film"))), "the film list");
    await act(async () => [...place!.querySelectorAll<HTMLButtonElement>("button")].find((b) => b.textContent?.includes("Use film"))!.click());
    await click("Save draft");
    await until(() => app.puts.length === 1, "the save");
    assert.deepEqual(app.puts[0].content.templateFilms, [{ key: "home-testimonial", src: testimonialFilm.url, durationMs: 21_000 }]);
    assert.equal(storefrontContentSchema.safeParse(app.puts[0].content).success, true);
    await click("Clear film", inspector()!.querySelector<HTMLElement>('[data-template-film="home-testimonial"]')!);
    await click("Save draft");
    await until(() => app.puts.length === 2, "the second save");
    assert.equal(app.puts[1].content.templateFilms, undefined, "clearing the only film leaves no film field");
  } finally { await app.close(); }
});

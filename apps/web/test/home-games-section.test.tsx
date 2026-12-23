import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import test from "node:test";
import React from "react";
import { JSDOM } from "jsdom";
import { renderToReadableStream } from "react-dom/server";
import Home from "../app/page";
import { ShopProvider } from "../components/shop-provider";
import { defaultStorefrontContent } from "../lib/content-defaults";
import { pictureScreen } from "../components/admin/open-picture";
import { pictureTargetPattern } from "../lib/live-preview";
import { pictureChanges } from "../lib/picture-changes";

// "Free games" (owner, 23 Dec 2026): a homepage section that sends visitors to the free browser games on
// maplefurnishers.com/playground. It starts switched off; staff show it, and change every word, in the section builder.
type Content = typeof defaultStorefrontContent;
const tracking = "utm_source=maplefurnishers-shop&utm_medium=home";

async function renderHome(edit?: (content: any) => void) {
  const content = structuredClone(defaultStorefrontContent);
  edit?.(content);
  const previous = globalThis.fetch;
  globalThis.fetch = async (input) => String(input).endsWith("/api/content/storefront")
    ? Response.json({ version: 2, content })
    : new Response(null, { status: 404 });
  try {
    const stream = await renderToReadableStream(<ShopProvider><Home /></ShopProvider>);
    return new JSDOM(await new Response(stream).text()).window.document;
  } finally {
    globalThis.fetch = previous;
  }
}
const show = (content: Content) => { content.homeSections = content.homeSections.map((item) => (item.key as string) === "games" ? { ...item, enabled: true } : item); };
const text = (node: Element | null | undefined) => (node?.textContent ?? "").replace(/\s+/g, " ").trim();
const games = (doc: Document) => {
  const found = doc.querySelector<HTMLElement>('[data-home-section="games"]');
  assert.ok(found, "the homepage has a games section");
  return found;
};
const cards = (section: ParentNode) => [...section.querySelectorAll<HTMLAnchorElement>("[data-game-card]")];
const source = (img: Element | null) => decodeURIComponent(img?.getAttribute("src") ?? "");

test("the games stay off the page until staff show them", async () => {
  const row = defaultStorefrontContent.homeSections.find((item) => (item.key as string) === "games");
  assert.deepEqual(row, { key: "games", enabled: false }, "the section is in the builder, switched off");
  assert.equal((await renderHome()).querySelector('[data-home-section="games"]'), null);
});

test("shown, it sits below the products and offers, with one heading, one button and four games", async () => {
  const doc = await renderHome(show);
  const section = games(doc);
  const order = [...doc.querySelectorAll("[data-home-section]")].map((node) => node.getAttribute("data-home-section"));
  assert.equal(order[order.indexOf("games") - 1], "promos");
  assert.ok(order.indexOf("games") > order.indexOf("bestsellers") && order.indexOf("games") > order.indexOf("chairs"));
  assert.deepEqual([...section.querySelectorAll("h2")].map(text), ["Go on, play with our furniture."]);
  assert.equal(section.querySelector("section")!.getAttribute("aria-label"), "Go on, play with our furniture.");
  const buttons = section.querySelectorAll<HTMLAnchorElement>("[data-games-cta]");
  assert.equal(buttons.length, 1);
  assert.equal(text(buttons[0]), "Play the games (opens in a new tab)");
  assert.equal(buttons[0]!.getAttribute("href"), `https://maplefurnishers.com/playground?${tracking}`);
  assert.deepEqual(cards(section).map((card) => [text(card.querySelector("h3")), card.getAttribute("href")]), [
    ["Chair or Cake", `https://maplefurnishers.com/playground/cake?${tracking}`],
    ["The Workshop", `https://maplefurnishers.com/playground/workshop?${tracking}`],
    ["Don’t Wake Santa", `https://maplefurnishers.com/playground/santa?${tracking}`],
    ["Furnish the flat", `https://maplefurnishers.com/playground/space?${tracking}`],
  ]);
});

test("every link opens beside the shop, says so, and carries no referral code", async () => {
  const section = games(await renderHome(show));
  const links = [...section.querySelectorAll<HTMLAnchorElement>("a")];
  assert.equal(links.length, 5);
  for (const link of links) {
    assert.equal(link.getAttribute("target"), "_blank");
    assert.match(link.getAttribute("rel") ?? "", /noopener/);
    assert.match(text(link), /\(opens in a new tab\)$/);
    assert.equal(new URL(link.href).searchParams.has("via"), false);
  }
});

test("the pictures are the shop's own files, loaded late and named by the words beside them", async () => {
  const section = games(await renderHome(show));
  for (const card of cards(section)) {
    const img = card.querySelector("img")!;
    const file = /\/media\/home\/games-[a-z]+\.webp/.exec(source(img))?.[0];
    assert.ok(file, `a bundled picture: ${source(img)}`);
    assert.ok(existsSync(new URL(`../public${file}`, import.meta.url)), `${file} is in the repository`);
    assert.equal(img.getAttribute("alt"), "", "decoration beside the game's name");
    assert.notEqual(img.getAttribute("loading"), "eager", "they wait until a visitor scrolls near");
    assert.equal(img.hasAttribute("fetchpriority"), false);
  }
});

test("the words promise no counts, dates or prizes", async () => {
  const words = text(games(await renderHome(show)));
  assert.doesNotMatch(words, /\d/);
  assert.doesNotMatch(words, /\b(win|prize|reward|discount|voucher|levels?|christmas|december)\b/i);
});

test("staff change the words, swap a game and switch one off", async () => {
  const section = games(await renderHome((content) => {
    show(content);
    const part = content.homeDetails.games;
    content.homeDetails.games = {
      ...part, eyebrow: "", heading: "Fancy a quick game?", lede: "Mind the sofa.", cta: "Have a go",
      cards: part.cards.map((card: any) => card.game === "santa" ? { ...card, enabled: false }
        : card.game === "space" ? { ...card, title: "Sofa Slide", line: "Hold on tight.", game: "sofa-slide", image: "/media/home/category-dinings.webp" } : card),
    };
  }));
  assert.equal(text(section.querySelector("h2")), "Fancy a quick game?");
  assert.equal(section.querySelector("[data-games-eyebrow]"), null, "an emptied small label leaves no gap");
  assert.equal(text(section.querySelector("[data-games-lede]")), "Mind the sofa.");
  assert.match(text(section.querySelector("[data-games-cta]")), /^Have a go/);
  assert.deepEqual(cards(section).map((card) => text(card.querySelector("h3"))), ["Chair or Cake", "The Workshop", "Sofa Slide"]);
  const swapped = cards(section)[2]!;
  assert.equal(swapped.getAttribute("href"), `https://maplefurnishers.com/playground/sofa-slide?${tracking}`);
  assert.match(source(swapped.querySelector("img")), /category-dinings\.webp/);
});

test("a document published before the section shows nothing new, and one that adds it starts from the defaults", async () => {
  const older = await renderHome((content) => {
    content.homeSections = content.homeSections.filter((item: any) => item.key !== "games");
    delete content.homeDetails.games;
  });
  assert.equal(older.querySelector('[data-home-section="games"]'), null);
  const added = games(await renderHome((content) => { show(content); delete content.homeDetails.games; }));
  assert.equal(text(added.querySelector("h2")), "Go on, play with our furniture.");
  assert.equal(cards(added).length, 4);
});

test("a game's picture clicked in the live preview opens this section, and a new one shows at once", async () => {
  const section = games(await renderHome(show));
  const targets = cards(section).map((card) => card.querySelector("img")!.getAttribute("data-picture-target") ?? "");
  assert.deepEqual(targets, ["games:game-1", "games:game-2", "games:game-3", "games:game-4"]);
  for (const target of targets) assert.match(target, pictureTargetPattern);
  assert.deepEqual(pictureScreen("games:game-2"), { section: "games" });
  const before = structuredClone(defaultStorefrontContent) as any, after = structuredClone(before);
  after.homeDetails.games.cards[1].image = `/media/uploads/${"a".repeat(64)}.webp`;
  assert.deepEqual(pictureChanges(before, after), [{ target: "games:game-2", src: `/api/admin/media/${"a".repeat(64)}/preview` }]);
});

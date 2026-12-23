import assert from "node:assert/strict";
import test from "node:test";
import React from "react";
import { JSDOM } from "jsdom";
import { renderToReadableStream } from "react-dom/server";
import Home from "../app/page";
import { ShopProvider } from "../components/shop-provider";
import { defaultStorefrontContent } from "../lib/content-defaults";

// The bottom of the homepage as the "Maple / Impact Layout" frame (Figma 1049:27656) lays it out:
// the numbers band, the quote, the enquiry card and the values row. Copy still comes from the admin's content document.
const card = (handle: string) => ({ id: handle, handle, title: `Chair ${handle}`, image: `https://store.maplefurnishers.com/media/keeri/${handle}.webp`, pricePaise: 2500000, compareAtPaise: null, priceFrom: false, otherOptionsOnRequest: false, optionCount: 1, category: null, optionNames: [] as string[] });

async function renderHome(edit?: (content: typeof defaultStorefrontContent) => void) {
  const content = structuredClone(defaultStorefrontContent);
  edit?.(content);
  const previous = globalThis.fetch;
  globalThis.fetch = async (input) => {
    const url = new URL(String(input));
    if (url.pathname.endsWith("/api/content/storefront")) return Response.json({ version: 2, content });
    if (url.pathname.endsWith("/api/catalogue/cards")) return Response.json({ products: (url.searchParams.get("handles") ?? "").split(",").map(card), published: true });
    return new Response(null, { status: 404 });
  };
  try {
    const stream = await renderToReadableStream(<ShopProvider><Home /></ShopProvider>);
    return new JSDOM(await new Response(stream).text()).window.document;
  } finally {
    globalThis.fetch = previous;
  }
}
const section = (doc: Document, key: string) => doc.querySelector(`[data-home-section="${key}"]`)!;
const text = (node: Element | null | undefined) => (node?.textContent ?? "").replace(/\s+/g, " ").trim();
/** The testimonial and the enquiry band start hidden (the page closes on the values); staff can show them again. */
const showing = (...keys: string[]) => (content: typeof defaultStorefrontContent) => {
  for (const item of content.homeSections) if (keys.includes(item.key)) item.enabled = true;
};

test("the testimonial leads with one large quote and its author; the full review follows", async () => {
  const testimonial = section(await renderHome(showing("testimonial")), "testimonial");
  assert.equal(text(testimonial.querySelector("[data-quote-text]")), "Getting our sofa made by Maple was a completely hassle-free experience.");
  assert.equal(text(testimonial.querySelector("[data-quote-author]")), "Anjali Gupta — Verified Customer");
  // The customer film was on Shopify and left the store (11 Nov 2026); without a film chosen in the library there is none.
  assert.equal(testimonial.querySelector("video"), null, "no film below the quote");
  assert.equal(testimonial.querySelectorAll("blockquote p").length, 4, "and so does the full review");
  assert.equal(testimonial.querySelector(".home-review-stars"), null, "no star rating: the admin has no rating to show");
  assert.equal(text(testimonial.querySelector("h2")), "Why They Love Us", "the admin's heading stays for screen readers");
});

test("the enquiry is a connect band with a card form that sends an enquiry", async () => {
  const project = section(await renderHome(showing("project")), "project");
  assert.equal(text(project.querySelector("[data-project-eyebrow]")), "Let’s connect");
  assert.equal(text(project.querySelector("h2")), "Have a Space in Mind?");
  assert.equal(text(project.querySelector("[data-project-promise]")), "Quick response We respond within 24 hours.");
  const card = project.querySelector("[data-project-card]")!;
  assert.equal(card.querySelectorAll("input").length, 3);
  assert.match(text(card.querySelector("button")), /^Send enquiry/);
});

test("values end the page with the brand name as a watermark and an Experience Maple button", async () => {
  const values = section(await renderHome(), "values");
  assert.equal(text(values.querySelector("[data-values-watermark]")), "Maple Furnishers");
  assert.equal(values.querySelector("[data-values-watermark]")!.getAttribute("aria-hidden"), "true");
  assert.equal(values.querySelectorAll("h3").length, 4);
  const cta = values.querySelector<HTMLAnchorElement>("[data-values-cta]")!;
  assert.equal(cta.getAttribute("href"), "/our-story");
  assert.equal(text(cta), "Experience Maple");
});

test("a fresh draft follows the frame's order, with the newsletter band above the cities", () => {
  assert.deepEqual(defaultStorefrontContent.homeSections.map((section) => section.key), [
    "hero", "announcement", "difference", "categories", "ticker", "offers", "nimbus", "dining-banner", "instagram", "bestsellers",
    "seating-banner", "chairs", "promos", "games", "editorial", "newsletter", "cities", "compare", "testimonial", "project", "values",
  ]);
});

test("the enquiry form keeps its tall message box and Submit button wherever the card look is not asked for", async () => {
  const { renderToStaticMarkup } = await import("react-dom/server");
  const { HomeProjectForm } = await import("../components/home-forms");
  const plain = new JSDOM(renderToStaticMarkup(<HomeProjectForm />)).window.document;
  assert.equal(text(plain.querySelector("button")), "Submit");
  assert.equal(plain.querySelector("textarea")!.getAttribute("rows"), "6");
  assert.equal(plain.querySelector("[data-project-card]"), null);
  const card = new JSDOM(renderToStaticMarkup(<HomeProjectForm card />)).window.document;
  assert.match(text(card.querySelector("button")), /^Send enquiry/);
  assert.ok(card.querySelector("[data-project-card]"));
});

test("the testimonial's caption stays the figure's last child, and an uploaded poster follows the figure as a still", async () => {
  const testimonial = section(await renderHome(showing("testimonial")), "testimonial");
  assert.equal(testimonial.querySelector("figure")!.lastElementChild!.tagName, "FIGCAPTION");
  assert.equal(testimonial.querySelector("figure ~ img"), null, "no still without an upload");
  const uploaded = section(await renderHome((content) => {
    showing("testimonial")(content);
    content.templateMedia = [{ key: "home-testimonial-poster", image: "/media/uploads/" + "c".repeat(64) + ".webp", alt: "Our customer's room" }];
  }), "testimonial");
  assert.equal(uploaded.querySelector("figure")!.lastElementChild!.tagName, "FIGCAPTION");
  assert.equal(uploaded.querySelector("figure ~ img.home-testimonial-still")?.getAttribute("alt"), "Our customer's room");
});

test("the cities panel shows its eyebrow and heading, with no credits line or pause switch (owner)", async () => {
  const cities = section(await renderHome(), "cities").querySelector(".home-cities")!;
  assert.equal(text(cities.querySelector("h2")), "20+ Cities");
  assert.equal(text(cities.querySelector(".home-eyebrow")), "We Are Serving");
  assert.equal(cities.querySelector('a[href="/media/cities/credits.html"]'), null, "the credits sit in the footer");
  assert.equal(cities.querySelector("[data-marquee-toggle]"), null, "hover and focus hold the row");
  assert.equal(cities.querySelectorAll(".home-city-track figure").length, 10, "ten cities, each drawn once");
});

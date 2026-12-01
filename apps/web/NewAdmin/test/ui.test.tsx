import assert from "node:assert/strict";
import { test } from "node:test";
import React, { act } from "react";
import { installUiDom, press } from "./support/ui-dom";

// The new admin (28 Nov 2026): a shop owner with no technical knowledge sets up the store in three steps, then edits
// it like Odoo's website builder: add sections, type on the page, change colours, preview on a phone, undo.
installUiDom("http://localhost:3000/newadmin");
const { createRoot } = await import("react-dom/client");
const { SiteBuilderApp } = await import("../components/app");
const { createMemoryStore, SiteRepository } = await import("../lib/persistence");
const { createMemoryMedia } = await import("../lib/media");
const { createSiteFromSetup } = await import("../lib/setup");
const { palettePresets } = await import("../lib/palettes");

const container = document.getElementById("root")!;
const settle = (ms = 20) => act(async () => { await new Promise((resolve) => setTimeout(resolve, ms)); });
const named = (element: Element) => (element.getAttribute("aria-label") ?? element.textContent ?? "").trim();
function button(name: string) {
  const found = [...document.querySelectorAll<HTMLElement>("button, [role='tab'], [role='radio']")].find((b) => named(b) === name);
  assert.ok(found, `a control named "${name}"`);
  return found;
}
async function click(element: HTMLElement) {
  await act(async () => {
    element.dispatchEvent(new window.PointerEvent("pointerdown", { bubbles: true, cancelable: true, button: 0, pointerType: "mouse" }));
    element.dispatchEvent(new window.MouseEvent("mousedown", { bubbles: true, cancelable: true, button: 0 }));
    element.dispatchEvent(new window.PointerEvent("pointerup", { bubbles: true, cancelable: true, button: 0, pointerType: "mouse" }));
    element.click();
  });
  await settle();
}
async function type(input: HTMLInputElement, value: string) {
  await act(async () => {
    Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value")!.set!.call(input, value);
    input.dispatchEvent(new window.Event("input", { bubbles: true }));
  });
}
const canvasRoot = () => document.querySelector<HTMLElement>("[data-canvas] [data-site-root]")!;
const sage = palettePresets.find((p) => p.name === "Sage Studio")!;

test("a new owner sets up the store: name, colours with a live preview, pages, then lands in the editor", async () => {
  const storage = createMemoryStore();
  const root = createRoot(container);
  await act(async () => root.render(<SiteBuilderApp storage={storage} media={createMemoryMedia()} buildDelayMs={0} autosaveDelayMs={0} />));
  try {
    assert.match(document.body.textContent ?? "", /Let's build your online store/);
    await click(button("Get started"));

    const name = document.querySelector<HTMLInputElement>("#store-name");
    assert.ok(name, "the store's name is asked first");
    await type(name, "Oak & Thread");
    await click(button("Continue"));

    await click(button("Sage Studio"));
    const preview = document.querySelector<HTMLElement>("[data-setup-preview] [data-site-root]");
    assert.ok(preview, "the colours are shown on a preview of the store");
    assert.equal(preview.style.getPropertyValue("--site-brand"), sage.colors.brand, "the preview takes the chosen palette");
    assert.match(preview.textContent ?? "", /Oak & Thread/, "the preview carries the store's name");
    await click(button("Continue"));

    const faq = [...document.querySelectorAll<HTMLLabelElement>("label")].find((label) => label.textContent?.trim().startsWith("FAQ"));
    const faqBox = faq?.querySelector<HTMLInputElement>("input[type='checkbox']") ?? document.getElementById(faq?.htmlFor ?? "") as HTMLInputElement;
    assert.ok(faqBox?.checked, "the usual pages are suggested");
    await click(faqBox);
    assert.equal(faqBox.checked, false);
    await click(button("Build my store"));
    await settle(50);

    assert.ok(document.querySelector("[data-builder-editor]"), "the editor opens");
    assert.match(canvasRoot().querySelector("header")?.textContent ?? "", /Oak & Thread/);
    assert.equal(canvasRoot().style.getPropertyValue("--site-brand"), sage.colors.brand);
    const saved = new SiteRepository(storage).loadDraft();
    assert.equal(saved?.store.name, "Oak & Thread", "the new store is saved in this browser");
    assert.ok(!saved?.pages.some((page) => page.slug === "faq"), "FAQ was left out");
  } finally {
    await act(async () => root.unmount());
  }
});

test("in the editor: add a section, remove it with Delete, undo, type on the page, recolour, preview on a phone", async () => {
  const storage = createMemoryStore();
  const maple = palettePresets[0]!;
  new SiteRepository(storage).saveDraft(createSiteFromSetup({ storeName: "Oak & Thread", tagline: "", paletteId: maple.id, paletteColors: maple.colors, pages: ["about"], features: { announcement: false, newsletter: true, whatsapp: false } }));
  const root = createRoot(container);
  await act(async () => root.render(<SiteBuilderApp storage={storage} media={createMemoryMedia()} buildDelayMs={0} autosaveDelayMs={0} />));
  try {
    assert.ok(document.querySelector("[data-builder-editor]"), "a saved store opens straight in the editor");
    const count = () => document.querySelectorAll("[data-canvas] [data-block-type='testimonials']").length;
    const before = count();

    await click(button("Add"));
    await click(button("Add Reviews: Review cards"));
    assert.equal(count(), before + 1, "the section is on the page");
    assert.ok(document.querySelector("[data-canvas] [data-selected='true'][data-block-type='testimonials']"), "and selected");

    await act(async () => press(document.querySelector("[data-canvas]")!, "Delete"));
    await settle();
    assert.equal(count(), before, "Delete removes the selected section");
    await click(button("Undo"));
    assert.equal(count(), before + 1, "Undo brings it back");

    const title = document.querySelector<HTMLElement>("[data-canvas] [data-block-type='hero'] [data-edit-field='title']")!;
    const original = title.textContent;
    await act(async () => {
      title.focus();
      title.textContent = "Made by hand";
      title.dispatchEvent(new window.Event("input", { bubbles: true }));
      title.dispatchEvent(new window.FocusEvent("blur"));
      title.dispatchEvent(new window.FocusEvent("focusout", { bubbles: true }));
    });
    await settle();
    assert.equal(new SiteRepository(storage).loadDraft()?.pages[0]!.blocks[0]!.props.title, "Made by hand", "typing on the page saves");
    await click(button("Undo"));
    assert.equal(document.querySelector("[data-canvas] [data-block-type='hero'] [data-edit-field='title']")?.textContent, original);

    await click(button("Theme"));
    const midnight = palettePresets.find((p) => p.name === "Midnight Blue")!;
    await click(button("Midnight Blue"));
    assert.equal(canvasRoot().style.getPropertyValue("--site-brand"), midnight.colors.brand, "the page takes the new colours");

    await click(button("Mobile view"));
    assert.equal(document.querySelector("[data-device-frame]")?.getAttribute("data-device"), "mobile");
  } finally {
    await act(async () => root.unmount());
  }
});

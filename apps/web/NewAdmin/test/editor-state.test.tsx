import assert from "node:assert/strict";
import { test } from "node:test";
import { createBlock } from "../lib/blocks";
import { applyEdit, canRedo, canUndo, createEditorState, redo, undo, type EditorState } from "../lib/editor-state";
import { palettePresets } from "../lib/palettes";
import { createSiteFromSetup } from "../lib/setup";
import { sampleCatalog } from "../lib/catalog";

// Editing a page: add, move, copy and remove sections, change settings, and take any step back (Ctrl+Z) or forward.

const maple = palettePresets[0]!;
const fresh = () => createEditorState(createSiteFromSetup({ storeName: "Oak & Thread", tagline: "", paletteId: maple.id, paletteColors: maple.colors, pages: ["about"], features: { announcement: false, newsletter: true, whatsapp: false } }));
const home = (state: EditorState) => state.doc.pages[0]!;
const types = (state: EditorState) => home(state).blocks.map((b) => b.type);
const ctx = { storeName: "Oak & Thread", catalog: sampleCatalog };

test("sections are added where asked, moved, copied with their own ids, and removed", () => {
  let state = fresh();
  const before = types(state);
  const faq = createBlock("faq", "accordion", ctx);
  state = applyEdit(state, { type: "block/insert", pageId: home(state).id, index: 1, block: faq });
  assert.deepEqual(types(state), [before[0]!, "faq", ...before.slice(1)]);

  state = applyEdit(state, { type: "block/move", pageId: home(state).id, blockId: faq.id, toIndex: 0 });
  assert.equal(types(state)[0]!, "faq");

  state = applyEdit(state, { type: "block/duplicate", pageId: home(state).id, blockId: faq.id });
  const original = home(state).blocks[0]!, copy = home(state).blocks[1]!;
  assert.equal(copy.type, "faq", "the copy sits right after the original");
  assert.notEqual(copy.id, original.id);
  assert.notEqual(copy.props.items, original.props.items, "the copy's questions are its own");
  assert.deepEqual(copy.props.items, original.props.items);

  state = applyEdit(state, { type: "block/remove", pageId: home(state).id, blockId: original.id });
  assert.equal(home(state).blocks.filter((b) => b.type === "faq").length, 1);
  assert.equal(home(state).blocks[0]!.id, copy.id);
});

test("undo and redo step through every change, and a new change clears redo", () => {
  let state = fresh();
  const start = state.doc;
  assert.equal(canUndo(state), false);
  const hero = home(state).blocks[0]!;
  state = applyEdit(state, { type: "block/update", pageId: home(state).id, blockId: hero.id, patch: { props: { title: "Made by hand" } } });
  state = applyEdit(state, { type: "block/update", pageId: home(state).id, blockId: hero.id, patch: { style: { surface: "dark" } } });
  const latest = state.doc;
  state = undo(undo(state));
  assert.deepEqual(state.doc, start, "back to the start");
  assert.equal(canRedo(state), true);
  state = redo(redo(state));
  assert.deepEqual(state.doc, latest, "forward again");
  state = undo(state);
  state = applyEdit(state, { type: "store/update", patch: { name: "Oak & Co" } });
  assert.equal(canRedo(state), false, "a new change ends the old future");
  assert.equal(state.doc.store.name, "Oak & Co");
});

test("typing is one step back, not one per letter; a pause starts a new step", () => {
  let state = fresh();
  const hero = home(state).blocks[0]!;
  const original = hero.props.title;
  const type = (value: string, at: number) =>
    (state = applyEdit(state, { type: "block/update", pageId: home(state).id, blockId: hero.id, patch: { props: { title: value } }, coalesceKey: `text:${hero.id}:title` }, at));
  type("M", 1000);
  type("Ma", 1300);
  type("Map", 1600);
  assert.equal(home(undo(state)).blocks[0]!.props.title, original, "one undo removes the whole word");
  type("Maple", 4000);
  assert.equal(home(undo(state)).blocks[0]!.props.title, "Map", "after a pause, a new step");
});

test("history keeps the last 100 steps", () => {
  let state = fresh();
  for (let i = 0; i < 130; i++) state = applyEdit(state, { type: "store/update", patch: { tagline: `Line ${i}` } });
  let steps = 0;
  while (canUndo(state)) { state = undo(state); steps++; }
  assert.equal(steps, 100);
  assert.equal(state.doc.store.tagline, "Line 29");
});

test("the theme changes in place and can be undone", () => {
  let state = fresh();
  const midnight = palettePresets.find((p) => p.name === "Midnight Blue")!;
  state = applyEdit(state, { type: "theme/update", patch: { palette: { id: midnight.id, colors: midnight.colors } } });
  assert.deepEqual(state.doc.theme.palette.colors, midnight.colors);
  state = applyEdit(state, { type: "theme/update", patch: { buttons: { shape: "pill" } } });
  assert.equal(state.doc.theme.buttons.shape, "pill");
  assert.equal(state.doc.theme.buttons.style, "solid", "other button settings are kept");
  assert.deepEqual(undo(undo(state)).doc.theme.palette.colors, maple.colors);
});

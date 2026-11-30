import assert from "node:assert/strict";
import { test } from "node:test";
import { createMemoryStore, SiteRepository, type KeyValueStore } from "../lib/persistence";
import { palettePresets } from "../lib/palettes";
import { createSiteFromSetup } from "../lib/setup";

// The builder keeps the owner's work in this browser until the store's backend is connected: a draft saved as they
// work, and a numbered version each time they publish.

const maple = palettePresets[0]!;
const site = (name = "Oak & Thread") => createSiteFromSetup({ storeName: name, tagline: "", paletteId: maple.id, paletteColors: maple.colors, pages: ["about"], features: { announcement: false, newsletter: true, whatsapp: false } });

test("a draft is saved and comes back the same", () => {
  const repo = new SiteRepository(createMemoryStore());
  assert.equal(repo.loadDraft(), null, "nothing yet: the owner starts with the setup");
  const doc = site();
  assert.deepEqual(repo.saveDraft(doc), { ok: true });
  assert.deepEqual(repo.loadDraft(), doc);
});

test("a damaged draft is not lost: it is kept aside and the builder starts cleanly", () => {
  const store = createMemoryStore();
  const repo = new SiteRepository(store);
  repo.saveDraft(site());
  store.set(SiteRepository.draftKey, "{ this is not json");
  assert.equal(repo.loadDraft(), null);
  assert.equal(store.get(SiteRepository.backupKey), "{ this is not json", "the damaged text is kept for recovery");
});

test("publishing keeps numbered versions, newest first, at most 20, and any can be restored", () => {
  const repo = new SiteRepository(createMemoryStore(), () => 1_700_000_000_000);
  const first = repo.publish(site("Version one"));
  const second = repo.publish(site("Version two"), "New colours");
  assert.equal(first.number, 1);
  assert.equal(second.number, 2);
  assert.deepEqual(repo.versions().map((v) => [v.number, v.note]), [[2, "New colours"], [1, ""]]);
  assert.equal(repo.loadVersion(first.id)?.store.name, "Version one");
  assert.equal(repo.published()?.store.name, "Version two");
  for (let i = 0; i < 25; i++) repo.publish(site(`Run ${i}`));
  assert.equal(repo.versions().length, 20);
  assert.equal(repo.versions()[0]!.number, 27);
});

test("a full browser storage is reported instead of failing silently", () => {
  const full: KeyValueStore = {
    get: () => null,
    set: () => { throw Object.assign(new Error("The quota has been exceeded."), { name: "QuotaExceededError" }); },
    remove: () => {},
  };
  assert.deepEqual(new SiteRepository(full).saveDraft(site()), { ok: false, reason: "full" });
});

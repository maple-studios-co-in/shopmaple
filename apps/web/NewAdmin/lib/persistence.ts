/**
 * Where the builder keeps the owner's work until the store's backend is connected: in this browser. A draft is saved
 * as they work (Odoo keeps edits only until Save), and each Publish keeps a numbered version that can be restored.
 * The repository talks to a small key-value store, so the API can take its place later.
 */
import { newId, normalizeSite, type SiteDoc } from "./model";

export interface KeyValueStore { get(key: string): string | null; set(key: string, value: string): void; remove(key: string): void }

export function createMemoryStore(): KeyValueStore {
  const data = new Map<string, string>();
  return { get: (key) => data.get(key) ?? null, set: (key, value) => void data.set(key, value), remove: (key) => void data.delete(key) };
}

/** This browser's localStorage, or null where it is blocked (private windows on some browsers). */
export function browserStore(): KeyValueStore | null {
  try {
    const storage = globalThis.localStorage;
    if (!storage) return null;
    const probe = "maple-site-builder:probe";
    storage.setItem(probe, "1");
    storage.removeItem(probe);
    return { get: (key) => storage.getItem(key), set: (key, value) => storage.setItem(key, value), remove: (key) => storage.removeItem(key) };
  } catch {
    return null;
  }
}

export type SaveResult = { ok: true } | { ok: false; reason: "full" | "unavailable" };
export type VersionMeta = { id: string; number: number; note: string; publishedAt: string; storeName: string; pages: number };

const MAX_VERSIONS = 20;
const isQuota = (error: unknown) => error instanceof Error && /quota/i.test(`${error.name} ${error.message}`);

export class SiteRepository {
  static draftKey = "maple-site-builder:draft";
  static draftSavedAtKey = "maple-site-builder:draft-saved-at";
  static backupKey = "maple-site-builder:draft-damaged";
  static versionsKey = "maple-site-builder:versions";
  static versionKey = (id: string) => `maple-site-builder:version:${id}`;

  constructor(private readonly store: KeyValueStore, private readonly now: () => number = () => Date.now()) {}

  private read(key: string) {
    try { return this.store.get(key); } catch { return null; }
  }
  private write(key: string, value: string): SaveResult {
    try {
      this.store.set(key, value);
      return { ok: true };
    } catch (error) {
      return { ok: false, reason: isQuota(error) ? "full" : "unavailable" };
    }
  }

  loadDraft(): SiteDoc | null {
    const text = this.read(SiteRepository.draftKey);
    if (text === null) return null;
    let raw: unknown;
    try { raw = JSON.parse(text); } catch { raw = undefined; }
    const doc = raw === undefined ? null : normalizeSite(raw);
    if (!doc) this.write(SiteRepository.backupKey, text);
    return doc;
  }

  saveDraft(doc: SiteDoc): SaveResult {
    const result = this.write(SiteRepository.draftKey, JSON.stringify(doc));
    if (result.ok) this.write(SiteRepository.draftSavedAtKey, new Date(this.now()).toISOString());
    return result;
  }

  draftSavedAt(): string | null {
    return this.read(SiteRepository.draftSavedAtKey);
  }

  clearDraft() {
    try {
      this.store.remove(SiteRepository.draftKey);
      this.store.remove(SiteRepository.draftSavedAtKey);
    } catch { /* nothing to clear */ }
  }

  versions(): VersionMeta[] {
    try {
      const list = JSON.parse(this.read(SiteRepository.versionsKey) ?? "[]");
      return Array.isArray(list) ? list : [];
    } catch {
      return [];
    }
  }

  publish(doc: SiteDoc, note = ""): VersionMeta {
    const versions = this.versions();
    const number = (versions[0]?.number ?? 0) + 1;
    const meta: VersionMeta = { id: newId("v"), number, note: note.trim().slice(0, 120), publishedAt: new Date(this.now()).toISOString(), storeName: doc.store.name, pages: doc.pages.length };
    let kept = [meta, ...versions];
    for (const dropped of kept.slice(MAX_VERSIONS)) {
      try { this.store.remove(SiteRepository.versionKey(dropped.id)); } catch { /* already gone */ }
    }
    kept = kept.slice(0, MAX_VERSIONS);
    let saved = this.write(SiteRepository.versionKey(meta.id), JSON.stringify(doc));
    // When the browser is full, the oldest versions make room for the newest.
    while (!saved.ok && saved.reason === "full" && kept.length > 1) {
      const oldest = kept.pop()!;
      try { this.store.remove(SiteRepository.versionKey(oldest.id)); } catch { /* already gone */ }
      saved = this.write(SiteRepository.versionKey(meta.id), JSON.stringify(doc));
    }
    this.write(SiteRepository.versionsKey, JSON.stringify(kept));
    return meta;
  }

  loadVersion(id: string): SiteDoc | null {
    const text = this.read(SiteRepository.versionKey(id));
    if (!text) return null;
    try { return normalizeSite(JSON.parse(text)); } catch { return null; }
  }

  published(): SiteDoc | null {
    const latest = this.versions()[0];
    return latest ? this.loadVersion(latest.id) : null;
  }
}

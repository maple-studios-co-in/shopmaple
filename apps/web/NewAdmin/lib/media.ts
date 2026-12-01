/**
 * The owner's uploaded pictures. Kept in this browser's IndexedDB (localStorage is too small for photos) until the
 * backend's media storage is connected; a section stores "upload:<id>" and the builder shows it from here.
 */
export type MediaItem = { id: string; name: string; type: string; size: number; createdAt: string };
export interface MediaStore {
  put(file: Blob, name: string): Promise<string>;
  url(ref: string): Promise<string | null>;
  list(): Promise<MediaItem[]>;
  remove(id: string): Promise<void>;
}

export const isUpload = (ref: string) => ref.startsWith("upload:");
const idOf = (ref: string) => ref.slice("upload:".length);
const makeId = () => globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;

/** Uploads kept in memory for this visit only (tests, and browsers without IndexedDB). */
export function createMemoryMedia(): MediaStore {
  const items = new Map<string, { item: MediaItem; blob: Blob; url?: string }>();
  return {
    async put(file, name) {
      const id = makeId();
      items.set(id, { item: { id, name, type: file.type, size: file.size, createdAt: new Date().toISOString() }, blob: file });
      return `upload:${id}`;
    },
    async url(ref) {
      const entry = items.get(idOf(ref));
      if (!entry) return null;
      entry.url ??= typeof URL.createObjectURL === "function" ? URL.createObjectURL(entry.blob) : "";
      return entry.url;
    },
    async list() { return [...items.values()].map((entry) => entry.item).reverse(); },
    async remove(id) { items.delete(id); },
  };
}

const DB = "maple-site-builder-media";
const STORE = "files";
function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE, { keyPath: "id" });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
function run<T>(mode: IDBTransactionMode, work: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return openDb().then((db) => new Promise<T>((resolve, reject) => {
    const request = work(db.transaction(STORE, mode).objectStore(STORE));
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  }));
}

/** Uploads kept in this browser's IndexedDB, falling back to memory when it is unavailable. */
export function createBrowserMedia(): MediaStore {
  if (typeof indexedDB === "undefined") return createMemoryMedia();
  const fallback = createMemoryMedia();
  const urls = new Map<string, string>();
  return {
    async put(file, name) {
      const id = makeId();
      const item: MediaItem = { id, name, type: file.type, size: file.size, createdAt: new Date().toISOString() };
      try {
        await run("readwrite", (store) => store.put({ ...item, blob: file }));
        return `upload:${id}`;
      } catch {
        return fallback.put(file, name);
      }
    },
    async url(ref) {
      const id = idOf(ref);
      if (urls.has(id)) return urls.get(id)!;
      try {
        const row = await run<{ blob: Blob } | undefined>("readonly", (store) => store.get(id));
        if (!row) return fallback.url(ref);
        const url = URL.createObjectURL(row.blob);
        urls.set(id, url);
        return url;
      } catch {
        return fallback.url(ref);
      }
    },
    async list() {
      try {
        const rows = await run<(MediaItem & { blob: Blob })[]>("readonly", (store) => store.getAll());
        return rows.map(({ blob: _blob, ...item }) => item).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      } catch {
        return fallback.list();
      }
    },
    async remove(id) {
      try { await run("readwrite", (store) => store.delete(id)); } catch { await fallback.remove(id); }
    },
  };
}

/**
 * A photo made ready for the web before it is kept: at most 2400 px on its long side and saved as WebP, so a 12 MB
 * phone photo becomes a few hundred KB. Files that cannot be read as images are returned unchanged.
 */
export async function prepareImage(file: File): Promise<Blob> {
  if (!file.type.startsWith("image/") || file.type === "image/svg+xml" || file.type === "image/gif" || typeof createImageBitmap !== "function") return file;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, 2400 / Math.max(bitmap.width, bitmap.height));
    if (scale === 1 && file.size < 900_000) return file;
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", 0.86));
    return blob && blob.size < file.size ? blob : file;
  } catch {
    return file;
  }
}

/** The main colours of an image file, for "colours from your logo". */
export async function imageColors(src: string, count = 6): Promise<string[]> {
  const { extractColors } = await import("./color");
  const image = new Image();
  image.crossOrigin = "anonymous";
  image.src = src;
  await image.decode();
  const canvas = document.createElement("canvas");
  const size = 96;
  const scale = Math.min(1, size / Math.max(image.naturalWidth, image.naturalHeight));
  canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
  const context = canvas.getContext("2d", { willReadFrequently: true })!;
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  return extractColors(context.getImageData(0, 0, canvas.width, canvas.height).data, count);
}

/**
 * Every change to the site goes through applyEdit, which keeps the steps for Undo and Redo. Typing in one place is
 * gathered into one step, so Undo takes back a word or a sentence rather than a letter; history keeps the last 100 steps.
 */
import { switchVariant } from "./blocks";
import { newId, type Block, type BlockStyle, type MenuItem, type Page, type SavedBlock, type SiteDoc, type StoreInfo, type Theme } from "./model";

type DeepPartial<T> = { [K in keyof T]?: T[K] extends Record<string, unknown> ? DeepPartial<T[K]> : T[K] };
export type BlockPatch = { props?: Record<string, unknown>; style?: Partial<BlockStyle>; variant?: string; label?: string };

export type SiteAction =
  | { type: "block/insert"; pageId: string; index: number; block: Block }
  | { type: "block/update"; pageId: string; blockId: string; patch: BlockPatch; coalesceKey?: string }
  | { type: "block/move"; pageId: string; blockId: string; toIndex: number }
  | { type: "block/duplicate"; pageId: string; blockId: string; newId?: string }
  | { type: "block/remove"; pageId: string; blockId: string }
  | { type: "theme/update"; patch: DeepPartial<Theme>; coalesceKey?: string }
  | { type: "store/update"; patch: Partial<StoreInfo>; coalesceKey?: string }
  | { type: "page/add"; page: Page; index?: number }
  | { type: "page/update"; pageId: string; patch: Partial<Omit<Page, "id" | "blocks">>; coalesceKey?: string }
  | { type: "page/remove"; pageId: string }
  | { type: "page/move"; pageId: string; toIndex: number }
  | { type: "page/set-home"; pageId: string }
  | { type: "menu/set"; menu: MenuItem[]; coalesceKey?: string }
  | { type: "saved/add"; saved: SavedBlock }
  | { type: "saved/remove"; id: string }
  | { type: "doc/replace"; doc: SiteDoc };

export type EditorState = { doc: SiteDoc; past: SiteDoc[]; future: SiteDoc[]; lastKey?: string; lastAt: number };

const HISTORY_LIMIT = 100;
const COALESCE_MS = 1000;

export const createEditorState = (doc: SiteDoc): EditorState => ({ doc, past: [], future: [], lastAt: 0 });
export const canUndo = (state: EditorState) => state.past.length > 0;
export const canRedo = (state: EditorState) => state.future.length > 0;

const isPlainObject = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);
function mergeDeep<T>(target: T, patch: unknown): T {
  if (!isPlainObject(patch) || !isPlainObject(target)) return (patch === undefined ? target : patch) as T;
  const out: Record<string, unknown> = { ...target };
  for (const [key, value] of Object.entries(patch)) out[key] = isPlainObject(value) && isPlainObject(out[key]) ? mergeDeep(out[key], value) : value;
  return out as T;
}

const withPage = (doc: SiteDoc, pageId: string, change: (page: Page) => Page): SiteDoc => {
  let changed = false;
  const pages = doc.pages.map((page) => {
    if (page.id !== pageId) return page;
    const next = change(page);
    changed = next !== page;
    return next;
  });
  return changed ? { ...doc, pages } : doc;
};
const move = <T,>(list: T[], from: number, to: number) => {
  if (from < 0 || from >= list.length) return list;
  const target = Math.max(0, Math.min(list.length - 1, to));
  if (target === from) return list;
  const next = [...list];
  const removed = next.splice(from, 1);
  next.splice(target, 0, ...removed);
  return next;
};
/** Menu items that point at a page that no longer exists are dropped with it. */
const pruneMenu = (menu: MenuItem[], pageId: string): MenuItem[] =>
  menu.filter((item) => item.link !== `page:${pageId}`).map((item) => ({ ...item, children: pruneMenu(item.children, pageId) }));

export function reduceSite(doc: SiteDoc, action: SiteAction): SiteDoc {
  switch (action.type) {
    case "block/insert":
      return withPage(doc, action.pageId, (page) => {
        const blocks = [...page.blocks];
        blocks.splice(Math.max(0, Math.min(blocks.length, action.index)), 0, action.block);
        return { ...page, blocks };
      });
    case "block/update":
      return withPage(doc, action.pageId, (page) => {
        let changed = false;
        const blocks = page.blocks.map((block) => {
          if (block.id !== action.blockId) return block;
          changed = true;
          let next = action.patch.variant && action.patch.variant !== block.variant ? switchVariant(block, action.patch.variant) : block;
          if (action.patch.props) next = { ...next, props: { ...next.props, ...action.patch.props } };
          if (action.patch.style) next = { ...next, style: { ...next.style, ...action.patch.style } };
          if (action.patch.label !== undefined) next = { ...next, label: action.patch.label };
          return next;
        });
        return changed ? { ...page, blocks } : page;
      });
    case "block/move":
      return withPage(doc, action.pageId, (page) => {
        const from = page.blocks.findIndex((b) => b.id === action.blockId);
        const blocks = move(page.blocks, from, action.toIndex);
        return blocks === page.blocks ? page : { ...page, blocks };
      });
    case "block/duplicate":
      return withPage(doc, action.pageId, (page) => {
        const index = page.blocks.findIndex((b) => b.id === action.blockId);
        if (index < 0) return page;
        const copy: Block = { ...structuredClone(page.blocks[index]!), id: action.newId ?? newId("b") };
        const blocks = [...page.blocks];
        blocks.splice(index + 1, 0, copy);
        return { ...page, blocks };
      });
    case "block/remove":
      return withPage(doc, action.pageId, (page) => {
        const blocks = page.blocks.filter((b) => b.id !== action.blockId);
        return blocks.length === page.blocks.length ? page : { ...page, blocks };
      });
    case "theme/update": return { ...doc, theme: mergeDeep(doc.theme, action.patch) };
    case "store/update": return { ...doc, store: { ...doc.store, ...action.patch } };
    case "page/add": {
      const pages = [...doc.pages];
      pages.splice(action.index ?? pages.length, 0, action.page);
      return { ...doc, pages };
    }
    case "page/update": return withPage(doc, action.pageId, (page) => ({ ...page, ...action.patch }));
    case "page/remove": {
      if (action.pageId === doc.homepageId || doc.pages.length <= 1) return doc;
      return { ...doc, pages: doc.pages.filter((p) => p.id !== action.pageId), menu: pruneMenu(doc.menu, action.pageId) };
    }
    case "page/move": {
      const from = doc.pages.findIndex((p) => p.id === action.pageId);
      const pages = move(doc.pages, from, action.toIndex);
      return pages === doc.pages ? doc : { ...doc, pages };
    }
    case "page/set-home": return doc.pages.some((p) => p.id === action.pageId) ? { ...doc, homepageId: action.pageId } : doc;
    case "menu/set": return { ...doc, menu: action.menu };
    case "saved/add": return { ...doc, savedBlocks: [action.saved, ...doc.savedBlocks].slice(0, 40) };
    case "saved/remove": return { ...doc, savedBlocks: doc.savedBlocks.filter((s) => s.id !== action.id) };
    case "doc/replace": return action.doc;
  }
}

/** Applies a change and records it for Undo. Changes with the same coalesce key within a second are one step. */
export function applyEdit(state: EditorState, action: SiteAction, now = Date.now()): EditorState {
  const doc = reduceSite(state.doc, action);
  if (doc === state.doc) return state;
  const key = "coalesceKey" in action ? action.coalesceKey : undefined;
  if (key && key === state.lastKey && now - state.lastAt < COALESCE_MS) return { ...state, doc, future: [], lastAt: now };
  return { doc, past: [...state.past, state.doc].slice(-HISTORY_LIMIT), future: [], lastKey: key, lastAt: now };
}

export function undo(state: EditorState): EditorState {
  if (!canUndo(state)) return state;
  return { doc: state.past[state.past.length - 1]!, past: state.past.slice(0, -1), future: [state.doc, ...state.future], lastKey: undefined, lastAt: 0 };
}

export function redo(state: EditorState): EditorState {
  if (!canRedo(state)) return state;
  return { doc: state.future[0]!, past: [...state.past, state.doc].slice(-HISTORY_LIMIT), future: state.future.slice(1), lastKey: undefined, lastAt: 0 };
}

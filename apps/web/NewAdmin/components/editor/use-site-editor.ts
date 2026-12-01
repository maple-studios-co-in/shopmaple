"use client";
/** The editor's state: the site with its Undo history, the open page, the selected section, saving and versions. */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { blockDefinition, createBlock, type BlockContext } from "@/NewAdmin/lib/blocks";
import { sampleCatalog } from "@/NewAdmin/lib/catalog";
import { applyEdit, canRedo, canUndo, createEditorState, redo as redoState, undo as undoState, type BlockPatch, type SiteAction } from "@/NewAdmin/lib/editor-state";
import { newId, type Block, type Page, type SiteDoc } from "@/NewAdmin/lib/model";
import type { SiteRepository, VersionMeta } from "@/NewAdmin/lib/persistence";
import { getPath, setPath } from "../render/kit";

export type SaveState = "saved" | "saving" | "full" | "error";
export type Toast = { id: number; message: string; undoable?: boolean };

export function useSiteEditor({ initial, repository, autosaveDelayMs }: { initial: SiteDoc; repository: SiteRepository; autosaveDelayMs: number }) {
  const [history, setHistory] = useState(() => createEditorState(initial));
  const doc = history.doc;
  const [pageId, setPageIdState] = useState(initial.homepageId);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [scrollRequest, setScrollRequest] = useState(0);
  const [saveState, setSaveState] = useState<SaveState>("saved");
  const [savedAt, setSavedAt] = useState<string | null>(() => repository.draftSavedAt());
  const [versions, setVersions] = useState<VersionMeta[]>(() => repository.versions());
  const [toast, setToast] = useState<Toast | null>(null);
  const saved = useRef(doc);

  const page: Page = doc.pages.find((p) => p.id === pageId) ?? doc.pages[0]!;
  const selected: Block | null = page.blocks.find((b) => b.id === selectedId) ?? null;
  const ctx: BlockContext = useMemo(() => ({ storeName: doc.store.name, catalog: sampleCatalog }), [doc.store.name]);

  const dispatch = useCallback((action: SiteAction) => setHistory((state) => applyEdit(state, action)), []);
  const notify = useCallback((message: string, undoable = false) => setToast({ id: Date.now(), message, undoable }), []);

  // Saved as the owner works: a moment after the last change, and at once when the tab is hidden or closed.
  const save = useCallback(() => {
    const result = repository.saveDraft(history.doc);
    saved.current = history.doc;
    setSaveState(result.ok ? "saved" : result.reason === "full" ? "full" : "error");
    if (result.ok) setSavedAt(new Date().toISOString());
    return result.ok;
  }, [repository, history.doc]);
  useEffect(() => {
    if (doc === saved.current) return;
    setSaveState("saving");
    const timer = setTimeout(save, autosaveDelayMs);
    return () => clearTimeout(timer);
  }, [doc, save, autosaveDelayMs]);
  useEffect(() => {
    const flush = () => { if (saved.current !== history.doc) save(); };
    const onHide = () => { if (document.visibilityState === "hidden") flush(); };
    window.addEventListener("pagehide", flush);
    document.addEventListener("visibilitychange", onHide);
    return () => { window.removeEventListener("pagehide", flush); document.removeEventListener("visibilitychange", onHide); };
  }, [save, history.doc]);

  const setPageId = useCallback((id: string) => { setPageIdState(id); setSelectedId(null); }, []);
  const select = useCallback((id: string | null, scroll = false) => { setSelectedId(id); if (scroll) setScrollRequest((n) => n + 1); }, []);

  const insert = useCallback((block: Block, index?: number) => {
    const at = index ?? (selected ? page.blocks.findIndex((b) => b.id === selected.id) + 1 : page.blocks.length);
    dispatch({ type: "block/insert", pageId: page.id, index: at, block });
    setSelectedId(block.id);
    setScrollRequest((n) => n + 1);
  }, [dispatch, page, selected]);

  const addBlock = useCallback((type: string, variant: string, index?: number) => {
    const block = createBlock(type, variant, ctx);
    insert(block, index);
    notify(`${blockDefinition(type)?.name ?? "Section"} added`);
    return block;
  }, [ctx, insert, notify]);

  const editText = useCallback((blockId: string, path: string, value: string) => {
    const block = page.blocks.find((b) => b.id === blockId);
    if (!block || String(getPath(block.props, path) ?? "") === value) return;
    const top = path.split(".")[0]!;
    const props = setPath(block.props, path, value);
    dispatch({ type: "block/update", pageId: page.id, blockId, patch: { props: { [top]: props[top] } }, coalesceKey: `text:${blockId}:${path}` });
  }, [dispatch, page]);

  const updateBlock = useCallback((blockId: string, patch: BlockPatch, coalesceKey?: string) => {
    dispatch({ type: "block/update", pageId: page.id, blockId, patch, coalesceKey });
  }, [dispatch, page.id]);

  const removeBlock = useCallback((blockId: string) => {
    const index = page.blocks.findIndex((b) => b.id === blockId);
    dispatch({ type: "block/remove", pageId: page.id, blockId });
    const next = page.blocks[index + 1] ?? page.blocks[index - 1];
    setSelectedId(next && next.id !== blockId ? next.id : null);
    notify("Section removed", true);
  }, [dispatch, notify, page]);

  const duplicateBlock = useCallback((blockId: string) => {
    const id = newId("b");
    dispatch({ type: "block/duplicate", pageId: page.id, blockId, newId: id });
    setSelectedId(id);
    setScrollRequest((n) => n + 1);
    notify("Section copied");
  }, [dispatch, notify, page.id]);

  const moveBlock = useCallback((blockId: string, toIndex: number) => {
    dispatch({ type: "block/move", pageId: page.id, blockId, toIndex });
    setSelectedId(blockId);
    setScrollRequest((n) => n + 1);
  }, [dispatch, page.id]);

  const saveForReuse = useCallback((blockId: string, name: string) => {
    const block = page.blocks.find((b) => b.id === blockId);
    if (!block) return;
    dispatch({ type: "saved/add", saved: { id: newId("s"), name: name.trim() || blockDefinition(block.type)?.name || "Saved section", savedAt: new Date().toISOString(), block: structuredClone(block) } });
    notify("Saved. Find it at the top of Add.");
  }, [dispatch, notify, page.blocks]);

  const undo = useCallback(() => setHistory((state) => undoState(state)), []);
  const redo = useCallback(() => setHistory((state) => redoState(state)), []);

  const publish = useCallback((note: string) => {
    save();
    const meta = repository.publish(history.doc, note);
    setVersions(repository.versions());
    notify(`Version ${meta.number} published`);
    return meta;
  }, [history.doc, notify, repository, save]);

  const restore = useCallback((id: string) => {
    const version = repository.loadVersion(id);
    if (!version) { notify("That version could not be read."); return false; }
    dispatch({ type: "doc/replace", doc: version });
    setPageIdState(version.homepageId);
    setSelectedId(null);
    notify("Version restored as your draft", true);
    return true;
  }, [dispatch, notify, repository]);

  return {
    doc, page, selected, selectedId, scrollRequest, ctx, saveState, savedAt, versions, toast,
    canUndo: canUndo(history), canRedo: canRedo(history),
    dispatch, notify, setToast, setPageId, select, insert, addBlock, editText, updateBlock, removeBlock, duplicateBlock, moveBlock,
    saveForReuse, undo, redo, save, publish, restore,
  };
}
export type SiteEditor = ReturnType<typeof useSiteEditor>;

"use client";
/**
 * The new admin's editor, modelled on Odoo's website builder: the page in the middle, a sidebar with Add, Edit,
 * Layers, Theme and Pages, a top bar with pages, device views, undo/redo, preview and publish.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import {
  Check, ChevronDown, CircleHelp, Eye, ExternalLink, History, Layers, Loader2, Monitor, MoreHorizontal, Paintbrush, PanelsTopLeft,
  Plus, Redo2, RotateCcw, Send, Smartphone, SquarePen, Tablet, TriangleAlert, Undo2, X,
} from "lucide-react";
import { blockDefinition } from "@/NewAdmin/lib/blocks";
import { prepareImage, type MediaStore } from "@/NewAdmin/lib/media";
import type { Block, SiteDoc } from "@/NewAdmin/lib/model";
import type { SiteRepository } from "@/NewAdmin/lib/persistence";
import { Button } from "@/NewAdmin/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/NewAdmin/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/NewAdmin/components/ui/dropdown-menu";
import { Input } from "@/NewAdmin/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/NewAdmin/components/ui/tabs";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/NewAdmin/components/ui/tooltip";
import { cn } from "@/NewAdmin/lib/cn";
import { useSiteFonts } from "../render/site";
import type { Device } from "../render/kit";
import { Canvas } from "./canvas";
import { Checklist, useProgress } from "./checklist";
import { MediaPicker } from "./media-picker";
import { AddPanel, EditPanel, LayersPanel } from "./panels";
import { PagesPanel } from "./pages-panel";
import { SitePreview } from "./preview";
import { ThemePanel, type ThemeSection } from "./theme-panel";
import { useSiteEditor, type SiteEditor } from "./use-site-editor";

type Tab = "add" | "edit" | "layers" | "theme" | "pages";
type Picking = { target: "block"; blockId: string; path: string; kind: "image" | "video"; current: string } | { target: "logo"; kind: "image"; current: string } | null;

function TopButton({ label, onClick, disabled, children, pressed }: { label: string; onClick: () => void; disabled?: boolean; children: React.ReactNode; pressed?: boolean }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button type="button" aria-label={label} aria-pressed={pressed} disabled={disabled} onClick={onClick}
          className={cn("grid size-9 place-items-center rounded-md text-[var(--admin-ink)] hover:bg-[var(--admin-neutral-bg)] disabled:opacity-35", pressed && "bg-card shadow-[var(--admin-shadow-s)]")}>
          {children}
        </button>
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}

function SaveStatus({ editor }: { editor: SiteEditor }) {
  const { saveState } = editor;
  if (saveState === "saving") return <span className="flex items-center gap-1.5 text-[12px] text-[var(--admin-text-muted)]"><Loader2 aria-hidden="true" className="size-3.5 animate-spin" />Saving…</span>;
  if (saveState === "full") return <span role="alert" className="flex items-center gap-1.5 text-[12px] text-[var(--admin-danger)]"><TriangleAlert aria-hidden="true" className="size-3.5" />Browser storage full: remove some uploads</span>;
  if (saveState === "error") return <span role="alert" className="flex items-center gap-1.5 text-[12px] text-[var(--admin-danger)]"><TriangleAlert aria-hidden="true" className="size-3.5" />Not saved: this browser blocks storage</span>;
  return <span className="flex items-center gap-1.5 text-[12px] text-[var(--admin-text-muted)]"><Check aria-hidden="true" className="size-3.5 text-[var(--admin-success)]" />Draft saved</span>;
}

const shortcuts: [string, string][] = [
  ["Ctrl + Z", "Undo"], ["Ctrl + Shift + Z or Ctrl + Y", "Redo"], ["Ctrl + S", "Save now"], ["Delete", "Remove the selected section"],
  ["Ctrl + D", "Copy the selected section"], ["Alt + ↑ / ↓", "Move the selected section"], ["Esc", "Deselect, or leave the preview"], ["?", "Show these shortcuts"],
];

export function Editor({ initial, repository, media, autosaveDelayMs, onStartOver }: { initial: SiteDoc; repository: SiteRepository; media: MediaStore; autosaveDelayMs: number; onStartOver: () => void }) {
  const editor = useSiteEditor({ initial, repository, autosaveDelayMs });
  const { doc, page, selected } = editor;
  useSiteFonts(doc);
  const [tab, setTab] = useState<Tab>("add");
  const [device, setDevice] = useState<Device>("desktop");
  const [insertAt, setInsertAt] = useState<number | null>(null);
  const [themeFocus, setThemeFocus] = useState<ThemeSection | null>(null);
  const [picking, setPicking] = useState<Picking>(null);
  const [saving, setSaving] = useState<Block | null>(null);
  const [saveName, setSaveName] = useState("");
  const [publishing, setPublishing] = useState(false);
  const [note, setNote] = useState("");
  const [showVersions, setShowVersions] = useState(false);
  const [showShortcuts, setShowShortcuts] = useState(false);
  const [confirmStartOver, setConfirmStartOver] = useState(false);
  const [previewing, setPreviewing] = useState(false);
  const progress = useProgress(doc, editor.versions.length);
  const lastSelected = useRef<string | null>(null);

  // Picking a section on the page opens its settings.
  useEffect(() => {
    if (editor.selectedId && editor.selectedId !== lastSelected.current && tab !== "layers") setTab("edit");
    lastSelected.current = editor.selectedId;
  }, [editor.selectedId]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (tab === "theme") progress.mark("colors"); if (tab === "pages") progress.mark("pages"); }, [tab]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (device === "mobile") progress.mark("mobile"); }, [device]); // eslint-disable-line react-hooks/exhaustive-deps

  const pickMedia = useCallback((blockId: string, path: string, kind: "image" | "video") => {
    const block = editor.page.blocks.find((b) => b.id === blockId);
    const current = String(path.split(".").reduce<unknown>((v, k) => (v as Record<string, unknown> | undefined)?.[k], block?.props) ?? "");
    editor.select(blockId);
    setPicking({ target: "block", blockId, path, kind, current });
  }, [editor]);
  const dropMedia = useCallback(async (blockId: string, path: string, file: File) => {
    editor.notify("Adding your photo…");
    const ref = await media.put(await prepareImage(file), file.name);
    editor.editText(blockId, path, ref);
    editor.notify("Photo replaced");
  }, [editor, media]);
  const openChrome = useCallback((part: "header" | "footer" | "announcement") => {
    editor.select(null);
    setTab("theme");
    setThemeFocus(part === "footer" ? "footer" : "header");
  }, [editor]);
  const startSave = useCallback((block: Block) => { setSaving(block); setSaveName(block.label || blockDefinition(block.type)?.name || ""); }, []);

  // Keyboard shortcuts. Typing in a box or on the page keeps its own keys, except undo, redo and save.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const typing = Boolean(target?.closest?.("input, textarea, select, [contenteditable='true'], [contenteditable='plaintext-only'], [role='dialog']"));
      const mod = event.ctrlKey || event.metaKey;
      const key = event.key.toLowerCase();
      if (previewing) { if (event.key === "Escape") setPreviewing(false); return; }
      if (mod && key === "z") { event.preventDefault(); if (event.shiftKey) editor.redo(); else editor.undo(); return; }
      if (mod && key === "y") { event.preventDefault(); editor.redo(); return; }
      if (mod && key === "s") { event.preventDefault(); if (editor.save()) editor.notify("Draft saved"); return; }
      if (typing) return;
      const current = editor.selected;
      if (current && (event.key === "Delete" || event.key === "Backspace")) { event.preventDefault(); editor.removeBlock(current.id); return; }
      if (current && mod && key === "d") { event.preventDefault(); editor.duplicateBlock(current.id); return; }
      if (current && event.altKey && (event.key === "ArrowUp" || event.key === "ArrowDown")) {
        event.preventDefault();
        const index = editor.page.blocks.findIndex((b) => b.id === current.id);
        editor.moveBlock(current.id, index + (event.key === "ArrowUp" ? -1 : 1));
        return;
      }
      if (event.key === "Escape") { editor.select(null); return; }
      if (event.key === "?") setShowShortcuts(true);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [editor, previewing]);

  // The toast goes away by itself.
  useEffect(() => {
    if (!editor.toast) return;
    const timer = setTimeout(() => editor.setToast(null), editor.toast.undoable ? 6000 : 3200);
    return () => clearTimeout(timer);
  }, [editor.toast]); // eslint-disable-line react-hooks/exhaustive-deps

  const devices: [Device, string, typeof Monitor][] = [["desktop", "Computer view", Monitor], ["tablet", "Tablet view", Tablet], ["mobile", "Mobile view", Smartphone]];
  const tabs: [Tab, string, typeof Plus][] = [["add", "Add", Plus], ["edit", "Edit", SquarePen], ["layers", "Layers", Layers], ["theme", "Theme", Paintbrush], ["pages", "Pages", PanelsTopLeft]];

  return (
    <div data-builder-editor className="flex h-dvh flex-col overflow-hidden bg-[var(--admin-canvas)]">
      <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-[var(--admin-line-medium)] bg-[var(--admin-surface)] px-3">
        <div className="flex min-w-0 items-center gap-2">
          {/* The new admin stands on its own (NewAdmin/README.md), so its mark leads nowhere else, the old admin included. */}
          <div className="flex items-center gap-2 px-2 py-1.5">
            <span aria-hidden="true" className="grid size-7 place-items-center rounded-[7px] bg-[var(--admin-accent)] text-[13px] font-bold text-white">M</span>
            <span className="hidden text-[14px] font-semibold xl:inline">Maple Studio</span>
          </div>
          <span aria-hidden="true" className="h-6 w-px bg-[var(--admin-line-medium)]" />
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button type="button" aria-label={`Page: ${page.title}. Switch page`} className="flex max-w-[220px] items-center gap-1.5 rounded-md px-2.5 py-1.5 text-[13.5px] font-medium hover:bg-[var(--admin-neutral-bg)]">
                <span className="truncate">{page.title}</span><ChevronDown aria-hidden="true" className="size-4 shrink-0 text-[var(--admin-text-muted)]" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-64">
              <DropdownMenuLabel>Pages</DropdownMenuLabel>
              {doc.pages.map((p) => (
                <DropdownMenuItem key={p.id} onSelect={() => editor.setPageId(p.id)}>
                  {p.id === page.id ? <Check aria-hidden="true" /> : <span className="size-4" />}<span className="truncate">{p.title}</span>
                  <span className="ml-auto text-[11px] text-[var(--admin-text-muted)]">/{p.kind === "product" ? "products/…" : p.slug}</span>
                </DropdownMenuItem>
              ))}
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={() => setTab("pages")}><PanelsTopLeft aria-hidden="true" /> Manage pages and menu</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        <div role="group" aria-label="Preview size" className="flex items-center gap-0.5 rounded-md bg-[var(--admin-surface-sunken)] p-0.5">
          {devices.map(([key, label, Icon]) => <TopButton key={key} label={label} pressed={device === key} onClick={() => setDevice(key)}><Icon aria-hidden="true" className="size-4" /></TopButton>)}
        </div>
        <div className="flex items-center gap-1.5">
          <TopButton label="Undo" disabled={!editor.canUndo} onClick={editor.undo}><Undo2 aria-hidden="true" className="size-4" /></TopButton>
          <TopButton label="Redo" disabled={!editor.canRedo} onClick={editor.redo}><Redo2 aria-hidden="true" className="size-4" /></TopButton>
          <span className="mx-1 hidden lg:inline-flex"><SaveStatus editor={editor} /></span>
          <TopButton label="Keyboard shortcuts" onClick={() => setShowShortcuts(true)}><CircleHelp aria-hidden="true" className="size-4" /></TopButton>
          <Button type="button" variant="outline" size="sm" onClick={() => setPreviewing(true)}><Eye aria-hidden="true" /> Preview</Button>
          <Button type="button" size="sm" onClick={() => { setNote(""); setPublishing(true); }}><Send aria-hidden="true" /> Publish</Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild><button type="button" aria-label="More" className="grid size-9 place-items-center rounded-md hover:bg-[var(--admin-neutral-bg)]"><MoreHorizontal aria-hidden="true" className="size-4" /></button></DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-60">
              <DropdownMenuItem onSelect={() => setShowVersions(true)}><History aria-hidden="true" /> Version history</DropdownMenuItem>
              <DropdownMenuItem onSelect={() => { editor.save(); window.open(`/newadmin/preview?page=${encodeURIComponent(page.id)}`, "_blank", "noopener"); }}><ExternalLink aria-hidden="true" /> Open the preview in a new tab</DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem variant="destructive" onSelect={() => setConfirmStartOver(true)}><RotateCcw aria-hidden="true" /> Start over with the setup</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>

      <div className="flex min-h-0 flex-1">
        <main className="relative min-w-0 flex-1" aria-label="Page being edited">
          <Canvas editor={editor} device={device} media={media} onAddAt={(index) => { setInsertAt(index); setTab("add"); }}
            onPickMedia={pickMedia} onDropMedia={dropMedia} onOpenChrome={openChrome} onSaveBlock={startSave} />
          <Checklist progress={progress} actions={{
            logo: () => { setTab("theme"); setThemeFocus("store"); },
            home: () => { const home = doc.pages.find((p) => p.id === doc.homepageId); if (home) { editor.setPageId(home.id); const hero = home.blocks[0]; if (hero) setTimeout(() => editor.select(hero.id, true), 0); } },
            colors: () => { setTab("theme"); setThemeFocus("colors"); },
            mobile: () => setDevice("mobile"),
            pages: () => setTab("pages"),
            publish: () => { setNote(""); setPublishing(true); },
          }} />
          {editor.toast ? (
            <div role="status" className="absolute bottom-5 left-1/2 z-30 flex -translate-x-1/2 items-center gap-3 rounded-full bg-[var(--admin-ink)] py-2 pl-4 pr-2 text-[13px] text-white shadow-[var(--admin-shadow-lift)]">
              {editor.toast.message}
              {editor.toast.undoable ? <button type="button" onClick={() => { editor.undo(); editor.setToast(null); }} className="rounded-full bg-white/15 px-3 py-1 font-medium hover:bg-white/25">Undo</button> : null}
              <button type="button" aria-label="Dismiss" onClick={() => editor.setToast(null)} className="grid size-6 place-items-center rounded-full hover:bg-white/15"><X aria-hidden="true" className="size-3.5" /></button>
            </div>
          ) : null}
        </main>
        <aside aria-label="Editing tools" className="flex w-[336px] shrink-0 flex-col overflow-hidden border-l border-[var(--admin-line-medium)] bg-[var(--admin-surface)]">
          <Tabs value={tab} onValueChange={(value) => setTab(value as Tab)} className="flex min-h-0 flex-1 flex-col gap-0">
            <TabsList className="grid h-auto w-full shrink-0 grid-cols-5 rounded-none border-b border-[var(--admin-line-medium)] bg-[var(--admin-surface)] p-1 group-data-[orientation=horizontal]/tabs:h-auto">
              {tabs.map(([key, label, Icon]) => (
                <TabsTrigger key={key} value={key} className="flex h-12 flex-col gap-0.5 rounded-md text-[11px] font-medium data-[state=active]:bg-card data-[state=active]:shadow-[var(--admin-shadow-s)]">
                  <Icon aria-hidden="true" className="size-4" />{label}
                </TabsTrigger>
              ))}
            </TabsList>
            <div className="min-h-0 flex-1 overflow-y-auto">
              <TabsContent value="add" className="m-0"><AddPanel editor={editor} media={media} insertAt={insertAt} onCancelInsert={() => setInsertAt(null)} onAdded={() => setInsertAt(null)} /></TabsContent>
              <TabsContent value="edit" className="m-0"><EditPanel editor={editor} media={media} onPickMedia={pickMedia} onSave={startSave} /></TabsContent>
              <TabsContent value="layers" className="m-0"><LayersPanel editor={editor} onAdd={() => { setInsertAt(null); setTab("add"); }} onOpenChrome={openChrome} /></TabsContent>
              <TabsContent value="theme" className="m-0"><ThemePanel editor={editor} media={media} focus={themeFocus} onPickLogo={() => setPicking({ target: "logo", kind: "image", current: doc.store.logo })} /></TabsContent>
              <TabsContent value="pages" className="m-0"><PagesPanel editor={editor} /></TabsContent>
            </div>
          </Tabs>
        </aside>
      </div>

      <MediaPicker open={picking !== null} kind={picking?.kind ?? "image"} current={picking?.current ?? ""} media={media} onClose={() => setPicking(null)}
        onChoose={(ref) => {
          if (picking?.target === "block") editor.editText(picking.blockId, picking.path, ref);
          if (picking?.target === "logo") { editor.dispatch({ type: "store/update", patch: { logo: ref } }); editor.notify("Logo added. Try the palettes made from it under Colours."); }
          setPicking(null);
        }} />

      <Dialog open={saving !== null} onOpenChange={(open) => { if (!open) setSaving(null); }}>
        <DialogContent className="max-w-[420px] sm:max-w-[420px]">
          <DialogHeader>
            <DialogTitle>Save this section to reuse</DialogTitle>
            <DialogDescription>It appears at the top of Add, with its words and pictures, ready for any page.</DialogDescription>
          </DialogHeader>
          <Input aria-label="Name for the saved section" value={saveName} onChange={(event) => setSaveName(event.target.value)} />
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setSaving(null)}>Cancel</Button>
            <Button type="button" onClick={() => { if (saving) editor.saveForReuse(saving.id, saveName); setSaving(null); }}>Save section</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={publishing} onOpenChange={setPublishing}>
        <DialogContent className="max-w-[480px] sm:max-w-[480px]">
          <DialogHeader>
            <DialogTitle>Publish your store</DialogTitle>
            <DialogDescription>This keeps a numbered version you can go back to. Until the store's backend is connected, versions are kept in this browser and the store is not yet online.</DialogDescription>
          </DialogHeader>
          <Input aria-label="What changed (optional)" placeholder="What changed? e.g. New winter sale banner" value={note} onChange={(event) => setNote(event.target.value)} />
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setPublishing(false)}>Not yet</Button>
            <Button type="button" onClick={() => { editor.publish(note); setPublishing(false); }}><Send aria-hidden="true" /> Publish</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={showVersions} onOpenChange={setShowVersions}>
        <DialogContent className="max-w-[520px] sm:max-w-[520px]">
          <DialogHeader>
            <DialogTitle>Version history</DialogTitle>
            <DialogDescription>Every publish is kept (the last 20). Restoring makes it your draft; Undo takes it back.</DialogDescription>
          </DialogHeader>
          {editor.versions.length ? (
            <ol className="flex max-h-[50vh] flex-col divide-y divide-[var(--admin-line-soft)] overflow-y-auto">
              {editor.versions.map((version) => (
                <li key={version.id} className="flex items-center justify-between gap-3 py-3">
                  <span className="flex flex-col">
                    <span className="text-[13.5px] font-medium">Version {version.number}{version.note ? `: ${version.note}` : ""}</span>
                    <span className="text-[12px] text-[var(--admin-text-muted)]">{new Date(version.publishedAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })} · {version.pages} pages</span>
                  </span>
                  <Button type="button" variant="outline" size="sm" onClick={() => { if (editor.restore(version.id)) setShowVersions(false); }}>Restore</Button>
                </li>
              ))}
            </ol>
          ) : <p className="text-[13px] text-[var(--admin-text-muted)]">Nothing published yet.</p>}
        </DialogContent>
      </Dialog>

      <Dialog open={showShortcuts} onOpenChange={setShowShortcuts}>
        <DialogContent className="max-w-[440px] sm:max-w-[440px]">
          <DialogHeader><DialogTitle>Keyboard shortcuts</DialogTitle><DialogDescription>Everything also has a button; these are quicker.</DialogDescription></DialogHeader>
          <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2.5 text-[13px]">
            {shortcuts.map(([keys, what]) => <div key={keys} className="contents"><dt><kbd className="rounded border border-[var(--admin-line-medium)] bg-[var(--admin-surface-sunken)] px-1.5 py-0.5 font-mono text-[11.5px]">{keys}</kbd></dt><dd>{what}</dd></div>)}
          </dl>
        </DialogContent>
      </Dialog>

      <Dialog open={confirmStartOver} onOpenChange={setConfirmStartOver}>
        <DialogContent className="max-w-[440px] sm:max-w-[440px]">
          <DialogHeader>
            <DialogTitle>Start over with the setup?</DialogTitle>
            <DialogDescription>Your current draft is replaced by a new store from the setup. Published versions stay in Version history.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setConfirmStartOver(false)}>Keep editing</Button>
            <Button type="button" variant="destructive" onClick={() => { setConfirmStartOver(false); onStartOver(); }}>Start over</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {previewing ? <SitePreview doc={doc} media={media} initialPageId={page.id} initialDevice={device} onExit={() => setPreviewing(false)} /> : null}
    </div>
  );
}

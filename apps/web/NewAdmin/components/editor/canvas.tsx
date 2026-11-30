"use client";
/**
 * The page being edited, drawn at the chosen device's width. A computer view is drawn at 1280 px and scaled to fit, so
 * the layout is the real desktop layout even on a small laptop; phone and tablet views are drawn at their own widths.
 * Each section gets a frame: hover outline, name, a toolbar when selected, "+" to add a section above or below, and
 * a drop line when a section is dragged in from the Add panel or moved.
 */
import { useEffect, useLayoutEffect, useRef, useState, type DragEvent, type ReactNode } from "react";
import { ArrowDown, ArrowUp, Bookmark, Copy, EyeOff, GripVertical, Plus, Trash2 } from "lucide-react";
import { blockDefinition, variantOf } from "@/NewAdmin/lib/blocks";
import type { Block } from "@/NewAdmin/lib/model";
import { cn } from "@/NewAdmin/lib/cn";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/NewAdmin/components/ui/tooltip";
import type { MediaStore } from "@/NewAdmin/lib/media";
import { BlockView, SitePage, SiteRoot } from "../render/site";
import { cssEscape, type Device, type RenderCtx } from "../render/kit";
import type { SiteEditor } from "./use-site-editor";

export const deviceWidths: Record<Device, number> = { desktop: 1280, tablet: 820, mobile: 390 };
export const NEW_BLOCK = "application/x-site-block";
export const MOVE_BLOCK = "application/x-site-move";

type Props = {
  editor: SiteEditor; device: Device; media: MediaStore;
  onAddAt: (index: number) => void; onPickMedia: RenderCtx["pickMedia"]; onDropMedia: RenderCtx["dropMedia"];
  onOpenChrome: (part: "header" | "footer" | "announcement") => void; onSaveBlock: (block: Block) => void;
};

function ToolButton({ label, onClick, children, danger, draggable, onDragStart }: { label: string; onClick?: () => void; children: ReactNode; danger?: boolean; draggable?: boolean; onDragStart?: (e: DragEvent) => void }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button type="button" aria-label={label} draggable={draggable} onDragStart={onDragStart}
          onClick={(event) => { event.stopPropagation(); onClick?.(); }}
          className={cn("grid size-8 place-items-center rounded-[6px] text-white hover:bg-white/15", danger && "hover:bg-red-500/80", draggable && "cursor-grab active:cursor-grabbing")}>
          {children}
        </button>
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}

function InsertButton({ position, onClick, counter }: { position: "top" | "bottom"; onClick: () => void; counter: number }) {
  return (
    <div className={cn("pointer-events-none absolute inset-x-0 z-[8] flex justify-center opacity-0 transition-opacity group-hover/frame:opacity-100 focus-within:opacity-100", position === "top" ? "-top-3.5" : "-bottom-3.5")} style={{ transform: `scale(${counter})` }}>
      <button type="button" aria-label="Add a section here" onClick={(event) => { event.stopPropagation(); onClick(); }}
        className="pointer-events-auto flex h-7 items-center gap-1 rounded-full bg-[#2563eb] px-3 text-[12px] font-medium text-white shadow-md hover:bg-[#1d4ed8] [font-family:var(--admin-font-text)]">
        <Plus aria-hidden="true" className="size-3.5" /> Add section
      </button>
    </div>
  );
}

export function Canvas({ editor, device, media, onAddAt, onPickMedia, onDropMedia, onOpenChrome, onSaveBlock }: Props) {
  const { doc, page, selectedId, scrollRequest } = editor;
  const area = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const [available, setAvailable] = useState(1200);
  const [height, setHeight] = useState(0);
  const [hovered, setHovered] = useState<string | null>(null);
  const [drop, setDrop] = useState<number | null>(null);
  const width = deviceWidths[device];
  const scale = Math.min(1, Math.max(0.3, (available - 56) / width));
  const counter = 1 / scale;

  useLayoutEffect(() => {
    const element = area.current;
    if (!element || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(([entry]) => setAvailable(entry?.contentRect.width ?? 1200));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  useLayoutEffect(() => {
    const element = inner.current;
    if (!element || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => setHeight(element.offsetHeight));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  // Brings the selected section into view when it was added, moved or picked from the outline.
  useEffect(() => {
    if (!selectedId || !area.current) return;
    const frame = area.current.querySelector<HTMLElement>(`[data-block-id="${cssEscape(selectedId)}"]`);
    frame?.scrollIntoView?.({ block: "center", behavior: "smooth" });
  }, [scrollRequest]); // eslint-disable-line react-hooks/exhaustive-deps

  const ctx: RenderCtx = {
    doc, catalog: editor.ctx.catalog, mode: "edit", route: { pageId: page.id }, media,
    navigate: () => {}, edit: editor.editText, pickMedia: onPickMedia, dropMedia: onDropMedia, notify: editor.notify,
  };

  const dropIndex = (event: DragEvent, index: number) => {
    const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
    return event.clientY < rect.top + rect.height / 2 ? index : index + 1;
  };
  const accepts = (event: DragEvent) => [...event.dataTransfer.types].some((t) => t === NEW_BLOCK || t === MOVE_BLOCK);
  const onDrop = (event: DragEvent, index: number) => {
    event.preventDefault();
    setDrop(null);
    const fresh = event.dataTransfer.getData(NEW_BLOCK);
    const moving = event.dataTransfer.getData(MOVE_BLOCK);
    if (fresh) {
      const data = JSON.parse(fresh) as { type: string; variant: string; savedId?: string };
      const saved = data.savedId ? doc.savedBlocks.find((s) => s.id === data.savedId) : null;
      if (saved) editor.insert({ ...structuredClone(saved.block), id: `b-${crypto.randomUUID().slice(0, 10)}` }, index);
      else editor.addBlock(data.type, data.variant, index);
    } else if (moving) {
      const from = page.blocks.findIndex((b) => b.id === moving);
      if (from >= 0) editor.moveBlock(moving, index > from ? index - 1 : index);
    }
  };

  const frame = (block: Block, index: number) => {
    const definition = blockDefinition(block.type);
    const selected = block.id === selectedId;
    const hidden = [block.style.hideOnMobile && device === "mobile", block.style.hideOnDesktop && device !== "mobile"].some(Boolean);
    return (
      <div
        key={block.id}
        data-block-frame
        data-block-id={block.id}
        data-block-type={block.type}
        data-selected={selected}
        onClick={() => editor.select(block.id)}
        onMouseEnter={() => setHovered(block.id)}
        onMouseLeave={() => setHovered((h) => (h === block.id ? null : h))}
        onDragOver={(event) => { if (accepts(event)) { event.preventDefault(); setDrop(dropIndex(event, index)); } }}
        onDrop={(event) => onDrop(event, dropIndex(event, index))}
        className={cn("group/frame relative", hidden && "opacity-40")}
      >
        <BlockView block={block} selected={selected} />
        <div aria-hidden="true" className={cn("pointer-events-none absolute inset-0 z-[6] transition-shadow", selected ? "shadow-[inset_0_0_0_2px_#2563eb]" : hovered === block.id && "shadow-[inset_0_0_0_1px_rgb(37_99_235/0.7)]")} style={{ boxShadow: selected ? `inset 0 0 0 ${2 * counter}px #2563eb` : undefined }} />
        {(selected || hovered === block.id) ? (
          <div className="pointer-events-none absolute left-0 top-0 z-[9] origin-top-left" style={{ transform: `scale(${counter})` }}>
            <span className={cn("inline-flex items-center gap-1.5 rounded-br-[6px] px-2.5 py-1 text-[11.5px] font-medium text-white [font-family:var(--admin-font-text)]", selected ? "bg-[#2563eb]" : "bg-[#2563eb]/80")}>
              {block.label || definition?.name}<span className="opacity-75">· {variantOf(block.type, block.variant)?.name}</span>
              {hidden ? <EyeOff aria-hidden="true" className="size-3.5" /> : null}
            </span>
          </div>
        ) : null}
        {selected ? (
          <div className="absolute right-2 top-2 z-[9] origin-top-right" style={{ transform: `scale(${counter})` }} role="toolbar" aria-label={`${definition?.name} actions`}>
            <div className="flex items-center gap-0.5 rounded-[8px] bg-[#111827] p-1 shadow-lg">
              <ToolButton label="Drag to move" draggable onDragStart={(event) => { event.dataTransfer.setData(MOVE_BLOCK, block.id); event.dataTransfer.effectAllowed = "move"; }}><GripVertical className="size-4" aria-hidden="true" /></ToolButton>
              <ToolButton label="Move up" onClick={() => editor.moveBlock(block.id, index - 1)}><ArrowUp className="size-4" aria-hidden="true" /></ToolButton>
              <ToolButton label="Move down" onClick={() => editor.moveBlock(block.id, index + 1)}><ArrowDown className="size-4" aria-hidden="true" /></ToolButton>
              <ToolButton label="Copy this section" onClick={() => editor.duplicateBlock(block.id)}><Copy className="size-4" aria-hidden="true" /></ToolButton>
              <ToolButton label="Save to reuse on other pages" onClick={() => onSaveBlock(block)}><Bookmark className="size-4" aria-hidden="true" /></ToolButton>
              <ToolButton label="Remove this section" danger onClick={() => editor.removeBlock(block.id)}><Trash2 className="size-4" aria-hidden="true" /></ToolButton>
            </div>
          </div>
        ) : null}
        <InsertButton position="top" counter={counter} onClick={() => onAddAt(index)} />
        <InsertButton position="bottom" counter={counter} onClick={() => onAddAt(index + 1)} />
        {drop === index ? <div aria-hidden="true" className="absolute inset-x-0 top-0 z-[10] h-1 -translate-y-1/2 bg-[#2563eb]" style={{ height: 4 * counter }} /> : null}
        {drop === index + 1 && index === page.blocks.length - 1 ? <div aria-hidden="true" className="absolute inset-x-0 bottom-0 z-[10] translate-y-1/2 bg-[#2563eb]" style={{ height: 4 * counter }} /> : null}
      </div>
    );
  };

  const empty = page.blocks.length === 0 ? (
    <div
      onDragOver={(event) => { if (accepts(event)) { event.preventDefault(); setDrop(0); } }}
      onDrop={(event) => onDrop(event, 0)}
      className={cn("m-8 flex flex-col items-center gap-3 rounded-[12px] border-2 border-dashed px-6 py-20 text-center [font-family:var(--admin-font-text)]", drop === 0 ? "border-[#2563eb] bg-[#2563eb]/5" : "border-neutral-300")}
    >
      <p className="text-[17px] font-medium text-neutral-800">This page is empty</p>
      <p className="max-w-sm text-[14px] text-neutral-600">Drag a section here from the panel, or start with one.</p>
      <button type="button" onClick={() => onAddAt(0)} className="mt-2 inline-flex h-10 items-center gap-2 rounded-full bg-[#2563eb] px-5 text-[14px] font-medium text-white"><Plus aria-hidden="true" className="size-4" /> Add a section</button>
    </div>
  ) : null;

  return (
    <div ref={area} data-canvas tabIndex={-1} onDragLeave={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node)) setDrop(null); }}
      className="relative h-full overflow-auto bg-[var(--admin-surface-sunken)] px-7 py-6 outline-none">
      <div className="mx-auto" style={{ width: width * scale, height: height ? height * scale : undefined }}>
        <div
          ref={inner}
          data-device-frame
          data-device={device}
          style={{ width, transform: `scale(${scale})`, transformOrigin: "top left" }}
          onClickCapture={(event) => {
            const target = event.target as HTMLElement;
            const part = target.closest("[data-site-header]") ? "header" : target.closest("[data-site-footer]") ? "footer" : target.closest("[data-site-announcement]") ? "announcement" : null;
            if (part) { event.preventDefault(); onOpenChrome(part); }
          }}
          className={cn("overflow-hidden bg-white shadow-[0_24px_60px_-30px_rgb(0_0_0/0.45)]", device !== "desktop" && "rounded-[22px] ring-8 ring-neutral-900")}
        >
          <SiteRoot ctx={ctx}>
            <SitePage page={page} wrap={frame} after={empty} />
          </SiteRoot>
        </div>
      </div>
    </div>
  );
}

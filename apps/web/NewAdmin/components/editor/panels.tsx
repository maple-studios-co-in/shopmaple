"use client";
/** The Add, Edit and Layers panels of the editor's sidebar. */
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ArrowDown, ArrowUp, Bookmark, ChevronDown, Copy, EyeOff, GripVertical, LayoutTemplate, MousePointerClick, PanelBottom, PanelTop, Plus, Search, Trash2, X } from "lucide-react";
import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { blockCategories, blockDefinition, blockDefinitions, createBlock, switchVariant, variantOf } from "@/NewAdmin/lib/blocks";
import type { MediaStore } from "@/NewAdmin/lib/media";
import { ANIMATIONS, SPACINGS, SURFACES, spacingLabels, surfaceLabels, type Block, type BlockStyle } from "@/NewAdmin/lib/model";
import { surfaceColors } from "@/NewAdmin/lib/palettes";
import { Input } from "@/NewAdmin/components/ui/input";
import { Switch } from "@/NewAdmin/components/ui/switch";
import { cn } from "@/NewAdmin/lib/cn";
import { BlockView, SiteRoot } from "../render/site";
import type { RenderCtx } from "../render/kit";
import { NEW_BLOCK } from "./canvas";
import { Field, FieldControl, Segmented, help, label } from "./fields";
import type { SiteEditor } from "./use-site-editor";

/** A section drawn small in the owner's colours, rendered only when scrolled into view. */
export function BlockThumbnail({ block, editor, media, height = 132 }: { block: Block; editor: SiteEditor; media: MediaStore; height?: number }) {
  const box = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const [width, setWidth] = useState(280);
  useEffect(() => {
    const element = box.current;
    if (!element || typeof IntersectionObserver === "undefined") return;
    setWidth(element.clientWidth || 280);
    const observer = new IntersectionObserver(([entry]) => { if (entry?.isIntersecting) { setVisible(true); observer.disconnect(); } }, { rootMargin: "200px" });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  const ctx: RenderCtx = { doc: editor.doc, catalog: editor.ctx.catalog, mode: "thumbnail", route: { pageId: editor.page.id }, media, navigate: () => {} };
  return (
    <div ref={box} aria-hidden="true" inert className="pointer-events-none relative w-full overflow-hidden rounded-[6px] bg-white ring-1 ring-black/10" style={{ height }}>
      {visible ? (
        <div className="absolute left-0 top-0" style={{ width: 1280, transform: `scale(${width / 1280})`, transformOrigin: "top left" }}>
          <SiteRoot ctx={ctx}><BlockView block={block} /></SiteRoot>
        </div>
      ) : <div className="size-full animate-pulse bg-[var(--admin-surface-sunken)]" />}
    </div>
  );
}

export function AddPanel({ editor, media, insertAt, onCancelInsert, onAdded }: { editor: SiteEditor; media: MediaStore; insertAt: number | null; onCancelInsert: () => void; onAdded: () => void }) {
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const kind = editor.page.kind;
  const samples = useMemo(() => {
    const map = new Map<string, Block>();
    for (const definition of blockDefinitions) for (const variant of definition.variants) map.set(`${definition.type}:${variant.id}`, createBlock(definition.type, variant.id, editor.ctx, `thumb-${definition.type}-${variant.id}`));
    return map;
  }, [editor.ctx]);
  const definitions = blockDefinitions.filter((d) => !d.onlyOn || d.onlyOn.includes(kind));
  const add = (type: string, variant: string) => { editor.addBlock(type, variant, insertAt ?? undefined); onAdded(); };
  const addSaved = (block: Block) => { editor.insert({ ...structuredClone(block), id: `b-${crypto.randomUUID().slice(0, 10)}` }, insertAt ?? undefined); editor.notify("Saved section added"); onAdded(); };
  const position = insertAt === null ? null : insertAt === 0 ? "at the top of the page" : insertAt >= editor.page.blocks.length ? "at the end of the page" : `after “${blockDefinition(editor.page.blocks[insertAt - 1]!.type)?.name}”`;
  const savedMatches = editor.doc.savedBlocks.filter((s) => !q || s.name.toLowerCase().includes(q));
  return (
    <div className="flex flex-col gap-4 p-4">
      <div className="relative">
        <Search aria-hidden="true" className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-[var(--admin-text-muted)]" />
        <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search sections: reviews, sale, FAQ…" aria-label="Search sections" className="h-9 pl-8 text-[13px]" />
      </div>
      {position ? (
        <div role="status" className="flex items-center justify-between gap-2 rounded-md bg-[#2563eb]/10 px-3 py-2 text-[12.5px] text-[#1e40af]">
          <span>New section goes {position}.</span>
          <button type="button" onClick={onCancelInsert} aria-label="Add at the usual place instead" className="grid size-6 place-items-center rounded hover:bg-[#2563eb]/15"><X aria-hidden="true" className="size-3.5" /></button>
        </div>
      ) : <p className={help}>Click Add, or drag a section onto the page where you want it.</p>}
      {savedMatches.length ? (
        <section className="flex flex-col gap-2">
          <h3 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--admin-text-muted)]">Your saved sections</h3>
          {savedMatches.map((saved) => (
            <div key={saved.id} draggable onDragStart={(event) => event.dataTransfer.setData(NEW_BLOCK, JSON.stringify({ type: saved.block.type, variant: saved.block.variant, savedId: saved.id }))}
              className="flex flex-col gap-2 rounded-[8px] border border-[var(--admin-line-medium)] bg-card p-2">
              <BlockThumbnail block={saved.block} editor={editor} media={media} height={96} />
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 truncate text-[12.5px] font-medium"><Bookmark aria-hidden="true" className="size-3.5" />{saved.name}</span>
                <span className="flex gap-1">
                  <button type="button" aria-label={`Delete saved section ${saved.name}`} onClick={() => editor.dispatch({ type: "saved/remove", id: saved.id })} className="grid size-7 place-items-center rounded text-[var(--admin-text-muted)] hover:bg-red-50 hover:text-red-700"><Trash2 aria-hidden="true" className="size-3.5" /></button>
                  <button type="button" aria-label={`Add saved section ${saved.name}`} onClick={() => addSaved(saved.block)} className="inline-flex h-7 items-center gap-1 rounded-md bg-[var(--admin-ink)] px-2.5 text-[12px] font-medium text-white"><Plus aria-hidden="true" className="size-3.5" />Add</button>
                </span>
              </div>
            </div>
          ))}
        </section>
      ) : null}
      {blockCategories.map((category) => {
        const cards = definitions.filter((d) => d.category === category.id).flatMap((definition) => definition.variants
          .filter((variant) => !q || [definition.name, definition.description, variant.name, variant.description, ...definition.keywords].join(" ").toLowerCase().includes(q))
          .map((variant) => ({ definition, variant })));
        if (!cards.length) return null;
        return (
          <section key={category.id} className="flex flex-col gap-2" aria-label={category.label}>
            <h3 className="sticky top-0 z-[1] -mx-4 bg-[var(--admin-surface)] px-4 py-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--admin-text-muted)]">{category.label}</h3>
            {cards.map(({ definition, variant }) => (
              <div key={`${definition.type}:${variant.id}`} draggable
                onDragStart={(event) => { event.dataTransfer.setData(NEW_BLOCK, JSON.stringify({ type: definition.type, variant: variant.id })); event.dataTransfer.effectAllowed = "copy"; }}
                className="group flex cursor-grab flex-col gap-2 rounded-[8px] border border-[var(--admin-line-medium)] bg-card p-2 transition-shadow hover:shadow-[var(--admin-shadow-m)] active:cursor-grabbing">
                <BlockThumbnail block={samples.get(`${definition.type}:${variant.id}`)!} editor={editor} media={media} />
                <div className="flex items-start justify-between gap-2 px-0.5">
                  <span className="flex min-w-0 flex-col">
                    <span className="text-[12.5px] font-medium leading-snug">{definition.name}: {variant.name}</span>
                    <span className="text-[11.5px] leading-snug text-[var(--admin-text-muted)]">{variant.description}</span>
                  </span>
                  <button type="button" aria-label={`Add ${definition.name}: ${variant.name}`} onClick={() => add(definition.type, variant.id)}
                    className="inline-flex h-7 shrink-0 items-center gap-1 rounded-md bg-[var(--admin-ink)] px-2.5 text-[12px] font-medium text-white hover:bg-[var(--admin-accent)]">
                    <Plus aria-hidden="true" className="size-3.5" />Add
                  </button>
                </div>
              </div>
            ))}
          </section>
        );
      })}
      {q && !definitions.some((d) => [d.name, d.description, ...d.keywords, ...d.variants.map((v) => v.name)].join(" ").toLowerCase().includes(q)) ? <p className={help}>No section matches “{query}”.</p> : null}
    </div>
  );
}

export function Group({ title, children, defaultOpen = true }: { title: string; children: ReactNode; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <section className="border-b border-[var(--admin-line-soft)]">
      <h3><button type="button" aria-expanded={open} onClick={() => setOpen((o) => !o)} className="flex w-full items-center justify-between px-4 py-3 text-[12px] font-semibold uppercase tracking-[0.1em] text-[var(--admin-text-muted)] hover:text-[var(--admin-ink)]">
        {title}<ChevronDown aria-hidden="true" className={cn("size-4 transition-transform", !open && "-rotate-90")} />
      </button></h3>
      {open ? <div className="flex flex-col gap-4 px-4 pb-5">{children}</div> : null}
    </section>
  );
}

const IconButton = ({ label: name, onClick, children, disabled, danger }: { label: string; onClick: () => void; children: ReactNode; disabled?: boolean; danger?: boolean }) => (
  <button type="button" aria-label={name} title={name} disabled={disabled} onClick={onClick} className={cn("grid size-8 place-items-center rounded-md border border-[var(--admin-line-medium)] bg-card text-[var(--admin-ink)] hover:bg-[var(--admin-neutral-bg)] disabled:opacity-35", danger && "hover:border-red-300 hover:bg-red-50 hover:text-red-700")}>{children}</button>
);

export function EditPanel({ editor, media, onPickMedia, onSave }: { editor: SiteEditor; media: MediaStore; onPickMedia: (blockId: string, path: string, kind: "image" | "video") => void; onSave: (block: Block) => void }) {
  const block = editor.selected;
  if (!block) {
    return (
      <div className="flex flex-col items-center gap-3 px-6 py-14 text-center">
        <span className="grid size-12 place-items-center rounded-full bg-[var(--admin-neutral-bg)]"><MousePointerClick aria-hidden="true" className="size-5" /></span>
        <p className="text-[14px] font-medium">Click any section on the page</p>
        <p className={help}>Its words, pictures, layout and colours appear here. Click words on the page to type over them.</p>
      </div>
    );
  }
  const definition = blockDefinition(block.type)!;
  const index = editor.page.blocks.findIndex((b) => b.id === block.id);
  const update = (patch: Parameters<SiteEditor["updateBlock"]>[1], key?: string) => editor.updateBlock(block.id, patch, key);
  const style = (patch: Partial<BlockStyle>) => update({ style: patch });
  const colors = editor.doc.theme.palette.colors;
  return (
    <div className="flex flex-col">
      <div className="flex flex-col gap-3 border-b border-[var(--admin-line-soft)] p-4">
        <div className="flex flex-col gap-0.5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--admin-text-muted)]">Selected section</p>
          <h2 className="text-[17px] font-semibold">{block.label || definition.name}</h2>
          <p className={help}>{definition.description}</p>
        </div>
        <div className="flex gap-1.5">
          <IconButton label="Move up" disabled={index === 0} onClick={() => editor.moveBlock(block.id, index - 1)}><ArrowUp aria-hidden="true" className="size-4" /></IconButton>
          <IconButton label="Move down" disabled={index === editor.page.blocks.length - 1} onClick={() => editor.moveBlock(block.id, index + 1)}><ArrowDown aria-hidden="true" className="size-4" /></IconButton>
          <IconButton label="Copy this section" onClick={() => editor.duplicateBlock(block.id)}><Copy aria-hidden="true" className="size-4" /></IconButton>
          <IconButton label="Save to reuse on other pages" onClick={() => onSave(block)}><Bookmark aria-hidden="true" className="size-4" /></IconButton>
          <IconButton label="Remove this section" danger onClick={() => editor.removeBlock(block.id)}><Trash2 aria-hidden="true" className="size-4" /></IconButton>
        </div>
      </div>
      {definition.variants.length > 1 ? (
        <Group title="Layout">
          <p className={help}>Switching keeps your words and pictures.</p>
          <div role="radiogroup" aria-label="Layout" className="grid grid-cols-2 gap-2">
            {definition.variants.map((variant) => (
              <button key={variant.id} type="button" role="radio" aria-checked={block.variant === variant.id} aria-label={variant.name} onClick={() => update({ variant: variant.id })}
                className={cn("flex flex-col gap-1.5 rounded-[8px] border p-1.5 text-left", block.variant === variant.id ? "border-[var(--admin-accent)] ring-1 ring-[var(--admin-accent)]" : "border-[var(--admin-line-medium)] hover:border-[var(--admin-line)]")}>
                <BlockThumbnail block={switchVariant(block, variant.id)} editor={editor} media={media} height={72} />
                <span className="px-0.5 text-[11.5px] font-medium leading-tight">{variant.name}</span>
              </button>
            ))}
          </div>
        </Group>
      ) : null}
      <Group title="Content">
        {definition.fields.map((spec) => (
          <FieldControl key={spec.key} spec={spec} value={block.props[spec.key]} path={spec.key} props={block.props} variant={block.variant}
            ctx={{ editor, blockId: block.id, pickMedia: (path, kind) => onPickMedia(block.id, path, kind) }}
            onChange={(value, coalesce) => update({ props: { [spec.key]: value } }, coalesce ? `field:${block.id}:${spec.key}` : undefined)} />
        ))}
      </Group>
      <Group title="Look">
        <Field title="Background">
          <div role="radiogroup" aria-label="Background" className="grid grid-cols-5 gap-1.5">
            {SURFACES.map((surface) => {
              const s = surfaceColors(colors, surface);
              return (
                <button key={surface} type="button" role="radio" aria-checked={block.style.surface === surface} aria-label={`${surfaceLabels[surface]} background`} title={surfaceLabels[surface]} onClick={() => style({ surface })}
                  className={cn("flex h-12 flex-col items-center justify-center gap-0.5 rounded-[6px] text-[11px] font-semibold ring-1 ring-black/10", block.style.surface === surface && "ring-2 ring-[var(--admin-accent)] ring-offset-1")} style={{ background: s.bg, color: s.text }}>
                  Aa<span className="h-1.5 w-5 rounded-full" style={{ background: s.buttonBg }} />
                </button>
              );
            })}
          </div>
        </Field>
        <Field title="Space above"><Segmented label="Space above" value={block.style.paddingTop} options={SPACINGS.map((s) => [s, s === "none" ? "0" : s.toUpperCase()])} onChange={(paddingTop) => style({ paddingTop })} /></Field>
        <Field title="Space below"><Segmented label="Space below" value={block.style.paddingBottom} options={SPACINGS.map((s) => [s, s === "none" ? "0" : s.toUpperCase()])} onChange={(paddingBottom) => style({ paddingBottom })} /></Field>
        <p className={cn(help, "-mt-2")}>{spacingLabels[block.style.paddingTop]} above, {spacingLabels[block.style.paddingBottom].toLowerCase()} below.</p>
        <Field title="Width"><Segmented label="Width" value={block.style.width} options={[["narrow", "Narrow"], ["regular", "Regular"], ["full", "Full"]]} onChange={(width) => style({ width })} /></Field>
        <Field title="Line up text"><Segmented label="Line up text" value={block.style.align} options={[["start", "Left"], ["center", "Centre"]]} onChange={(align) => style({ align })} /></Field>
        <Field title="When it scrolls into view" hint="Visitors see this; the editor shows sections at once."><Segmented label="When it scrolls into view" value={block.style.animation} options={ANIMATIONS.map((a) => [a, { none: "Still", fade: "Fade in", rise: "Rise in" }[a]])} onChange={(animation) => style({ animation })} /></Field>
        <div className="flex flex-col gap-2.5">
          <span className={label}>Show on</span>
          <label className="flex items-center justify-between gap-3 text-[13px]">Phones<Switch checked={!block.style.hideOnMobile} onCheckedChange={(on) => style({ hideOnMobile: !on })} aria-label="Show on phones" /></label>
          <label className="flex items-center justify-between gap-3 text-[13px]">Tablets and computers<Switch checked={!block.style.hideOnDesktop} onCheckedChange={(on) => style({ hideOnDesktop: !on })} aria-label="Show on tablets and computers" /></label>
        </div>
      </Group>
      <Group title="Advanced" defaultOpen={false}>
        <Field title="Name in the outline" hint="Only you see this name." htmlFor="section-label"><Input id="section-label" value={block.label} placeholder={definition.name} onChange={(event) => update({ label: event.target.value }, `label:${block.id}`)} className="h-9 text-[13px]" /></Field>
        <Field title="Link name" hint="Buttons can jump here with #name." htmlFor="section-anchor"><Input id="section-anchor" value={block.style.anchor} placeholder="e.g. reviews" onChange={(event) => update({ style: { anchor: event.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-").slice(0, 40) } }, `anchor:${block.id}`)} className="h-9 text-[13px]" /></Field>
      </Group>
    </div>
  );
}

function LayerRow({ block, index, editor }: { block: Block; index: number; editor: SiteEditor }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: block.id });
  const definition = blockDefinition(block.type);
  const selected = editor.selectedId === block.id;
  const name = block.label || definition?.name || block.type;
  return (
    <li ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn("flex items-center gap-1 rounded-md border pr-1", selected ? "border-[var(--admin-accent)] bg-[var(--admin-accent-tint)]" : "border-transparent bg-card hover:border-[var(--admin-line-medium)]", isDragging && "relative z-10 shadow-[var(--admin-shadow-m)]")}>
      <button type="button" aria-label={`Drag to reorder: ${name}`} className="grid h-11 w-7 shrink-0 cursor-grab place-items-center text-[var(--admin-text-faint)]" {...attributes} {...listeners}><GripVertical aria-hidden="true" className="size-4" /></button>
      <button type="button" onClick={() => editor.select(block.id, true)} aria-current={selected || undefined} className="flex min-w-0 flex-1 items-center gap-2.5 py-1.5 text-left">
        <span className="grid size-7 shrink-0 place-items-center rounded-[5px] bg-[var(--admin-neutral-bg)] text-[11px] font-semibold tabular-nums text-[var(--admin-text-muted)]">{index + 1}</span>
        <span className="flex min-w-0 flex-col">
          <span className="truncate text-[13px] font-medium">{name}</span>
          <span className="truncate text-[11.5px] text-[var(--admin-text-muted)]">{variantOf(block.type, block.variant)?.name}</span>
        </span>
      </button>
      {block.style.hideOnMobile || block.style.hideOnDesktop ? <span title={block.style.hideOnMobile ? "Hidden on phones" : "Hidden on computers"} className="text-[var(--admin-text-muted)]"><EyeOff aria-label={block.style.hideOnMobile ? "Hidden on phones" : "Hidden on computers"} className="size-3.5" /></span> : null}
      <button type="button" aria-label={`Remove ${name}`} onClick={() => editor.removeBlock(block.id)} className="grid size-7 place-items-center rounded text-[var(--admin-text-muted)] hover:bg-red-50 hover:text-red-700"><Trash2 aria-hidden="true" className="size-3.5" /></button>
    </li>
  );
}

export function LayersPanel({ editor, onAdd, onOpenChrome }: { editor: SiteEditor; onAdd: () => void; onOpenChrome: (part: "header" | "footer") => void }) {
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));
  const blocks = editor.page.blocks;
  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    editor.moveBlock(String(active.id), blocks.findIndex((b) => b.id === over.id));
  };
  const chrome = (part: "header" | "footer", Icon: typeof PanelTop, text: string) => (
    <button type="button" onClick={() => onOpenChrome(part)} className="flex items-center gap-2.5 rounded-md border border-dashed border-[var(--admin-line-medium)] px-3 py-2 text-left text-[12.5px] text-[var(--admin-text-muted)] hover:border-[var(--admin-line)] hover:text-[var(--admin-ink)]">
      <Icon aria-hidden="true" className="size-4" /> {text}
    </button>
  );
  return (
    <div className="flex flex-col gap-3 p-4">
      <p className={help}>The sections of “{editor.page.title}”, top to bottom. Drag to reorder (or focus a handle and use the arrow keys).</p>
      {chrome("header", PanelTop, "Header and menu (same on every page)")}
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
        <SortableContext items={blocks.map((b) => b.id)} strategy={verticalListSortingStrategy}>
          <ol aria-label="Page outline" className="flex flex-col gap-1">
            {blocks.map((block, index) => <LayerRow key={block.id} block={block} index={index} editor={editor} />)}
          </ol>
        </SortableContext>
      </DndContext>
      {blocks.length === 0 ? <p className={cn(help, "py-4 text-center")}>No sections yet.</p> : null}
      <button type="button" onClick={onAdd} className="flex items-center justify-center gap-1.5 rounded-md border border-[var(--admin-line-medium)] bg-card py-2 text-[13px] font-medium hover:bg-[var(--admin-neutral-bg)]"><Plus aria-hidden="true" className="size-4" /> Add a section</button>
      {chrome("footer", PanelBottom, "Footer (same on every page)")}
      <p className="flex items-center gap-2 text-[11.5px] text-[var(--admin-text-muted)]"><LayoutTemplate aria-hidden="true" className="size-3.5" /> {blocks.length} {blocks.length === 1 ? "section" : "sections"} on this page</p>
    </div>
  );
}

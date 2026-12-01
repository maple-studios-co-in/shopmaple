"use client";
/** The settings controls in the Edit panel, one per kind of setting in the section library. */
import { useEffect, useId, useState, type ReactNode } from "react";
import { ArrowDown, ArrowUp, ChevronDown, Copy, GripVertical, ImagePlus, Plus, Trash2 } from "lucide-react";
import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { iconChoices, type FieldSpec } from "@/NewAdmin/lib/blocks";
import { formatPrice, specialSources } from "@/NewAdmin/lib/catalog";
import type { BlockProps, SiteDoc } from "@/NewAdmin/lib/model";
import { Input } from "@/NewAdmin/components/ui/input";
import { Switch } from "@/NewAdmin/components/ui/switch";
import { Textarea } from "@/NewAdmin/components/ui/textarea";
import { cn } from "@/NewAdmin/lib/cn";
import { iconComponent, useMediaUrl } from "../render/kit";
import type { SiteEditor } from "./use-site-editor";

export const label = "text-[12.5px] font-medium text-[var(--admin-ink)]";
export const help = "text-[11.5px] leading-snug text-[var(--admin-text-muted)]";
export const select = "h-9 w-full rounded-md border border-input bg-card px-2.5 text-[13px] text-[var(--admin-ink)] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/60";

export function Field({ title, hint, children, htmlFor }: { title: string; hint?: string; children: ReactNode; htmlFor?: string }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={htmlFor} className={label}>{title}</label>
      {children}
      {hint ? <p className={help}>{hint}</p> : null}
    </div>
  );
}

/** Two to five choices as one row of buttons. */
export function Segmented<T extends string>({ value, options, onChange, label: name }: { value: T; options: [T, string][]; onChange: (value: T) => void; label: string }) {
  return (
    <div role="radiogroup" aria-label={name} className="grid auto-cols-fr grid-flow-col gap-0.5 rounded-md bg-[var(--admin-surface-sunken)] p-0.5">
      {options.map(([key, text]) => (
        <button key={key} type="button" role="radio" aria-checked={value === key} onClick={() => onChange(key)}
          className={cn("h-8 rounded-[5px] px-1.5 text-[12px] font-medium transition-colors", value === key ? "bg-card text-[var(--admin-ink)] shadow-[var(--admin-shadow-s)]" : "text-[var(--admin-text-muted)] hover:text-[var(--admin-ink)]")}>
          {text}
        </button>
      ))}
    </div>
  );
}

/** Where a button or link goes: a page, a collection, a product, a section on the page, or a web address. */
export function LinkPicker({ value, onChange, doc, catalog, id }: { value: string; onChange: (value: string) => void; doc: SiteDoc; catalog: SiteEditor["ctx"]["catalog"]; id?: string }) {
  const kinds = ["page", "kind", "collection", "product"];
  const isCustom = value !== "" && !kinds.some((k) => value.startsWith(`${k}:`));
  const [custom, setCustom] = useState(isCustom);
  const choice = custom || isCustom ? "__custom" : value;
  return (
    <div className="flex flex-col gap-1.5">
      <select id={id} className={select} value={choice} onChange={(event) => {
        if (event.target.value === "__custom") { setCustom(true); onChange("https://"); } else { setCustom(false); onChange(event.target.value); }
      }}>
        <option value="">Nowhere</option>
        <optgroup label="Pages">{doc.pages.filter((p) => p.kind !== "product").map((p) => <option key={p.id} value={`page:${p.id}`}>{p.title}</option>)}</optgroup>
        <optgroup label="Collections">
          <option value="collection:all">All products</option>
          {[...catalog.collections, ...specialSources.filter((s) => s.id !== "all")].map((c) => <option key={c.id} value={`collection:${c.id}`}>{c.title}</option>)}
        </optgroup>
        <optgroup label="Products">{catalog.products.map((p) => <option key={p.id} value={`product:${p.id}`}>{p.title}</option>)}</optgroup>
        <optgroup label="Automatic">
          {["about", "contact", "faq", "stores", "shipping", "lookbook"].map((kind) => <option key={kind} value={`kind:${kind}`}>The {kind === "faq" ? "FAQ" : kind} page</option>)}
        </optgroup>
        <option value="__custom">A web address, email or phone…</option>
      </select>
      {choice === "__custom" ? <Input aria-label="Web address" value={value} onChange={(event) => onChange(event.target.value)} placeholder="https://, mailto: or tel:" className="h-8 text-[13px]" /> : null}
    </div>
  );
}

function ImageField({ value, onPick, onClear }: { value: string; onPick: () => void; onClear: () => void }) {
  const url = useMediaUrl(value);
  return (
    <div className="flex items-center gap-2.5">
      <button type="button" onClick={onPick} aria-label="Change the picture" className="relative grid h-16 w-24 shrink-0 place-items-center overflow-hidden rounded-md border border-[var(--admin-line-medium)] bg-[var(--admin-surface-sunken)]">
        {/* eslint-disable-next-line @next/next/no-img-element -- object URLs for uploads */}
        {url ? <img src={url} alt="" className="size-full object-cover" /> : <ImagePlus aria-hidden="true" className="size-5 text-[var(--admin-text-muted)]" />}
      </button>
      <div className="flex flex-col items-start gap-1">
        <button type="button" onClick={onPick} className="text-[12.5px] font-medium text-[var(--admin-accent)] hover:underline">{value ? "Change" : "Choose a picture"}</button>
        {value ? <button type="button" onClick={onClear} className="text-[12px] text-[var(--admin-text-muted)] hover:underline">Remove</button> : null}
      </div>
    </div>
  );
}

function IconField({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return (
    <div role="radiogroup" aria-label="Icon" className="grid grid-cols-8 gap-1">
      {iconChoices.map((name) => {
        const Icon = iconComponent(name);
        return (
          <button key={name} type="button" role="radio" aria-checked={value === name} aria-label={name.replace(/-/g, " ")} onClick={() => onChange(name)}
            className={cn("grid aspect-square place-items-center rounded-md border", value === name ? "border-[var(--admin-accent)] bg-[var(--admin-accent-tint)]" : "border-transparent hover:bg-[var(--admin-neutral-bg)]")}>
            <Icon aria-hidden="true" className="size-4" strokeWidth={1.6} />
          </button>
        );
      })}
    </div>
  );
}

type Ctx = { editor: SiteEditor; blockId: string; pickMedia: (path: string, kind: "image" | "video") => void };

/** One setting, by kind. `path` is where it lives in the section's settings ("title", "items.2.quote"). */
export function FieldControl({ spec, value, path, props, variant, ctx, onChange }: { spec: FieldSpec; value: unknown; path: string; props: BlockProps; variant: string; ctx: Ctx; onChange: (value: unknown, coalesce?: boolean) => void }) {
  const id = useId();
  if (spec.showIf && !spec.showIf(props, variant)) return null;
  const { doc } = ctx.editor;
  const catalog = ctx.editor.ctx.catalog;
  switch (spec.kind) {
    case "text":
      return (
        <Field title={spec.label} hint={spec.help} htmlFor={id}>
          {spec.multiline
            ? <Textarea id={id} rows={3} value={String(value ?? "")} onChange={(event) => onChange(event.target.value, true)} placeholder={spec.placeholder} className="min-h-[72px] text-[13px]" />
            : <Input id={id} value={String(value ?? "")} onChange={(event) => onChange(event.target.value, true)} placeholder={spec.placeholder} className="h-9 text-[13px]" />}
        </Field>
      );
    case "image":
      return <Field title={spec.label} hint={spec.help}><ImageField value={String(value ?? "")} onPick={() => ctx.pickMedia(path, "image")} onClear={() => onChange("")} /></Field>;
    case "video":
      return <Field title={spec.label} hint={spec.help}><button type="button" onClick={() => ctx.pickMedia(path, "video")} className="h-9 rounded-md border border-input bg-card px-3 text-left text-[13px]">{String(value ?? "").split("/").pop() || "Choose a film"}</button></Field>;
    case "link":
      return <Field title={spec.label} hint={spec.help} htmlFor={id}><LinkPicker id={id} value={String(value ?? "")} onChange={(v) => onChange(v, true)} doc={doc} catalog={catalog} /></Field>;
    case "select":
      return (
        <Field title={spec.label} hint={spec.help}>
          {spec.options.length <= 4
            ? <Segmented label={spec.label} value={String(value)} options={spec.options.map((o) => [o.value, o.label])} onChange={(v) => onChange(v)} />
            : <select className={select} value={String(value)} onChange={(event) => onChange(event.target.value)}>{spec.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>}
        </Field>
      );
    case "toggle":
      return (
        <div className="flex items-center justify-between gap-3">
          <label htmlFor={id} className={label}>{spec.label}</label>
          <Switch id={id} checked={value === true} onCheckedChange={(checked) => onChange(checked)} />
        </div>
      );
    case "range": {
      const n = typeof value === "number" ? value : spec.min;
      return (
        <Field title={spec.label} hint={spec.help} htmlFor={id}>
          <div className="flex items-center gap-3">
            <input id={id} type="range" min={spec.min} max={spec.max} step={spec.step ?? 1} value={n} onChange={(event) => onChange(Number(event.target.value), true)} className="h-1.5 flex-1 accent-[var(--admin-accent)]" />
            <span className="w-12 text-right text-[12.5px] tabular-nums text-[var(--admin-text-muted)]">{n}{spec.unit ?? ""}</span>
          </div>
        </Field>
      );
    }
    case "source":
      return (
        <Field title={spec.label} hint="Sample products for now: your real catalogue appears once it is connected." htmlFor={id}>
          <select id={id} className={select} value={String(value)} onChange={(event) => onChange(event.target.value)}>
            {specialSources.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}
            {catalog.collections.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
          </select>
        </Field>
      );
    case "product":
      return (
        <Field title={spec.label} hint={spec.help} htmlFor={id}>
          <select id={id} className={select} value={String(value)} onChange={(event) => onChange(event.target.value)}>
            {catalog.products.map((p) => <option key={p.id} value={p.id}>{p.title} · {formatPrice(p.price)}</option>)}
          </select>
        </Field>
      );
    case "date":
      return <Field title={spec.label} hint={spec.help} htmlFor={id}><Input id={id} type="date" value={String(value ?? "")} onChange={(event) => onChange(event.target.value)} className="h-9 text-[13px]" /></Field>;
    case "icon":
      return <Field title={spec.label}><IconField value={String(value ?? "")} onChange={(v) => onChange(v)} /></Field>;
    case "items":
      return <ItemsField spec={spec} value={Array.isArray(value) ? (value as Record<string, unknown>[]) : []} path={path} props={props} variant={variant} ctx={ctx} onChange={onChange} />;
  }
}

function ItemRow({ id, title, index, count, open, onToggle, onMove, onCopy, onRemove, canRemove, canAdd, children }: {
  id: string; title: string; index: number; count: number; open: boolean; onToggle: () => void; onMove: (to: number) => void; onCopy: () => void; onRemove: () => void; canRemove: boolean; canAdd: boolean; children: ReactNode;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id });
  return (
    <li ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition }} className={cn("rounded-md border border-[var(--admin-line-medium)] bg-card", isDragging && "relative z-10 shadow-[var(--admin-shadow-m)]")}>
      <div className="flex items-center gap-1 pr-1">
        <button type="button" aria-label={`Drag to reorder: ${title}`} className="grid h-9 w-7 cursor-grab place-items-center text-[var(--admin-text-faint)]" {...attributes} {...listeners}><GripVertical aria-hidden="true" className="size-3.5" /></button>
        <button type="button" onClick={onToggle} aria-expanded={open} className="flex min-w-0 flex-1 items-center gap-1.5 py-2 text-left text-[12.5px] font-medium">
          <ChevronDown aria-hidden="true" className={cn("size-3.5 shrink-0 transition-transform", !open && "-rotate-90")} />
          <span className="truncate">{title}</span>
        </button>
        <button type="button" aria-label={`Move up: ${title}`} disabled={index === 0} onClick={() => onMove(index - 1)} className="grid size-7 place-items-center rounded text-[var(--admin-text-muted)] hover:bg-[var(--admin-neutral-bg)] disabled:opacity-30"><ArrowUp aria-hidden="true" className="size-3.5" /></button>
        <button type="button" aria-label={`Move down: ${title}`} disabled={index === count - 1} onClick={() => onMove(index + 1)} className="grid size-7 place-items-center rounded text-[var(--admin-text-muted)] hover:bg-[var(--admin-neutral-bg)] disabled:opacity-30"><ArrowDown aria-hidden="true" className="size-3.5" /></button>
        <button type="button" aria-label={`Copy: ${title}`} disabled={!canAdd} onClick={onCopy} className="grid size-7 place-items-center rounded text-[var(--admin-text-muted)] hover:bg-[var(--admin-neutral-bg)] disabled:opacity-30"><Copy aria-hidden="true" className="size-3.5" /></button>
        <button type="button" aria-label={`Remove: ${title}`} disabled={!canRemove} onClick={onRemove} className="grid size-7 place-items-center rounded text-[var(--admin-text-muted)] hover:bg-red-50 hover:text-red-700 disabled:opacity-30"><Trash2 aria-hidden="true" className="size-3.5" /></button>
      </div>
      {open ? <div className="flex flex-col gap-3.5 border-t border-[var(--admin-line-soft)] p-3">{children}</div> : null}
    </li>
  );
}

function ItemsField({ spec, value, path, props, variant, ctx, onChange }: { spec: Extract<FieldSpec, { kind: "items" }>; value: Record<string, unknown>[]; path: string; props: BlockProps; variant: string; ctx: Ctx; onChange: (value: unknown, coalesce?: boolean) => void }) {
  const [open, setOpen] = useState<number | null>(null);
  const [keys, setKeys] = useState(() => value.map((_, i) => `item-${i}`));
  // Stable keys for drag and drop, kept in step with the list when Undo changes its length.
  const ids = value.map((_, i) => keys[i] ?? `item-${i}`);
  useEffect(() => {
    if (keys.length !== value.length) setKeys((current) => value.map((_, i) => current[i] ?? `item-${i}-${Date.now()}`));
  }, [value.length]); // eslint-disable-line react-hooks/exhaustive-deps
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));
  const max = spec.max ?? 50;
  const min = spec.min ?? 0;
  const moveItem = (from: number, to: number) => {
    if (to < 0 || to >= value.length) return;
    const next = [...value];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item!);
    const nextKeys = [...ids];
    const [key] = nextKeys.splice(from, 1);
    nextKeys.splice(to, 0, key!);
    setKeys(nextKeys);
    onChange(next);
    setOpen(to);
  };
  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    moveItem(ids.indexOf(String(active.id)), ids.indexOf(String(over.id)));
  };
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <span className={label}>{spec.label} <span className="font-normal text-[var(--admin-text-muted)]">({value.length})</span></span>
        <button type="button" disabled={value.length >= max} onClick={() => { onChange([...value, spec.makeItem()]); setKeys([...ids, `item-new-${Date.now()}`]); setOpen(value.length); }}
          className="inline-flex items-center gap-1 text-[12.5px] font-medium text-[var(--admin-accent)] hover:underline disabled:opacity-40">
          <Plus aria-hidden="true" className="size-3.5" /> Add {spec.itemName.toLowerCase()}
        </button>
      </div>
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
        <SortableContext items={ids} strategy={verticalListSortingStrategy}>
          <ul className="flex flex-col gap-1.5">
            {value.map((item, i) => {
              const title = String(item[spec.titleKey] ?? "").trim() || `${spec.itemName} ${i + 1}`;
              return (
                <ItemRow key={ids[i]} id={ids[i]!} title={title} index={i} count={value.length} open={open === i} onToggle={() => setOpen(open === i ? null : i)}
                  onMove={(to) => moveItem(i, to)} canAdd={value.length < max} canRemove={value.length > min}
                  onCopy={() => { const next = [...value]; next.splice(i + 1, 0, structuredClone(item)); const nextKeys = [...ids]; nextKeys.splice(i + 1, 0, `item-copy-${Date.now()}`); setKeys(nextKeys); onChange(next); setOpen(i + 1); }}
                  onRemove={() => { onChange(value.filter((_, j) => j !== i)); setKeys(ids.filter((_, j) => j !== i)); setOpen(null); }}>
                  {spec.fields.map((field) => (
                    <FieldControl key={field.key} spec={field} value={item[field.key]} path={`${path}.${i}.${field.key}`} props={props} variant={variant} ctx={ctx}
                      onChange={(v, coalesce) => { const next = value.map((it, j) => (j === i ? { ...it, [field.key]: v } : it)); onChange(next, coalesce); }} />
                  ))}
                </ItemRow>
              );
            })}
          </ul>
        </SortableContext>
      </DndContext>
    </div>
  );
}
